import { Menu, Tray, nativeImage } from 'electron'
import { createIconPng } from './icon'

export interface TrayActions {
  getPetName(): string
  isPetVisible(): boolean
  isPaused(): boolean
  isAlwaysOnTop(): boolean
  canAutostart(): boolean
  isAutostartEnabled(): boolean
  toggleVisibility(): void
  openSettings(): void
  togglePause(): void
  toggleAlwaysOnTop(): void
  toggleAutostart(): void
  quit(): void
}

export class TrayController {
  private readonly tray: Tray

  constructor(private readonly actions: TrayActions) {
    const icon = nativeImage.createFromBuffer(createIconPng(32))
    this.tray = new Tray(icon)
    this.tray.on('click', () => this.actions.openSettings())
    this.refresh()
  }

  refresh(): void {
    const name = this.actions.getPetName()
    const visible = this.actions.isPetVisible()

    const menu = Menu.buildFromTemplate([
      {
        label: visible ? `Ocultar a ${name}` : `Mostrar a ${name}`,
        click: () => this.actions.toggleVisibility()
      },
      {
        label: 'Ajustes…',
        click: () => this.actions.openSettings()
      },
      { type: 'separator' },
      {
        label: 'Pausar comportamientos',
        type: 'checkbox',
        checked: this.actions.isPaused(),
        click: () => this.actions.togglePause()
      },
      {
        label: 'Siempre visible',
        type: 'checkbox',
        checked: this.actions.isAlwaysOnTop(),
        click: () => this.actions.toggleAlwaysOnTop()
      },
      {
        label: 'Iniciar con Windows',
        type: 'checkbox',
        checked: this.actions.isAutostartEnabled(),
        enabled: this.actions.canAutostart(),
        click: () => this.actions.toggleAutostart()
      },
      { type: 'separator' },
      {
        label: 'Salir de PixelPet',
        click: () => this.actions.quit()
      }
    ])

    this.tray.setToolTip(`PixelPet — ${name}`)
    this.tray.setContextMenu(menu)
  }

  destroy(): void {
    this.tray.destroy()
  }
}
