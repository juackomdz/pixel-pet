import { SLEEP_MINUTES_OPTIONS } from './constants'
import { createDefaultSettings, SETTINGS_VERSION } from './defaults'
import { FUR_PRESETS, PALETTE_KEYS, PRESET_IDS } from './palettes'
import type {
  DeepPartial,
  FurPresetId,
  GlassesId,
  HatId,
  PetPalette,
  PetSettings
} from './types'

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR.test(value)
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function normalizeNumber(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' && typeof value !== 'string') {
    return clamp(Math.round(fallback), min, max)
  }
  if (typeof value === 'string' && value.trim() === '') {
    return clamp(Math.round(fallback), min, max)
  }

  const parsed = Number(value)
  return clamp(Math.round(Number.isFinite(parsed) ? parsed : fallback), min, max)
}

function normalizeBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (value === 'true') return true
  if (value === 'false') return false
  return fallback
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function deepMerge<T>(base: T, patch: DeepPartial<T>): T {
  const result = clone(base) as Record<string, unknown>
  if (!isPlainObject(patch)) return result as T

  for (const [key, patchValue] of Object.entries(patch)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue
    if (patchValue === undefined) continue

    const baseValue = result[key]
    if (isPlainObject(patchValue) && isPlainObject(baseValue)) {
      result[key] = deepMerge(baseValue, patchValue as DeepPartial<typeof baseValue>)
    } else {
      result[key] = patchValue
    }
  }

  return result as T
}

function normalizePalette(
  candidate: DeepPartial<PetPalette> | undefined,
  fallback: PetPalette
): PetPalette {
  const result = { ...fallback }
  if (!candidate) return result

  for (const key of PALETTE_KEYS) {
    const value = candidate[key]
    if (isHexColor(value)) result[key] = value
  }

  return result
}

export function applyPalettePreset(settings: PetSettings, preset: FurPresetId): PetSettings {
  if (preset === 'custom') {
    return { ...clone(settings), palettePreset: 'custom' }
  }

  return {
    ...clone(settings),
    palettePreset: preset,
    palette: { ...FUR_PRESETS[preset].palette }
  }
}

export function normalizeSettings(raw: unknown): PetSettings {
  const defaults = createDefaultSettings()
  const merged = isPlainObject(raw)
    ? deepMerge(defaults, raw as DeepPartial<PetSettings>)
    : defaults

  merged.version = SETTINGS_VERSION

  const name = typeof merged.name === 'string' ? merged.name.trim() : ''
  merged.name = (name || defaults.name).slice(0, 24)

  merged.size = normalizeNumber(merged.size, defaults.size, 2, 6)

  const preset = merged.palettePreset as FurPresetId
  const validPreset =
    preset === 'custom' || (PRESET_IDS as readonly string[]).includes(preset)
      ? preset
      : defaults.palettePreset

  merged.palettePreset = validPreset
  const fallbackPalette =
    validPreset === 'custom'
      ? defaults.palette
      : FUR_PRESETS[validPreset as Exclude<FurPresetId, 'custom'>].palette

  merged.palette = normalizePalette(merged.palette, fallbackPalette)

  if (validPreset !== 'custom') {
    // Un preset siempre manda sobre los colores guardados.
    merged.palette = { ...FUR_PRESETS[validPreset as Exclude<FurPresetId, 'custom'>].palette }
  }

  merged.accessories = deepMerge(defaults.accessories, merged.accessories ?? {})
  merged.accessories.collar = normalizeBoolean(
    merged.accessories.collar,
    defaults.accessories.collar
  )
  merged.accessories.bandana = normalizeBoolean(
    merged.accessories.bandana,
    defaults.accessories.bandana
  )
  merged.accessories.bow = normalizeBoolean(merged.accessories.bow, defaults.accessories.bow)
  merged.accessories.collarColor = isHexColor(merged.accessories.collarColor)
    ? merged.accessories.collarColor
    : defaults.accessories.collarColor
  merged.accessories.bandanaColor = isHexColor(merged.accessories.bandanaColor)
    ? merged.accessories.bandanaColor
    : defaults.accessories.bandanaColor
  merged.accessories.bowColor = isHexColor(merged.accessories.bowColor)
    ? merged.accessories.bowColor
    : defaults.accessories.bowColor
  merged.accessories.hatColor = isHexColor(merged.accessories.hatColor)
    ? merged.accessories.hatColor
    : defaults.accessories.hatColor

  const hats: HatId[] = ['none', 'cap', 'tophat', 'crown']
  if (!hats.includes(merged.accessories.hat)) merged.accessories.hat = 'none'

  const glasses: GlassesId[] = ['none', 'round', 'sun']
  if (!glasses.includes(merged.accessories.glasses)) merged.accessories.glasses = 'none'

  merged.behavior = deepMerge(defaults.behavior, merged.behavior ?? {})
  merged.behavior.speed = normalizeNumber(
    merged.behavior.speed,
    defaults.behavior.speed,
    20,
    120
  )
  merged.behavior.activity = normalizeNumber(
    merged.behavior.activity,
    defaults.behavior.activity,
    0,
    100
  )
  const sleepMinutes = normalizeNumber(
    merged.behavior.sleepAfterMinutes,
    defaults.behavior.sleepAfterMinutes,
    1,
    120
  )
  merged.behavior.sleepAfterMinutes = SLEEP_MINUTES_OPTIONS.reduce((closest, option) =>
    Math.abs(option - sleepMinutes) < Math.abs(closest - sleepMinutes) ? option : closest
  )
  merged.behavior.sleepEnabled = normalizeBoolean(
    merged.behavior.sleepEnabled,
    defaults.behavior.sleepEnabled
  )
  merged.behavior.followCursor = normalizeBoolean(
    merged.behavior.followCursor,
    defaults.behavior.followCursor
  )

  merged.window = deepMerge(defaults.window, merged.window ?? {})
  merged.window.alwaysOnTop = normalizeBoolean(
    merged.window.alwaysOnTop,
    defaults.window.alwaysOnTop
  )
  merged.window.startWithWindows = normalizeBoolean(
    merged.window.startWithWindows,
    defaults.window.startWithWindows
  )
  merged.window.showNameBubble = normalizeBoolean(
    merged.window.showNameBubble,
    defaults.window.showNameBubble
  )

  merged.paused = normalizeBoolean(merged.paused, defaults.paused)

  return merged
}

export function updateSettings(base: PetSettings, patch: unknown): PetSettings {
  if (!isPlainObject(patch)) return clone(base)

  const merged = deepMerge(base, patch as DeepPartial<PetSettings>)

  // Si cambió la paleta a mano, el preset pasa a "custom".
  if (isPlainObject(patch.palette) && !('palettePreset' in patch)) {
    merged.palettePreset = 'custom'
  }

  if (
    isPlainObject(patch.palette) &&
    typeof patch.palettePreset === 'string' &&
    patch.palettePreset !== 'custom'
  ) {
    const preset = patch.palettePreset as Exclude<FurPresetId, 'custom'>
    if (FUR_PRESETS[preset]) {
      merged.palette = { ...FUR_PRESETS[preset].palette }
    }
  }

  return normalizeSettings(merged)
}
