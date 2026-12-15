import { Injectable, signal } from '@angular/core';

import { BlindColor, BlindLang, BlindQuery } from '../models/topo.model';
import {
  acceptQuery,
  acceptRewrite,
  ChatMessage,
  passesSelfTest,
  queryMessages,
  rewriteMessages,
  SELF_TEST_PROBES,
} from '../utils/topo-llm-prompt.util';

export type TopoLlmState = 'off' | 'downloading' | 'loading' | 'ready' | 'error';

/** Modelo local: pequeño, cuantizado, en el navegador (WebGPU si hay; si no, WASM). */
export const TOPO_LLM_MODEL = 'onnx-community/Qwen2.5-0.5B-Instruct';
/** Caché del navegador donde Transformers.js guarda los archivos (Cache API). */
const CACHE_KEY = 'transformers-cache';
/** Variante que pasó la autoprueba en este dispositivo: la próxima vez se carga directamente. */
const VARIANT_KEY = 'chessColate_topo_llm_variant';

/** Métricas de la sesión (para el informe y la consola). */
export interface TopoLlmStats {
  device: 'webgpu' | 'wasm' | null;
  dtype: string | null;
  loadMs: number | null;
  downloadedBytes: number;
  calls: number;
  lastMs: number | null;
  tokensPerSecond: number | null;
  rejected: number;
  accepted: number;
  lastRejectReason: string | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Generator = (messages: ChatMessage[], options: Record<string, unknown>) => Promise<any>;

/**
 * Modelo de lenguaje local de Topo (Nivel 1). **Opcional**: Topo funciona entero sin él (plantillas y reglas).
 *
 * - Se descarga solo si el usuario lo activa, con progreso; queda en la caché del navegador (Cache API,
 *   `transformers-cache`) y, si ya estaba, **carga solo** al entrar. Se puede borrar.
 * - `@huggingface/transformers` se importa de forma dinámica: no pesa en la app hasta que se usa.
 * - Dos usos, siempre con red de seguridad:
 *   1. `toQuery`: frase libre → `BlindQuery` en JSON cerrado, cuando las reglas no entienden. Una casilla que
 *      el usuario no dijo invalida la respuesta.
 *   2. `rewrite`: reescribe una respuesta **corta** de la plantilla y pasa por `verifyPhrase`; si falla, se
 *      usa la plantilla. Nunca toca el dictado largo ni calcula nada del tablero.
 */
@Injectable({ providedIn: 'root' })
export class TopoLlmService {
  readonly state = signal<TopoLlmState>('off');
  /** 0–100 durante la descarga. */
  readonly progress = signal(0);
  readonly stats: TopoLlmStats = {
    device: null,
    dtype: null,
    loadMs: null,
    downloadedBytes: 0,
    calls: 0,
    lastMs: null,
    tokensPerSecond: null,
    rejected: 0,
    accepted: 0,
    lastRejectReason: null,
  };

  private generator: Generator | null = null;
  private loading: Promise<boolean> | null = null;
  /** Una sola generación a la vez: el modelo no es reentrante. */
  private queue: Promise<unknown> = Promise.resolve();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private tokenizer: any = null;

  get ready(): boolean {
    return this.state() === 'ready';
  }

  /** ¿Están ya los pesos del modelo en la caché del navegador? (entonces se carga sin descargar). */
  async isDownloaded(): Promise<boolean> {
    try {
      if (typeof caches === 'undefined') return false;
      const cache = await caches.open(CACHE_KEY);
      const keys = await cache.keys();
      return keys.some((req) => req.url.includes(TOPO_LLM_MODEL) && req.url.endsWith('.onnx'));
    } catch {
      return false;
    }
  }

  /** Descarga (si hace falta) y carga el modelo. Devuelve si quedó listo. */
  enable(): Promise<boolean> {
    if (this.generator) return Promise.resolve(true);
    if (!this.loading) this.loading = this.load().finally(() => (this.loading = null));
    return this.loading;
  }

  /** Suelta el modelo de memoria (no borra la caché). */
  disable(): void {
    this.generator = null;
    this.tokenizer = null;
    this.state.set('off');
  }

  /** Borra los archivos del modelo de la caché del navegador. */
  async remove(): Promise<void> {
    this.disable();
    try {
      localStorage.removeItem(VARIANT_KEY);
    } catch {
      // Nada que olvidar.
    }
    try {
      if (typeof caches !== 'undefined') await caches.delete(CACHE_KEY);
    } catch {
      // Nada que borrar.
    }
  }

