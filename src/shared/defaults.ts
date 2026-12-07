import { FUR_PRESETS } from './palettes'
import type { PetSettings } from './types'

export const SETTINGS_VERSION = 1

export const DEFAULT_SETTINGS: PetSettings = {
  version: SETTINGS_VERSION,
  name: 'Firulais',
  size: 4,
  palettePreset: 'golden',
  palette: { ...FUR_PRESETS.golden.palette },
  accessories: {
    collar: true,
    collarColor: '#d94f4f',
    bandana: false,
    bandanaColor: '#4f8fd9',
    bow: false,
    bowColor: '#e05a8a',
    hat: 'none',
    hatColor: '#4f8fd9',
    glasses: 'none'
  },
  behavior: {
    speed: 48,
    activity: 55,
    sleepEnabled: true,
    sleepAfterMinutes: 5,
    followCursor: false
  },
  window: {
    alwaysOnTop: true,
    startWithWindows: false,
    showNameBubble: false
  },
  paused: false
}

export function cloneSettings(settings: PetSettings): PetSettings {
  return JSON.parse(JSON.stringify(settings)) as PetSettings
}

export function createDefaultSettings(): PetSettings {
  return cloneSettings(DEFAULT_SETTINGS)
}
