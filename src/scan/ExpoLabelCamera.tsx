import { CameraView } from 'expo-camera';
import { useImperativeHandle, useRef } from 'react';
import { StyleSheet } from 'react-native';

import type { LabelCameraProps } from '@/scan/labelCameraTypes';

/**
 * Label camera without lens switching. Used on web, where VisionCamera does
 * not exist, and on a native build that does not include VisionCamera yet.
 */
export function ExpoLabelCamera({ ref, isActive, torchOn }: LabelCameraProps) {
  const cameraRef = useRef<CameraView>(null);

  useImperativeHandle(ref, () => ({
    async takePhoto() {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 1 });
      if (!photo?.uri) throw new Error('No photo captured');
      return { uri: photo.uri, width: photo.width, height: photo.height };
    },
  }));

  return (
    <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" active={isActive} enableTorch={torchOn} />
  );
}
