import type { PixelPetApi } from '../shared/api'

declare global {
  interface Window {
    pixelpet: PixelPetApi
  }
}

export {}
