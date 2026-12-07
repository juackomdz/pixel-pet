import type { FurPresetId, PetPalette } from './types'

export type PresetId = Exclude<FurPresetId, 'custom'>

export interface FurPreset {
  label: string
  description: string
  palette: PetPalette
}

export const FUR_PRESETS: Record<PresetId, FurPreset> = {
  golden: {
    label: 'Dorado',
    description: 'Golden retriever clásico',
    palette: {
      outline: '#3a2415',
      fur: '#e8a33d',
      furDark: '#c47c24',
      furLight: '#f8cf78',
      patch: '#ffe6b0',
      spot: '#d18b2c',
      nose: '#2a1a10',
      eye: '#24160c',
      tongue: '#ef6f7a',
      heart: '#ff5c8a'
    }
  },
  husky: {
    label: 'Gris ártico',
    description: 'Gris y blanco',
    palette: {
      outline: '#1f2937',
      fur: '#9ca3af',
      furDark: '#6b7280',
      furLight: '#e5e7eb',
      patch: '#f8fafc',
      spot: '#4b5563',
      nose: '#111827',
      eye: '#38bdf8',
      tongue: '#f472b6',
      heart: '#f472b6'
    }
  },
  'black-tan': {
    label: 'Negro y fuego',
    description: 'Contraste oscuro',
    palette: {
      outline: '#111111',
      fur: '#3a332d',
      furDark: '#241f1b',
      furLight: '#5a4d42',
      patch: '#c47a2c',
      spot: '#1a1613',
      nose: '#0a0a0a',
      eye: '#f5b942',
      tongue: '#ef6f7a',
      heart: '#ff5c8a'
    }
  },
  dalmatian: {
    label: 'Moteado',
    description: 'Blanco con manchas',
    palette: {
      outline: '#1f2937',
      fur: '#f8fafc',
      furDark: '#cbd5e1',
      furLight: '#ffffff',
      patch: '#ffffff',
      spot: '#1f2937',
      nose: '#111827',
      eye: '#111827',
      tongue: '#f472b6',
      heart: '#ff5c8a'
    }
  },
  white: {
    label: 'Blanco',
    description: 'Pelaje claro',
    palette: {
      outline: '#7c6a58',
      fur: '#f5efe6',
      furDark: '#d9cdbf',
      furLight: '#ffffff',
      patch: '#fff8ee',
      spot: '#e8dfd2',
      nose: '#3a2a20',
      eye: '#2a1a10',
      tongue: '#ef6f7a',
      heart: '#ff5c8a'
    }
  }
}

export const PRESET_IDS: PresetId[] = [
  'golden',
  'husky',
  'black-tan',
  'dalmatian',
  'white'
]

export const PALETTE_KEYS: (keyof PetPalette)[] = [
  'outline',
  'fur',
  'furDark',
  'furLight',
  'patch',
  'spot',
  'nose',
  'eye',
  'tongue',
  'heart'
]

export const PALETTE_LABELS: Record<keyof PetPalette, string> = {
  outline: 'Contorno',
  fur: 'Pelaje',
  furDark: 'Sombra',
  furLight: 'Luz',
  patch: 'Hocico y pecho',
  spot: 'Manchas',
  nose: 'Nariz',
  eye: 'Ojos',
  tongue: 'Lengua',
  heart: 'Corazones'
}
