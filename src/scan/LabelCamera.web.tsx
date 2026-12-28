// VisionCamera is native-only, so the web build always uses expo-camera.
export { ExpoLabelCamera as LabelCamera } from '@/scan/ExpoLabelCamera';
export type { CapturedPhoto, LabelCameraHandle } from '@/scan/labelCameraTypes';
