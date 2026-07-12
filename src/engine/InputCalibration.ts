import type { InputCalibration, RawInputMode, UserConfig } from '../types/config';

export const calibrationVariation = ([first, second]: [number, number]) => {
  const average = (Math.abs(first) + Math.abs(second)) / 2;
  return average ? Math.abs(Math.abs(first) - Math.abs(second)) / average : Infinity;
};

export const calculateCalibrationFactor = (
  samples: [number, number],
  sensitivity: number,
  yawDegreesPerCount: number,
  rotationDegrees = 180,
) => {
  const observedUnits = (Math.abs(samples[0]) + Math.abs(samples[1])) / 2;
  if (!observedUnits || !sensitivity || !yawDegreesPerCount) return NaN;
  return rotationDegrees / (observedUnits * sensitivity * yawDegreesPerCount);
};

export function validCalibrationFactor(
  config: UserConfig,
  rawInputMode: RawInputMode,
  userAgent = navigator.userAgent,
) {
  const calibration = config.inputCalibration;
  if (
    !calibration ||
    rawInputMode === 'unknown' ||
    calibration.dpi !== config.dpi ||
    calibration.rawInputMode !== rawInputMode ||
    calibration.userAgent !== userAgent
  )
    return 1;
  return calibration.factor;
}

export const calibrationMatchesConfig = (
  calibration: InputCalibration | undefined,
  config: Pick<UserConfig, 'dpi'>,
  userAgent = navigator.userAgent,
) => Boolean(calibration && calibration.dpi === config.dpi && calibration.userAgent === userAgent);
