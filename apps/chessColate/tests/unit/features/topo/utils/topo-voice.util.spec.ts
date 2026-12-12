import { clampSpeechRate, pickVoice, TopoVoiceLike, voicesForLang } from '@features/topo/utils/topo-voice.util';

function voice(voiceURI: string, lang: string, localService = true): TopoVoiceLike {
  return { voiceURI, name: voiceURI, lang, localService };
}

describe('topo-voice', () => {
  describe('voicesForLang', () => {
    it('en español ordena es-CO, es-419, es-MX, es-US y luego es-ES', () => {
      const voices = [voice('es', 'es-ES'), voice('us', 'es-US'), voice('mx', 'es-MX'), voice('latam', 'es-419'), voice('co', 'es-CO')];
      expect(voicesForLang(voices, 'es').map((v) => v.voiceURI)).toEqual(['co', 'latam', 'mx', 'us', 'es']);
    });

    it('las voces locales van antes que las de red, aunque la variante sea peor', () => {
      const voices = [voice('co-red', 'es-CO', false), voice('es-local', 'es-ES', true), voice('mx-red', 'es-MX', false)];
      expect(voicesForLang(voices, 'es').map((v) => v.voiceURI)).toEqual(['es-local', 'co-red', 'mx-red']);
    });

    it('entiende la variante escrita con guion bajo (es_CO)', () => {
      const voices = [voice('es', 'es-ES'), voice('co', 'es_CO')];
      expect(voicesForLang(voices, 'es').map((v) => v.voiceURI)).toEqual(['co', 'es']);
    });

    it('otras variantes del idioma van al final, y las de otros idiomas se ignoran', () => {
      const voices = [voice('ar', 'es-AR'), voice('fr', 'fr-FR'), voice('eu', 'eu-ES'), voice('es', 'es-ES'), voice('en', 'en-US')];
      expect(voicesForLang(voices, 'es').map((v) => v.voiceURI)).toEqual(['es', 'ar']);
    });

    it('en inglés prefiere en-US y luego en-GB', () => {
      const voices = [voice('au', 'en-AU'), voice('gb', 'en-GB'), voice('us', 'en-US'), voice('co', 'es-CO')];
      expect(voicesForLang(voices, 'en').map((v) => v.voiceURI)).toEqual(['us', 'gb', 'au']);
    });
  });

  describe('pickVoice', () => {
    const voices = [voice('es-red', 'es-ES', false), voice('co', 'es-CO'), voice('fr', 'fr-FR'), voice('us', 'en-US')];

    it('respeta la voz elegida si es del idioma de la app', () => {
      expect(pickVoice(voices, 'es', 'es-red')?.voiceURI).toBe('es-red');
    });

    it('ignora la voz elegida si es de otro idioma y usa la preferida', () => {
      expect(pickVoice(voices, 'es', 'fr')?.voiceURI).toBe('co');
      expect(pickVoice(voices, 'es', 'us')?.voiceURI).toBe('co');
    });

    it('sin elección, o con una que ya no existe, usa la preferida', () => {
      expect(pickVoice(voices, 'es', null)?.voiceURI).toBe('co');
      expect(pickVoice(voices, 'en', 'borrada')?.voiceURI).toBe('us');
    });

    it('devuelve null si no hay ninguna voz del idioma', () => {
      expect(pickVoice([voice('fr', 'fr-FR')], 'es', null)).toBeNull();
      expect(pickVoice([], 'en', 'us')).toBeNull();
    });
  });

  describe('clampSpeechRate', () => {
    it('deja la velocidad entre 0,7 y 1,4 con un decimal', () => {
      expect(clampSpeechRate(2)).toBe(1.4);
      expect(clampSpeechRate(0.1)).toBe(0.7);
      expect(clampSpeechRate(1.04)).toBe(1);
      expect(clampSpeechRate(1.16)).toBe(1.2);
    });

    it('si no es un número usa 1', () => {
      expect(clampSpeechRate('rápido')).toBe(1);
      expect(clampSpeechRate(NaN)).toBe(1);
      expect(clampSpeechRate(undefined)).toBe(1);
    });
  });
});
