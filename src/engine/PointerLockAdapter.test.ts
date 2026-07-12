import { describe, expect, test, vi } from 'vitest';
import { requestTrainingPointerLock, type PointerLockTarget } from './PointerLockAdapter';

describe('requestTrainingPointerLock', () => {
  test('reports raw mode when unadjusted movement succeeds', async () => {
    const requestPointerLock = vi.fn(async () => undefined);
    const result = await requestTrainingPointerLock({
      requestPointerLock,
    } as unknown as PointerLockTarget);
    expect(result).toBe('raw');
    expect(requestPointerLock).toHaveBeenCalledWith({ unadjustedMovement: true });
  });

  test('falls back only when raw movement is unsupported', async () => {
    const requestPointerLock = vi
      .fn()
      .mockRejectedValueOnce(new DOMException('unsupported', 'NotSupportedError'))
      .mockResolvedValueOnce(undefined);
    const result = await requestTrainingPointerLock({
      requestPointerLock,
    } as unknown as PointerLockTarget);
    expect(result).toBe('compatibility');
    expect(requestPointerLock).toHaveBeenLastCalledWith();
  });

  test('preserves permission failures', async () => {
    const requestPointerLock = vi
      .fn()
      .mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
    await expect(
      requestTrainingPointerLock({ requestPointerLock } as unknown as PointerLockTarget),
    ).rejects.toMatchObject({ name: 'NotAllowedError' });
  });
});
