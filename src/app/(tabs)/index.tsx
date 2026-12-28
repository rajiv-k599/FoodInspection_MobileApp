import { Ionicons } from '@expo/vector-icons';
import { type BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router, useIsFocused } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useActiveProfile } from '@/profile/ActiveProfileContext';
import { prepareScanImage } from '@/scan/image';
import { LabelCamera, type LabelCameraHandle } from '@/scan/LabelCamera';
import { readLabel } from '@/scan/ocr';
import { setScanDraft } from '@/scan/pendingScanStore';

type CameraMode = 'label' | 'barcode';

export default function ScanScreen() {
  const theme = useTheme();
  const { profiles, isLoading, loadErrorKind, retryLoad, activeProfile, setActiveProfileId } = useActiveProfile();
  const [permission, requestPermission] = useCameraPermissions();
  const labelCameraRef = useRef<LabelCameraHandle>(null);

  const [torchOn, setTorchOn] = useState(false);
  const [mode, setMode] = useState<CameraMode>('label');
  const [detectedBarcode, setDetectedBarcode] = useState<string | undefined>(undefined);
  const [isProfilePickerOpen, setIsProfilePickerOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  // Stop the camera while another screen (Review, other tabs) covers this one.
  const isFocused = useIsFocused();

  function handleBarcodeScanned(result: BarcodeScanningResult) {
    setDetectedBarcode(result.data);
    setMode('label');
  }

  /** Compresses the photo and reads it on-device; only a readable label moves on to Review. */
  async function processPhoto(uri: string, width: number, height: number) {
    if (!activeProfile) return;
    const [base64Image, reading] = await Promise.all([prepareScanImage(uri, width, height), readLabel(uri)]);

    if (reading.status === 'noText') {
      Alert.alert('No text detected', 'Move closer and make sure the label is lit.');
      return;
    }
    if (reading.status === 'tooLittleText') {
      Alert.alert('Label not readable', 'The photo looks blurry or too far away. Hold steady, move closer and retake.');
      return;
    }

    setScanDraft({ profileId: activeProfile.id, imageUri: uri, base64Image, barcode: detectedBarcode, reading });
    setDetectedBarcode(undefined);
    router.push('/review');
  }

  async function handleCapture() {
    if (!labelCameraRef.current || !activeProfile || isBusy) return;
    setIsBusy(true);
    try {
      const photo = await labelCameraRef.current.takePhoto();
      await processPhoto(photo.uri, photo.width, photo.height);
    } catch {
      Alert.alert('Couldn’t capture photo', 'Please try again.');
    } finally {
      setIsBusy(false);
    }
  }

  async function handleUpload() {
    if (!activeProfile || isBusy) return;
    setIsBusy(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo access needed', 'Allow photo library access to upload an ingredient label.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      await processPhoto(asset.uri, asset.width, asset.height);
    } catch {
      Alert.alert('Couldn’t load photo', 'Please try another image.');
    } finally {
      setIsBusy(false);
    }
  }

  const hint = isLoading
    ? 'Loading your health profiles…'
    : loadErrorKind
      ? 'Your health profiles are needed before scanning'
      : !activeProfile
        ? 'Create a health profile before scanning'
        : mode === 'barcode'
          ? 'Point the camera at the barcode'
          : 'Fit the ingredient list in the box';

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <ThemedText type="display">FOOD INSPECTION</ThemedText>
          <Pressable
            style={styles.profileTrigger}
            onPress={() => setIsProfilePickerOpen(true)}
            disabled={profiles.length === 0}
            accessibilityRole="button"
            accessibilityLabel={`Scanning for profile ${activeProfile?.profileName ?? 'none'}. Change profile`}>
            <Ionicons name="person-outline" size={15} color={theme.textSecondary} />
            <ThemedText type="caption" themeColor="textSecondary">
              {activeProfile?.profileName ?? 'No profile'}
            </ThemedText>
            <Ionicons name="chevron-down" size={13} color={theme.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.viewfinderWrap}>
          {permission?.granted ? (
            <View style={styles.viewfinder}>
              {/* Only one camera is open at a time. Barcodes use expo-camera, which
                  scans on both platforms; VisionCamera's scanner is iOS-only. */}
              {mode === 'barcode' ? (
                <CameraView
                  style={StyleSheet.absoluteFill}
                  facing="back"
                  active={isFocused}
                  enableTorch={torchOn}
                  barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
                  onBarcodeScanned={handleBarcodeScanned}
                />
              ) : (
                <LabelCamera ref={labelCameraRef} isActive={isFocused} torchOn={torchOn} disabled={isBusy} />
              )}
              <View
                style={[
                  mode === 'barcode' ? styles.barcodeFrame : styles.frame,
                  { borderColor: mode === 'barcode' ? theme.textAccent : theme.borderStrong, pointerEvents: 'none' },
                ]}
              />
              <View style={[styles.overlayHint, { backgroundColor: theme.surface1, pointerEvents: 'none' }]}>
                {isBusy ? (
                  <View style={styles.busyRow}>
                    <ActivityIndicator size="small" color={theme.textAccent} />
                    <ThemedText type="caption" themeColor="textSecondary">
                      Reading label…
                    </ThemedText>
                  </View>
                ) : (
                  <ThemedText type="caption" themeColor="textMuted" style={styles.centerText}>
                    {hint}
                  </ThemedText>
                )}
              </View>
            </View>
          ) : (
            <View style={[styles.viewfinder, styles.permissionPrompt]}>
              <Ionicons name="camera-outline" size={32} color={theme.textMuted} />
              <ThemedText type="caption" themeColor="textMuted" style={styles.centerText}>
                Camera access is needed to scan ingredient labels.
              </ThemedText>
              {permission && !permission.canAskAgain ? (
                <Button label="Open settings" variant="primary" onPress={() => Linking.openSettings()} />
              ) : (
                <Button label="Grant camera access" variant="primary" onPress={requestPermission} />
              )}
            </View>
          )}
        </View>

        {loadErrorKind && (
          <View style={[styles.loadError, { backgroundColor: theme.bgWarning }]}>
            <Ionicons
              name={loadErrorKind === 'network' ? 'cloud-offline-outline' : 'alert-circle-outline'}
              size={16}
              color={theme.textWarning}
            />
            <ThemedText type="caption" themeColor="textWarning" style={styles.barcodeText}>
              {loadErrorKind === 'network'
                ? 'You’re offline. Connect to load your health profiles.'
                : 'We couldn’t load your health profiles.'}
            </ThemedText>
            <Pressable onPress={retryLoad} style={styles.retryButton} accessibilityRole="button">
              <ThemedText type="link" themeColor="textWarning">
                Try again
              </ThemedText>
            </Pressable>
          </View>
        )}

        {detectedBarcode && (
          <View style={[styles.barcodeChip, { backgroundColor: theme.bgSuccess }]}>
            <Ionicons name="barcode-outline" size={16} color={theme.textSuccess} />
            <ThemedText type="caption" themeColor="textSuccess" style={styles.barcodeText}>
              Barcode {detectedBarcode} added. Now photograph the ingredient list.
            </ThemedText>
            <Pressable
              onPress={() => setDetectedBarcode(undefined)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Remove barcode">
              <Ionicons name="close" size={16} color={theme.textSuccess} />
            </Pressable>
          </View>
        )}

        <View style={styles.controls}>
          <Pressable
            onPress={handleUpload}
            disabled={!activeProfile || isBusy}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Pick a photo from your gallery">
            <Ionicons
              name="image-outline"
              size={22}
              color={isBusy || !activeProfile ? theme.textMuted : theme.textSecondary}
            />
          </Pressable>
          <Pressable
            onPress={handleCapture}
            disabled={!permission?.granted || !activeProfile || isBusy || mode === 'barcode'}
            accessibilityRole="button"
            accessibilityLabel="Take photo of ingredient list"
            style={[
              styles.shutterOuter,
              { borderColor: theme.textPrimary, opacity: isBusy || mode === 'barcode' ? 0.4 : 1 },
            ]}>
            <View style={[styles.shutterInner, { backgroundColor: theme.textPrimary }]} />
          </Pressable>
          <Pressable
            onPress={() => setTorchOn((v) => !v)}
            style={styles.iconButton}
            accessibilityRole="switch"
            accessibilityState={{ checked: torchOn }}
            accessibilityLabel="Flash">
            <Ionicons
              name={torchOn ? 'flash' : 'flash-outline'}
              size={22}
              color={torchOn ? theme.textAccent : theme.textSecondary}
            />
          </Pressable>
          <Pressable
            onPress={() => setMode((m) => (m === 'barcode' ? 'label' : 'barcode'))}
            disabled={!permission?.granted}
            style={styles.iconButton}
            accessibilityRole="switch"
            accessibilityState={{ checked: mode === 'barcode' }}
            accessibilityLabel="Barcode mode">
            <Ionicons
              name="barcode-outline"
              size={22}
              color={mode === 'barcode' ? theme.textAccent : detectedBarcode ? theme.textSuccess : theme.textSecondary}
            />
          </Pressable>
        </View>
      </SafeAreaView>

      <Modal visible={isProfilePickerOpen} transparent animationType="fade">
        <Pressable style={styles.modalBackdrop} onPress={() => setIsProfilePickerOpen(false)}>
          <View style={[styles.sheet, { backgroundColor: theme.surface2 }]}>
            <ThemedText type="display" style={styles.sheetTitle}>
              Choose a profile
            </ThemedText>
            {profiles.map((p) => (
              <Pressable
                key={p.id}
                style={[styles.sheetRow, { borderTopColor: theme.border }]}
                onPress={() => {
                  setActiveProfileId(p.id);
                  setIsProfilePickerOpen(false);
                }}>
                <ThemedText type="body">{p.profileName}</ThemedText>
                {p.id === activeProfile?.id && (
                  <Ionicons name="checkmark" size={18} color={theme.textAccent} />
                )}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  profileTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewfinderWrap: {
    flex: 1,
    padding: Spacing.three,
  },
  viewfinder: {
    flex: 1,
    borderRadius: Radius.medium,
    overflow: 'hidden',
    minHeight: 340,
  },
  frame: {
    position: 'absolute',
    top: 24,
    left: 24,
    right: 24,
    bottom: 24,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: Radius.small,
  },
  barcodeFrame: {
    position: 'absolute',
    top: '35%',
    left: 40,
    right: 40,
    height: '30%',
    borderWidth: 2,
    borderRadius: Radius.small,
  },
  busyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  barcodeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginHorizontal: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.medium,
  },
  loadError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginHorizontal: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
  },
  retryButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
  barcodeText: {
    flex: 1,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayHint: {
    position: 'absolute',
    bottom: Spacing.three,
    left: Spacing.three,
    right: Spacing.three,
    padding: Spacing.two,
    borderRadius: Radius.small,
  },
  permissionPrompt: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
    paddingVertical: Spacing.three,
  },
  shutterOuter: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    borderTopLeftRadius: Radius.large,
    borderTopRightRadius: Radius.large,
    padding: Spacing.three,
  },
  sheetTitle: {
    marginBottom: Spacing.two,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
