import { app, Menu, screen } from 'electron'
import { join } from 'node:path'
import type { PetSettings } from '@shared/types'
import { isLoginItemEnabled, setLoginItemEnabled } from './autostart'
import { PetBrain } from './brain'
import type { PetBrainHost } from './brain'
import { registerIpc } from './ipc'
import type { IpcDependencies } from './ipc'
import { PetWindow } from './pet-window'
import type { PetWindowHost } from './pet-window'
import { SettingsWindow } from './settings-window'
import { SettingsStore } from './store'
import { TrayController } from './tray'
import type { TrayActions } from './tray'

app.setName('PixelPet')
app.setPath('userData', join(app.getPath('appData'), 'PixelPet'))

let store: SettingsStore
let petWindow: PetWindow
let brain: PetBrain
let settingsWindow: SettingsWindow
let tray: TrayController
let isQuitting = false

function syncAutostart(settings: PetSettings): void {
  if (!app.isPackaged) return
  if (isLoginItemEnabled() === settings.window.startWithWindows) return

  setLoginItemEnabled(settings.window.startWithWindows)
}

function applySettings(settings: PetSettings): void {
  petWindow.setSettings(settings)
  brain.onSettingsChanged()
  tray.refresh()
  settingsWindow.send('settings:changed', settings)
  syncAutostart(settings)
}

function updateSettings(patch: unknown): PetSettings {
  const settings = store.update(patch)
  applySettings(settings)
  return settings
}

function openSettings(): void {
  settingsWindow?.show()
}

function showPet(): void {
  if (!petWindow) return
  petWindow.show()
  brain?.setHidden(false)
  tray?.refresh()
}

function hidePet(): void {
  if (!petWindow) return
  petWindow.hide()
  brain?.setHidden(true)
  tray?.refresh()
}

function togglePause(): void {
  updateSettings({ paused: !store.settings.paused })
}

function toggleAlwaysOnTop(): void {
  updateSettings({
    window: { alwaysOnTop: !store.settings.window.alwaysOnTop }
  })
}

function toggleAutostart(): void {
  if (!app.isPackaged) return
  updateSettings({
    window: { startWithWindows: !store.settings.window.startWithWindows }
  })
}

function showPetContextMenu(): void {
  brain?.wake()

  const menu = Menu.buildFromTemplate([
    {
      label: 'Ajustes…',
      click: () => openSettings()
    },
    {
      label: 'Pausar comportamientos',
      type: 'checkbox',
      checked: store.settings.paused,
      click: () => togglePause()
    },
    {
      label: `Ocultar a ${store.settings.name}`,
      click: () => hidePet()
    },
    { type: 'separator' },
    {
      label: 'Salir de PixelPet',
      click: () => quitApp()
    }
  ])

  menu.popup({ window: petWindow.getNativeWindow() })
}

function quitApp(): void {
  if (isQuitting) return
  isQuitting = true
  store.flush()
  brain.stop()
  app.quit()
}

function createApp(): void {
  app.setAppUserModelId('com.pixelpet.app')
  Menu.setApplicationMenu(null)

  store = new SettingsStore()

  if (app.isPackaged) {
    const login = isLoginItemEnabled()
    if (store.settings.window.startWithWindows !== login) {
      store.update({ window: { startWithWindows: login } })
    }
  }

  const petHost: PetWindowHost = {
    getSettings: () => store.settings,
    isDragging: () => brain?.isDragging() ?? false,
    onDragStart: (cursor) => brain?.beginDrag(cursor),
    onDragEnd: () => brain?.endDrag(),
    onInteract: () => brain?.interact(),
    onOpenSettings: () => openSettings(),
    onContextMenu: () => showPetContextMenu(),
    onPositionChanged: (position) => store.setPosition(position),
    onVisibilityChanged: () => tray?.refresh()
  }

  settingsWindow = new SettingsWindow((open) => {
    petWindow?.setSettingsWindowOpen(open)
  })

  petWindow = new PetWindow(store.settings, store.position, petHost)

  screen.on('display-removed', () => petWindow.ensureOnScreen())
  screen.on('display-metrics-changed', () => petWindow.ensureOnScreen())

  const brainHost: PetBrainHost = {
    getBounds: () => petWindow.getBounds(),
    setPosition: (x, y) => petWindow.setPosition(x, y),
    setState: (state, direction) => petWindow.setState(state, direction),
    getSettings: () => store.settings
  }

  brain = new PetBrain(brainHost)
  brain.start()

  const trayActions: TrayActions = {
    getPetName: () => store.settings.name,
    isPetVisible: () => petWindow?.isVisible() ?? false,
    isPaused: () => store.settings.paused,
    isAlwaysOnTop: () => store.settings.window.alwaysOnTop,
    canAutostart: () => app.isPackaged,
    isAutostartEnabled: () =>
      app.isPackaged ? isLoginItemEnabled() : store.settings.window.startWithWindows,
    toggleVisibility: () => {
      if (petWindow?.isVisible()) hidePet()
      else showPet()
    },
    openSettings: () => openSettings(),
    togglePause: () => togglePause(),
    toggleAlwaysOnTop: () => toggleAlwaysOnTop(),
    toggleAutostart: () => toggleAutostart(),
    quit: () => quitApp()
  }

  tray = new TrayController(trayActions)

  const ipcDeps: IpcDependencies = {
    store,
    getPetWindow: () => petWindow,
    getBrain: () => brain,
    applySettings,
    openSettings,
    showPet,
    hidePet,
    showPetContextMenu,
    quit: quitApp
  }

  registerIpc(ipcDeps)
  applySettings(store.settings)
}

const gotLock = app.requestSingleInstanceLock()

if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    showPet()
    openSettings()
  })

  app.on('activate', () => {
    if (petWindow) showPet()
  })

  app.on('window-all-closed', () => {
    // App de bandeja: no cerramos al ocultar ventanas.
  })

  app.on('before-quit', () => {
    isQuitting = true
    store?.flush()
    brain?.stop()
    tray?.destroy()
    settingsWindow?.destroy()
    petWindow?.destroy()
  })

  app
    .whenReady()
    .then(createApp)
    .catch((error) => {
      console.error('[main] No se pudo iniciar PixelPet:', error)
      app.quit()
    })
}
