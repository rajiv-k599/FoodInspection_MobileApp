import type { ComponentType } from 'react';
import { TurboModuleRegistry } from 'react-native';

import { ExpoLabelCamera } from '@/scan/ExpoLabelCamera';
import type { LabelCameraProps } from '@/scan/labelCameraTypes';

export type { CapturedPhoto, LabelCameraHandle } from '@/scan/labelCameraTypes';

/**
 * VisionCamera needs native code (NitroModules) that only exists in a build
 * made after it was installed. Importing it into an older build throws at load
 * time and takes the whole tab down, so it is only loaded when its native
 * module is present; otherwise the expo-camera version is used.
 */
function pickLabelCamera(): ComponentType<LabelCameraProps> {
  if (TurboModuleRegistry.get('NitroModules') == null) {
    if (__DEV__) {
      console.warn(
        '[LabelCamera] VisionCamera native code is missing, so lens switching is off. Rebuild the app (npx expo run:android).'
      );
    }
    return ExpoLabelCamera;
  }
  // Loaded lazily on purpose; a top-level import would run before the check above.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('@/scan/VisionLabelCamera') as typeof import('@/scan/VisionLabelCamera')).VisionLabelCamera;
}

export const LabelCamera = pickLabelCamera();