  private async load(): Promise<boolean> {
    const startedAt = performance.now();
    const cached = await this.isDownloaded();
    this.state.set(cached ? 'loading' : 'downloading');
    this.progress.set(0);
    try {
      // Que el navegador no borre los 500–800 MB al quedarse sin espacio.
      void navigator.storage?.persist?.().catch(() => undefined);

      const transformers = await import('@huggingface/transformers');
      transformers.env.allowLocalModels = false;
      transformers.env.useBrowserCache = true;

      for (const config of await candidateConfigs()) {
        const generator = await this.tryConfig(transformers, config);
        if (!generator) continue;
        this.generator = generator;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.tokenizer = (generator as any).tokenizer ?? null;
        this.stats.device = config.device;
        this.stats.dtype = config.dtype;
        this.stats.loadMs = Math.round(performance.now() - startedAt);
        this.state.set('ready');
        try {
          localStorage.setItem(VARIANT_KEY, `${config.device}:${config.dtype}`);
        } catch {
          // Sin almacenamiento: la próxima vez vuelve a probar en orden.
        }
        console.info(`[Topo IA] ${TOPO_LLM_MODEL} listo (${config.device}, ${config.dtype}) en ${this.stats.loadMs} ms.`);
        return true;
      }
      throw new Error('Ninguna variante del modelo pasó la autoprueba');
    } catch (error) {
      console.warn('[Topo IA] No se pudo cargar el modelo:', error);
      this.generator = null;
      this.state.set('error');
      return false;
    }
  }

  /**
   * Carga una variante y la somete a una autoprueba (repetir una frase con una casilla). Algunas GPUs dan
   * basura con pesos f16 («the the the…»): esa variante se descarta y se borran sus archivos de la caché.
   */
  private async tryConfig(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    transformers: any,
    config: LlmConfig
  ): Promise<Generator | null> {
    const files = new Map<string, { loaded: number; total: number }>();
    try {
      const generator = await transformers.pipeline('text-generation', TOPO_LLM_MODEL, {
        device: config.device,
        dtype: config.dtype,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        progress_callback: (info: any) => {
          if (info?.status !== 'progress' || !info.file) return;
          files.set(info.file, { loaded: info.loaded ?? 0, total: info.total ?? 0 });
          let loaded = 0;
          let total = 0;
          files.forEach((f) => {
            loaded += f.loaded;
            total += f.total;
          });
          this.stats.downloadedBytes = total;
          if (total > 0) this.progress.set(Math.min(100, Math.round((loaded / total) * 100)));
          // «Descargando» mientras bajan los pesos (.onnx); «cargando» cuando terminaron.
          const weights = [...files.entries()].filter(([name]) => name.endsWith('.onnx') || name.includes('.onnx_data'));
          if (weights.length) {
            const done = weights.every(([, f]) => f.total > 0 && f.loaded >= f.total);
            this.state.set(done ? 'loading' : 'downloading');
          }
        },
      });
      // Autoprueba con un prompt de la longitud de los reales: con pesos f16 algunas GPUs aguantan una frase
      // corta pero se degradan («are are are…») en cuanto el contexto crece.
      let reply = '';
      let ok = true;
      for (const probe of SELF_TEST_PROBES) {
        const output = await generator(rewriteMessages(probe.text, 'es'), { max_new_tokens: 32, do_sample: false });
        reply = String(output?.[0]?.generated_text?.at?.(-1)?.content ?? '');
        if (!passesSelfTest(reply, probe.square)) {
          ok = false;
          break;
        }
      }
      if (ok) return generator as Generator;
      console.warn(`[Topo IA] La variante ${config.device}/${config.dtype} no pasó la autoprueba: «${reply.slice(0, 60)}»`);
      await generator.dispose?.();
    } catch (error) {
      console.warn(`[Topo IA] La variante ${config.device}/${config.dtype} no cargó:`, error);
    }
    await this.removeFiles(config.dtype);
    this.state.set('downloading');
    this.progress.set(0);
    return null;
  }

