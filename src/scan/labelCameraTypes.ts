import type { Ref } from 'react';

export interface CapturedPhoto {
  uri: string;
  width: number;
  height: number;
}

export interface LabelCameraHandle {
  takePhoto(): Promise<CapturedPhoto>;
}

export interface LabelCameraProps {
  ref?: Ref<LabelCameraHandle>;
  isActive: boolean;
  torchOn: boolean;
  /** Disables the lens buttons, for example while a photo is being processed. */
  disabled?: boolean;
}
