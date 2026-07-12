import type { RawInputMode } from '../types/config';

export interface PointerLockTarget {
  requestPointerLock(options?: { unadjustedMovement?: boolean }): Promise<void> | void;
}

export async function requestTrainingPointerLock(
  target: PointerLockTarget,
): Promise<Exclude<RawInputMode, 'unknown'>> {
  try {
    await target.requestPointerLock({ unadjustedMovement: true });
    return 'raw';
  } catch (error) {
    if (error instanceof DOMException && error.name !== 'NotSupportedError') throw error;
    await target.requestPointerLock();
    return 'compatibility';
  }
}
