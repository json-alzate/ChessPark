/** Lo que se lanza cuando algo tarda más de lo que se le deja. */
export class RunnerTimeoutError extends Error {
  constructor(ms: number) {
    super(`Tardó más de ${ms} ms`);
    this.name = 'RunnerTimeoutError';
  }
}

/**
 * `promise`, pero con un tiempo máximo: si no ha terminado en `ms`, falla con `RunnerTimeoutError`. Sirve para que una
 * descarga que se queda colgada (el catálogo, el set de piezas, los dibujos) no deje la pantalla esperando para siempre.
 * La promesa original sigue su curso; lo que traiga tarde se ignora.
 */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new RunnerTimeoutError(ms)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}
