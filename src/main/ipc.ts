import { app, ipcMain, screen } from 'electron'
import type { PetSettings, PetStatePayload } from '@shared/types'
import { isLoginItemEnabled } from './autostart'
import type { PetBrain } from './brain'
import type { PetWindow } from './pet-window'
import type { SettingsStore } from './store'

export interface IpcDependencies {
  store: SettingsStore
  getPetWindow(): PetWindow | null
  getBrain(): PetBrain | null
  applySettings(settings: PetSettings): void
  openSettings(): void
  showPet(): void
  hidePet(): void
  showPetContextMenu(): void
  quit(): void
}

export function registerIpc(deps: IpcDependencies): void {
  ipcMain.handle('settings:get', () => deps.store.settings)

  ipcMain.handle('settings:update', (_event, patch: unknown) => {
    const settings = deps.store.update(patch)
    deps.applySettings(settings)
    return settings
  })

  ipcMain.handle('settings:reset', () => {
    const settings = deps.store.reset()
    deps.applySettings(settings)
    return settings
  })

  ipcMain.handle('app:info', () => ({
    version: app.getVersion(),
    isPackaged: app.isPackaged,
    autostartSupported: app.isPackaged,
    platform: process.platform
  }))

  ipcMain.handle('app:get-autostart', () => isLoginItemEnabled())

  ipcMain.handle('pet:get-state', (): PetStatePayload => {
    const brain = deps.getBrain()
    return {
      state: brain?.getState() ?? 'idle',
      direction: brain?.getDirection() ?? 'right',
      paused: deps.store.settings.paused
    }
  })

  ipcMain.on('pet:drag-start', () => {
    deps.getBrain()?.beginDrag(screen.getCursorScreenPoint())
  })

  ipcMain.on('pet:drag-end', () => {
    deps.getBrain()?.endDrag()
  })

  ipcMain.on('pet:click', () => {
    deps.getBrain()?.interact()
  })

  ipcMain.on('pet:open-settings', () => deps.openSettings())
  ipcMain.on('pet:context-menu', () => deps.showPetContextMenu())
  ipcMain.on('pet:show', () => deps.showPet())
  ipcMain.on('pet:hide', () => deps.hidePet())
  ipcMain.on('app:quit', () => deps.quit())
}
