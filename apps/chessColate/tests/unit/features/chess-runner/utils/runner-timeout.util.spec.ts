import { RunnerTimeoutError, withTimeout } from '@features/chess-runner/utils/runner-timeout.util';

describe('withTimeout', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('lo que llega a tiempo pasa tal cual', async () => {
    await expect(withTimeout(Promise.resolve('listo'), 1000)).resolves.toBe('listo');
  });

  it('un fallo a tiempo se propaga tal cual', async () => {
    const error = new Error('sin red');
    await expect(withTimeout(Promise.reject(error), 1000)).rejects.toBe(error);
  });

  it('lo que no llega en el tiempo máximo falla con RunnerTimeoutError (y lo que llegue tarde se ignora)', async () => {
    let resolver!: (valor: string) => void;
    const lenta = new Promise<string>((resolve) => (resolver = resolve));
    const conTiempo = withTimeout(lenta, 1000);
    const resultado = conTiempo.then(
      () => 'resuelta',
      (error: unknown) => error
    );

    jest.advanceTimersByTime(1000);
    resolver('tarde');

    expect(await resultado).toBeInstanceOf(RunnerTimeoutError);
  });

  it('al resolverse a tiempo no deja el temporizador pendiente', async () => {
    await withTimeout(Promise.resolve(1), 5000);

    expect(jest.getTimerCount()).toBe(0);
  });
});
