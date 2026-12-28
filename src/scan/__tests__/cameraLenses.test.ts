import { describe, expect, it } from '@jest/globals';

import { buildLensOptions, clampZoom, type LensDevice } from '@/scan/cameraLenses';

function device(overrides: Partial<LensDevice> & Pick<LensDevice, 'id'>): LensDevice {
  return { type: 'wide-angle', isVirtualDevice: false, minZoom: 1, maxZoom: 10, ...overrides };
}

describe('buildLensOptions', () => {
  it('uses zoom below 1x on a combined Android camera for the ultra-wide lens', () => {
    const main = device({ id: '0', type: 'triple', isVirtualDevice: true, minZoom: 0.6, maxZoom: 30 });
    const options = buildLensOptions(main, [main]);
    expect(options.map((o) => [o.key, o.label, o.deviceId, o.zoom])).toEqual([
      ['ultraWide', '0.6x', '0', 0.6],
      ['main', '1x', '0', 1],
      ['tele', '2x', '0', 2],
    ]);
  });

  it('switches to separate lens devices when the phone lists them (iPhone)', () => {
    const main = device({ id: 'wide' });
    const ultraWide = device({ id: 'uw', type: 'ultra-wide-angle' });
    const tele = device({ id: 'tele', type: 'telephoto' });
    const triple = device({ id: 'triple', type: 'triple', isVirtualDevice: true });
    const options = buildLensOptions(main, [main, ultraWide, tele, triple]);
    expect(options.map((o) => [o.key, o.label, o.deviceId])).toEqual([
      ['ultraWide', '0.5x', 'uw'],
      ['main', '1x', 'wide'],
      ['tele', 'Tele', 'tele'],
    ]);
  });

  it('ignores combined cameras when picking separate lenses', () => {
    const main = device({ id: 'wide', maxZoom: 1 });
    const dualWide = device({ id: 'dw', type: 'ultra-wide-angle', isVirtualDevice: true });
    expect(buildLensOptions(main, [main, dualWide])).toEqual([]);
  });

  it('offers 2x zoom when there is no telephoto lens', () => {
    const main = device({ id: 'wide', maxZoom: 8 });
    expect(buildLensOptions(main, [main]).map((o) => o.label)).toEqual(['1x', '2x']);
  });

  it('shows no lens row when there is only one choice', () => {
    const main = device({ id: 'wide', maxZoom: 1.5 });
    expect(buildLensOptions(main, [main])).toEqual([]);
  });
});

describe('clampZoom', () => {
  it('keeps zoom inside the device range', () => {
    expect(clampZoom(device({ id: 'a', minZoom: 1, maxZoom: 5 }), 0.5)).toBe(1);
    expect(clampZoom(device({ id: 'a', minZoom: 1, maxZoom: 5 }), 9)).toBe(5);
  });

  it('leaves zoom alone when the device reports no range', () => {
    expect(clampZoom(device({ id: 'a', minZoom: 0, maxZoom: 0 }), 1)).toBe(1);
  });
});
