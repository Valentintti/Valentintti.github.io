import type { DisplayMode } from '../types/config';
import type { GameProfile } from '../profiles/gameProfiles';

const FOUR_BY_THREE = 4 / 3;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

const positiveDimension = (value: number, fallback = 1) =>
  Number.isFinite(value) && value > 0 ? value : fallback;

export const horPlusHorizontalFov = (
  baseHorizontalDegrees: number,
  referenceAspectRatio: number,
  targetAspectRatio: number,
) => {
  const base = toRadians(baseHorizontalDegrees);
  const vertical = 2 * Math.atan(Math.tan(base / 2) / referenceAspectRatio);
  return toDegrees(2 * Math.atan(Math.tan(vertical / 2) * targetAspectRatio));
};

/** The angular field rendered by the selected game/display combination. */
export const horizontalFovDegrees = (
  profile: GameProfile,
  displayMode: DisplayMode,
  renderAspectRatio = 16 / 9,
) => {
  if (profile.fovModel.kind === 'fixed-horizontal') {
    return profile.fovModel.horizontalDegrees;
  }

  if (displayMode !== 'native') return profile.fovModel.baseHorizontalDegrees;

  return horPlusHorizontalFov(
    profile.fovModel.baseHorizontalDegrees,
    profile.fovModel.referenceAspectRatio,
    positiveDimension(renderAspectRatio, profile.fovModel.referenceAspectRatio),
  );
};

export interface ProjectionViewport {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Aspect ratio used to derive vertical FOV, before visual stretch. */
  logicalAspectRatio: number;
}

/**
 * Native and stretched modes fill the canvas. Black-bars mode fits a centred
 * 4:3 viewport and leaves the remaining pixels unavailable to targets.
 */
export const projectionViewport = (
  renderWidth: number,
  renderHeight: number,
  displayMode: DisplayMode,
): ProjectionViewport => {
  const width = positiveDimension(renderWidth);
  const height = positiveDimension(renderHeight);

  if (displayMode === 'black-bars-4-3') {
    const fittedWidth = Math.min(width, height * FOUR_BY_THREE);
    const fittedHeight = Math.min(height, width / FOUR_BY_THREE);
    return {
      x: (width - fittedWidth) / 2,
      y: (height - fittedHeight) / 2,
      width: fittedWidth,
      height: fittedHeight,
      logicalAspectRatio: FOUR_BY_THREE,
    };
  }

  return {
    x: 0,
    y: 0,
    width,
    height,
    logicalAspectRatio: displayMode === 'stretched-4-3' ? FOUR_BY_THREE : width / height,
  };
};

export interface CameraAngles {
  yawDeg: number;
  pitchDeg: number;
}

export interface ProjectionOptions {
  width: number;
  height: number;
  profile: GameProfile;
  displayMode?: DisplayMode;
  logicalAspectRatio?: number;
}

export interface ProjectedTarget {
  x: number;
  y: number;
  visible: boolean;
  yawDeltaDeg: number;
  pitchDeltaDeg: number;
}

const shortestAngle = (degrees: number) => ((((degrees + 180) % 360) + 360) % 360) - 180;

const projectionGeometry = ({
  width,
  height,
  profile,
  displayMode = 'native',
  logicalAspectRatio,
}: ProjectionOptions) => {
  const viewport = projectionViewport(width, height, displayMode);
  const projectionAspect =
    displayMode === 'native'
      ? positiveDimension(logicalAspectRatio ?? viewport.logicalAspectRatio)
      : viewport.logicalAspectRatio;
  const horizontalFov = horizontalFovDegrees(profile, displayMode, projectionAspect);
  const verticalFov = toDegrees(
    2 * Math.atan(Math.tan(toRadians(horizontalFov) / 2) / projectionAspect),
  );
  return {
    viewport,
    horizontalFov,
    verticalFov,
    centerX: viewport.x + viewport.width / 2,
    centerY: viewport.y + viewport.height / 2,
    focalX: viewport.width / (2 * Math.tan(toRadians(horizontalFov) / 2)),
    focalY: viewport.height / (2 * Math.tan(toRadians(verticalFov) / 2)),
  };
};

/** Project a world-angle target into the fixed-centre-crosshair canvas. */
export const projectAngularTarget = (
  target: CameraAngles,
  camera: CameraAngles,
  options: ProjectionOptions,
): ProjectedTarget => {
  const geometry = projectionGeometry(options);
  const yawDeltaDeg = shortestAngle(target.yawDeg - camera.yawDeg);
  const pitchDeltaDeg = target.pitchDeg - camera.pitchDeg;
  const x = geometry.centerX + geometry.focalX * Math.tan(toRadians(yawDeltaDeg));
  const y = geometry.centerY - geometry.focalY * Math.tan(toRadians(pitchDeltaDeg));
  const { viewport } = geometry;
  const inFront = Math.abs(yawDeltaDeg) < 90 && Math.abs(pitchDeltaDeg) < 90;
  const visible =
    inFront &&
    x >= viewport.x &&
    x <= viewport.x + viewport.width &&
    y >= viewport.y &&
    y <= viewport.y + viewport.height;

  return { x, y, visible, yawDeltaDeg, pitchDeltaDeg };
};

/** Convert a canvas position back to its angular offset from the crosshair. */
export const screenPointToAngularOffset = (
  point: { x: number; y: number },
  options: ProjectionOptions,
): CameraAngles => {
  const geometry = projectionGeometry(options);
  return {
    yawDeg: toDegrees(Math.atan((point.x - geometry.centerX) / geometry.focalX)),
    pitchDeg: -toDegrees(Math.atan((point.y - geometry.centerY) / geometry.focalY)),
  };
};
