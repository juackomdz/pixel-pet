export const SPRITE_SIZE = 32

export const PET_PADDING_X = 4
export const PET_PADDING_TOP = 24
export const PET_PADDING_BOTTOM = 4

export const PET_SIZE_MIN = 2
export const PET_SIZE_MAX = 6

export function petDisplaySize(scale: number): number {
  return SPRITE_SIZE * scale
}

export function petWindowSize(scale: number): { width: number; height: number } {
  const display = petDisplaySize(scale)
  return {
    width: display + PET_PADDING_X * 2,
    height: display + PET_PADDING_TOP + PET_PADDING_BOTTOM
  }
}

export const SLEEP_MINUTES_OPTIONS = [1, 2, 5, 10, 15, 30, 60, 120]