  /** Borra de la caché los pesos de una variante que no sirve (no los compartidos: config, tokenizer). */
  private async removeFiles(dtype: string): Promise<void> {
    try {
      if (typeof caches === 'undefined') return;
      const cache = await caches.open(CACHE_KEY);
      for (const req of await cache.keys()) {
        if (req.url.includes(TOPO_LLM_MODEL) && req.url.includes(`model_${dtype === 'q8' ? 'quantized' : dtype}.onnx`)) await cache.delete(req);
      }
    } catch {
      // Si no se puede borrar, solo ocupa sitio: «Borrar modelo» lo limpia todo.
    }
  }

  // ---------------------------------------------------------------- usos

  /**
   * Frase libre → consulta cerrada. `null` si el modelo no está, no responde JSON válido o se inventa algo.
   */
  async toQuery(text: string, playerColor: BlindColor): Promise<BlindQuery | null> {
    if (!this.generator) return null;
    const raw = await this.generate(queryMessages(text, playerColor), 48);
    if (!raw) return null;
    return acceptQuery(raw, text, playerColor);
  }

  /**
   * Reescribe una respuesta corta con más naturalidad. Devuelve la frase del modelo **solo si** pasa el
   * verificador contra la plantilla; si no, `null` (y se cuenta el rechazo).
   */
  async rewrite(template: string, lang: BlindLang): Promise<string | null> {
    if (!this.generator) return null;
    const raw = await this.generate(rewriteMessages(template, lang), 60);
    if (!raw) return null;
    const check = acceptRewrite(raw, template);
    if (!check.ok) {
      this.stats.rejected++;
      this.stats.lastRejectReason = check.reason ?? null;
      console.info(`[Topo IA] frase rechazada (${check.reason}): «${check.text}» — se usa la plantilla.`);
      return null;
    }
    this.stats.accepted++;
    return check.text;
  }

  private generate(messages: ChatMessage[], maxNewTokens: number): Promise<string | null> {
    const run = async (): Promise<string | null> => {
      const generator = this.generator;
      if (!generator) return null;
      const startedAt = performance.now();
      try {
        const output = await generator(messages, { max_new_tokens: maxNewTokens, do_sample: false });
        const generated = output?.[0]?.generated_text;
        const reply = Array.isArray(generated) ? generated[generated.length - 1]?.content : generated;
        const ms = performance.now() - startedAt;
        this.stats.calls++;
        this.stats.lastMs = Math.round(ms);
        const tokens = this.tokenizer && typeof reply === 'string' ? this.tokenizer.encode(reply).length : null;
        if (tokens) this.stats.tokensPerSecond = Math.round((tokens / (ms / 1000)) * 10) / 10;
        return typeof reply === 'string' ? reply : null;
      } catch (error) {
        console.warn('[Topo IA] Error generando:', error);
        return null;
      }
    };
    const next = this.queue.then(run, run);
    this.queue = next.catch(() => undefined);
    return next;
  }
}


interface LlmConfig {
  device: 'webgpu' | 'wasm';
  dtype: 'q4f16' | 'q4' | 'q8';
}

/**
 * Variantes a probar, de la más ligera a la más compatible. Con WebGPU: 4 bits con cálculo en f16 (~490 MB).
 * Si da basura o no carga: 8 bits en CPU por WASM (~510 MB), que funciona en cualquier navegador.
 * Primero va la que ya funcionó aquí (`chessColate_topo_llm_variant`); `localStorage['chessColate_topo_llm_config'] =
 * 'wasm:q8'` fuerza otra (para medir).
 */
async function candidateConfigs(): Promise<LlmConfig[]> {
  const forced = (() => {
    try {
      return localStorage.getItem('chessColate_topo_llm_config') ?? localStorage.getItem(VARIANT_KEY);
    } catch {
      return null;
    }
  })();
  const all: LlmConfig[] = (await hasWebGpu())
    ? [
        { device: 'webgpu', dtype: 'q4f16' },
        { device: 'webgpu', dtype: 'q4' },
        { device: 'wasm', dtype: 'q8' },
      ]
    : [{ device: 'wasm', dtype: 'q8' }];
  if (forced) {
    const [device, dtype] = forced.split(':') as [LlmConfig['device'], LlmConfig['dtype']];
    return [{ device, dtype }, ...all.filter((c) => c.device !== device || c.dtype !== dtype)];
  }
  return all;
}

async function hasWebGpu(): Promise<boolean> {
  try {
    const gpu = (navigator as unknown as { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
    return !!gpu && !!(await gpu.requestAdapter());
  } catch {
    return false;
  }
}
