import type { AppInfo, PetSettings, PetStatePayload } from './types'

export interface PixelPetApi {
  getSettings(): Promise<PetSettings>
  updateSettings(patch: unknown): Promise<PetSettings>
  resetSettings(): Promise<PetSettings>
  getAppInfo(): Promise<AppInfo>
  getAutostart(): Promise<boolean>
  getPetState(): Promise<PetStatePayload>
  openSettings(): void
  dragStart(): void
  dragEnd(): void
  clickPet(): void
  showContextMenu(): void
  showPet(): void
  hidePet(): void
  quit(): void
  onSettingsChanged(callback: (settings: PetSettings) => void): () => void
  onPetState(callback: (state: PetStatePayload) => void): () => void
  onHover(callback: (hovered: boolean) => void): () => void
}
