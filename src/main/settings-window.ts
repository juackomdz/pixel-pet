import { BrowserWindow, nativeImage, screen } from 'electron'
import { join } from 'node:path'
import { createIconPng } from './icon'

export class SettingsWindow {
  private win: BrowserWindow | null = null
  private quitting = false

  constructor(private readonly onVisibilityChange: (open: boolean) => void) {}

  show(): void {
    if (this.win && !this.win.isDestroyed()) {
      if (this.win.isMinimized()) this.win.restore()
      this.win.show()
      this.win.focus()
      return
    }

    const workArea = screen.getPrimaryDisplay().workArea
    const width = Math.min(980, Math.max(720, workArea.width - 80))
    const height = Math.min(720, Math.max(480, workArea.height - 80))

    this.win = new BrowserWindow({
      width,
      height,
      minWidth: Math.min(820, width),
      minHeight: Math.min(600, height),
      center: true,
      show: false,
      autoHideMenuBar: true,
      backgroundColor: '#0f1115',
      title: 'PixelPet — Ajustes',
      icon: nativeImage.createFromBuffer(createIconPng(256)),
      webPreferences: {
        preload: join(__dirname, '../preload/index.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false
      }
    })

    this.win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

    this.win.once('ready-to-show', () => {
      if (!this.win || this.win.isDestroyed()) return
      this.win.show()
      this.win.focus()
    })

    this.win.on('show', () => this.onVisibilityChange(true))
    this.win.on('hide', () => this.onVisibilityChange(false))
    this.win.on('closed', () => {
      this.win = null
      this.onVisibilityChange(false)
    })

    this.win.on('close', (event) => {
      if (this.quitting) return
      event.preventDefault()
      this.win?.hide()
    })

    this.loadRenderer()
  }

  private loadRenderer(): void {
    if (!this.win) return
    const rendererUrl = process.env['ELECTRON_RENDERER_URL']
    if (rendererUrl) {
      void this.win.loadURL(`${rendererUrl}/settings/index.html`)
    } else {
      void this.win.loadFile(join(__dirname, '../renderer/settings/index.html'))
    }
  }

  hide(): void {
    this.win?.hide()
  }

  send(channel: string, payload: unknown): void {
    if (!this.win || this.win.isDestroyed() || this.win.webContents.isDestroyed()) return
    this.win.webContents.send(channel, payload)
  }

  isOpen(): boolean {
    return Boolean(this.win && !this.win.isDestroyed() && this.win.isVisible())
  }

  destroy(): void {
    this.quitting = true
    if (this.win && !this.win.isDestroyed()) this.win.destroy()
    this.win = null
  }
}
