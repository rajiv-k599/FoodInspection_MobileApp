import { useImperativeHandle, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  Camera,
  type CameraDevice,
  useCameraDevice,
  useCameraDevices,
  usePhotoOutput,
} from 'react-native-vision-camera';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { buildLensOptions } from '@/scan/cameraLenses';
import type { LabelCameraProps } from '@/scan/labelCameraTypes';

/**
 * Back camera for photographing ingredient labels, with a lens row
 * (ultra-wide, main, telephoto) for the lenses this phone has.
 */
export function VisionLabelCamera({ ref, isActive, torchOn, disabled }: LabelCameraProps) {
  const theme = useTheme();
  const mainDevice = useCameraDevice('back');
  const allDevices = useCameraDevices();
  const backDevices = useMemo(() => allDevices.filter((d) => d.position === 'back'), [allDevices]);
  const lensOptions = useMemo(
    () => (mainDevice ? buildLensOptions(mainDevice, backDevices) : []),
    [mainDevice, backDevices]
  );

  const [lensKey, setLensKey] = useState<string>('main');
  const activeLens = lensOptions.find((l) => l.key === lensKey) ?? lensOptions.find((l) => l.key === 'main');
  const device: CameraDevice | undefined =
    (activeLens && backDevices.find((d) => d.id === activeLens.deviceId)) ?? mainDevice;
  const zoom = activeLens?.deviceId === device?.id ? activeLens?.zoom : undefined;

  const photoOutput = usePhotoOutput({ qualityPrioritization: 'quality' });

  useImperativeHandle(
    ref,
    () => ({
      async takePhoto() {
        const file = await photoOutput.capturePhotoToFile({ flashMode: 'off', enableShutterSound: true }, {});
        // width/height are of the stored pixels; a sideways orientation means
        // the photo is displayed rotated, so its visible size is swapped.
        const sideways = file.orientation === 'left' || file.orientation === 'right';
        return {
          uri: file.filePath.startsWith('file://') ? file.filePath : `file://${file.filePath}`,
          width: sideways ? file.height : file.width,
          height: sideways ? file.width : file.height,
        };
      },
    }),
    [photoOutput]
  );

  if (!device) {
    return (
      <View style={[StyleSheet.absoluteFill, styles.noCamera, { backgroundColor: theme.surface1 }]}>
        <ThemedText type="caption" themeColor="textMuted">
          No back camera found on this device.
        </ThemedText>
      </View>
    );
  }

  return (
    <>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        outputs={[photoOutput]}
        isActive={isActive}
        zoom={zoom}
        getInitialZoom={() => zoom}
        torchMode={torchOn && device.hasTorch ? 'on' : 'off'}
        enableNativeTapToFocusGesture
        resizeMode="cover"
        onError={(error) => {
          // A failed zoom or torch change leaves the preview running, so it is
          // not shown to the user.
          if (__DEV__) console.warn('[LabelCamera]', error.message);
        }}
      />
      {lensOptions.length > 1 && (
        <View style={[styles.lensRow, { backgroundColor: theme.surface1 }]} accessibilityRole="radiogroup">
          {lensOptions.map((lens) => {
            const selected = lens.key === activeLens?.key;
            return (
              <Pressable
                key={lens.key}
                onPress={() => setLensKey(lens.key)}
                disabled={disabled}
                hitSlop={6}
                style={[styles.lensChip, selected && { backgroundColor: theme.textPrimary }]}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled }}
                accessibilityLabel={lens.accessibilityLabel}>
                <ThemedText type="caption" style={{ color: selected ? theme.surface1 : theme.textSecondary }}>
                  {lens.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  noCamera: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.medium,
  },
  lensRow: {
    position: 'absolute',
    top: Spacing.three,
    alignSelf: 'center',
    // Above the dashed label frame that the scan screen draws over the camera.
    zIndex: 1,
    flexDirection: 'row',
    gap: 2,
    padding: 3,
    borderRadius: 999,
  },
  lensChip: {
    minWidth: 44,
    height: 32,
    paddingHorizontal: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
});
