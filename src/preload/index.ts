import { contextBridge, ipcRenderer } from 'electron'
import type { PixelPetApi } from '@shared/api'
import type { AppInfo, PetSettings, PetStatePayload } from '@shared/types'

const api: PixelPetApi = {
  getSettings: () => ipcRenderer.invoke('settings:get') as Promise<PetSettings>,
  updateSettings: (patch) =>
    ipcRenderer.invoke('settings:update', patch) as Promise<PetSettings>,
  resetSettings: () => ipcRenderer.invoke('settings:reset') as Promise<PetSettings>,
  getAppInfo: () => ipcRenderer.invoke('app:info') as Promise<AppInfo>,
  getAutostart: () => ipcRenderer.invoke('app:get-autostart') as Promise<boolean>,
  getPetState: () => ipcRenderer.invoke('pet:get-state') as Promise<PetStatePayload>,
  openSettings: () => ipcRenderer.send('pet:open-settings'),
  dragStart: () => ipcRenderer.send('pet:drag-start'),
  dragEnd: () => ipcRenderer.send('pet:drag-end'),
  clickPet: () => ipcRenderer.send('pet:click'),
  showContextMenu: () => ipcRenderer.send('pet:context-menu'),
  showPet: () => ipcRenderer.send('pet:show'),
  hidePet: () => ipcRenderer.send('pet:hide'),
  quit: () => ipcRenderer.send('app:quit'),
  onSettingsChanged: (callback) => {
    const listener = (_event: unknown, settings: PetSettings): void => callback(settings)
    ipcRenderer.on('settings:changed', listener)
    return () => ipcRenderer.removeListener('settings:changed', listener)
  },
  onPetState: (callback) => {
    const listener = (_event: unknown, state: PetStatePayload): void => callback(state)
    ipcRenderer.on('pet:state', listener)
    return () => ipcRenderer.removeListener('pet:state', listener)
  },
  onHover: (callback) => {
    const listener = (_event: unknown, hovered: boolean): void => callback(hovered)
    ipcRenderer.on('pet:hover', listener)
    return () => ipcRenderer.removeListener('pet:hover', listener)
  }
}

contextBridge.exposeInMainWorld('pixelpet', api)
