export type FurPresetId =
  | 'golden'
  | 'husky'
  | 'black-tan'
  | 'dalmatian'
  | 'white'
  | 'custom'

export type PetState =
  | 'idle'
  | 'walk'
  | 'sit'
  | 'sleep'
  | 'happy'
  | 'drag'
  | 'fall'
  | 'bark'

export type Direction = 'left' | 'right'

export type HatId = 'none' | 'cap' | 'tophat' | 'crown'

export type GlassesId = 'none' | 'round' | 'sun'

export interface PetPalette {
  outline: string
  fur: string
  furDark: string
  furLight: string
  patch: string
  spot: string
  nose: string
  eye: string
  tongue: string
  heart: string
}

export interface PetAccessories {
  collar: boolean
  collarColor: string
  bandana: boolean
  bandanaColor: string
  bow: boolean
  bowColor: string
  hat: HatId
  hatColor: string
  glasses: GlassesId
}

export interface PetBehavior {
  speed: number
  activity: number
  sleepEnabled: boolean
  sleepAfterMinutes: number
  followCursor: boolean
}

export interface PetWindowSettings {
  alwaysOnTop: boolean
  startWithWindows: boolean
  showNameBubble: boolean
}

export interface PetSettings {
  version: number
  name: string
  size: number
  palettePreset: FurPresetId
  palette: PetPalette
  accessories: PetAccessories
  behavior: PetBehavior
  window: PetWindowSettings
  paused: boolean
}

export interface AppInfo {
  version: string
  isPackaged: boolean
  autostartSupported: boolean
  platform: string
}

export interface PetStatePayload {
  state: PetState
  direction: Direction
  paused: boolean
}

export interface PersistedPosition {
  x: number
  y: number
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K]
}
