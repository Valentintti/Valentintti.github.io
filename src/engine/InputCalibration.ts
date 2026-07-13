import type { InputCalibration, RawInputMode, UserConfig } from '../types/config';
import { estimatedEdpiInputFactor } from '../profiles/gameProfiles';

export const calibrationVariation = ([first, second]: [number, number]) => {
  const average = (Math.abs(first) + Math.abs(second)) / 2;
  return average ? Math.abs(Math.abs(first) - Math.abs(second)) / average : Infinity;
};

export const calculateCalibrationFactor = (
  samples: [number, number],
  dpi: number,
  measuredDistanceCm: number,
) => {
  const observedUnits = (Math.abs(samples[0]) + Math.abs(samples[1])) / 2;
  if (!observedUnits || !dpi || !measuredDistanceCm) return NaN;
  const expectedDeviceCounts = (dpi * measuredDistanceCm) / 2.54;
  return expectedDeviceCounts / observedUnits;
};

export const observedInputDpi = (samples: [number, number], measuredDistanceCm: number) => {
  const observedUnits = (Math.abs(samples[0]) + Math.abs(samples[1])) / 2;
  return measuredDistanceCm > 0 ? (observedUnits * 2.54) / measuredDistanceCm : NaN;
};

export function calibrationIsValidForInput(
  config: UserConfig,
  rawInputMode: RawInputMode,
  userAgent = navigator.userAgent,
) {
  const calibration = config.inputCalibration;
  return Boolean(
    calibration?.calibrationVersion === 2 &&
    rawInputMode !== 'unknown' &&
    calibration.dpi === config.dpi &&
    calibration.rawInputMode === rawInputMode &&
    calibration.userAgent === userAgent,
  );
}

export function runtimeInputFactor(
  config: UserConfig,
  rawInputMode: RawInputMode,
  userAgent = navigator.userAgent,
) {
  return calibrationIsValidForInput(config, rawInputMode, userAgent)
    ? config.inputCalibration!.factor
    : estimatedEdpiInputFactor(config.dpi);
}

/** @deprecated Prefer runtimeInputFactor, which describes both possible paths. */
export const validCalibrationFactor = runtimeInputFactor;

export const calibrationMatchesConfig = (
  calibration: InputCalibration | undefined,
  config: Pick<UserConfig, 'dpi'>,
  userAgent = navigator.userAgent,
) =>
  Boolean(
    calibration?.calibrationVersion === 2 &&
    calibration.dpi === config.dpi &&
    calibration.userAgent === userAgent,
  );
