import type { DeviceType } from 'react-native-vision-camera';

/** The parts of a VisionCamera `CameraDevice` that lens selection needs. */
export interface LensDevice {
  id: string;
  type: DeviceType;
  isVirtualDevice: boolean;
  minZoom: number;
  maxZoom: number;
}

/** One button in the lens row: a camera device plus the zoom to open it at. */
export interface LensOption {
  key: 'ultraWide' | 'main' | 'tele';
  label: string;
  accessibilityLabel: string;
  deviceId: string;
  zoom: number;
}

/** Keeps a zoom value inside the device's range. Some devices report 0 for an unknown range. */
export function clampZoom(device: LensDevice, zoom: number): number {
  if (device.maxZoom <= 0) return zoom;
  return Math.min(Math.max(zoom, device.minZoom), device.maxZoom);
}

function formatZoom(zoom: number): string {
  return `${Math.round(zoom * 10) / 10}x`;
}

/**
 * Builds the lens row for the back camera.
 *
 * Phones expose extra lenses in one of two ways, so both are handled:
 * - The main camera is a combined (logical) camera whose zoom goes below 1x,
 *   as on many Android phones. Zooming below 1x switches to the ultra-wide lens.
 * - Each lens is its own camera device, as on iPhone and some Android phones.
 *
 * The ultra-wide lens focuses closest, so it is also the "macro" lens on phones
 * that have one. Returns an empty list when there is nothing to choose.
 */
export function buildLensOptions(main: LensDevice, backDevices: readonly LensDevice[]): LensOption[] {
  const others = backDevices.filter((d) => d.id !== main.id && !d.isVirtualDevice);
  const ultraWide = others.find((d) => d.type === 'ultra-wide-angle');
  const tele = others.find((d) => d.type === 'telephoto');
  const options: LensOption[] = [];

  if (main.minZoom > 0 && main.minZoom < 0.95) {
    options.push({
      key: 'ultraWide',
      label: formatZoom(main.minZoom),
      accessibilityLabel: 'Ultra wide lens, focuses closest for small print',
      deviceId: main.id,
      zoom: main.minZoom,
    });
  } else if (ultraWide) {
    options.push({
      key: 'ultraWide',
      label: '0.5x',
      accessibilityLabel: 'Ultra wide lens, focuses closest for small print',
      deviceId: ultraWide.id,
      zoom: clampZoom(ultraWide, 1),
    });
  }

  options.push({
    key: 'main',
    label: '1x',
    accessibilityLabel: 'Main lens',
    deviceId: main.id,
    zoom: clampZoom(main, 1),
  });

  if (tele) {
    options.push({
      key: 'tele',
      label: 'Tele',
      accessibilityLabel: 'Telephoto lens',
      deviceId: tele.id,
      zoom: clampZoom(tele, 1),
    });
  } else if (main.maxZoom >= 2) {
    // No separate telephoto: zoom the main camera. Combined cameras switch to
    // their telephoto lens on their own at this zoom when they have one.
    options.push({ key: 'tele', label: '2x', accessibilityLabel: 'Zoom 2x', deviceId: main.id, zoom: 2 });
  }

  return options.length > 1 ? options : [];
}
