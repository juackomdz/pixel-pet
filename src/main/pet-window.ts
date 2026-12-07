import { BrowserWindow, nativeImage, screen } from 'electron'
import type { Point, Rectangle } from 'electron'
import { join } from 'node:path'
import {
  PET_PADDING_TOP,
  PET_PADDING_X,
  petDisplaySize,
  petWindowSize
} from '@shared/constants'
import { clamp } from '@shared/settings'
import type {
  Direction,
  PetSettings,
  PetState,
  PetStatePayload,
  PersistedPosition
} from '@shared/types'
import { createIconPng } from './icon'

export interface PetWindowHost {
  getSettings(): PetSettings
  isDragging(): boolean
  onDragStart(cursor: Point): void
  onDragEnd(): void
  onInteract(): void
  onOpenSettings(): void
  onContextMenu(): void
  onPositionChanged(position: PersistedPosition): void
  onVisibilityChanged?(): void
}

const HIT_TEST_MS = 50

export class PetWindow {
  private readonly win: BrowserWindow
  private settings: PetSettings
  private state: PetState = 'idle'
  private direction: Direction = 'right'
  private ready = false
  private hovered = false
  private ignoring = true
  private hitTimer: NodeJS.Timeout | null = null
  private settingsWindowOpen = false

  constructor(
    settings: PetSettings,
    savedPosition: PersistedPosition | undefined,
    private readonly host: PetWindowHost
  ) {
    this.settings = settings
    const { width, height } = petWindowSize(settings.size)
    const position = this.initialPosition(savedPosition, width, height)

    this.win = new BrowserWindow({
      width,
      height,
      x: position.x,
      y: position.y,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      hasShadow: false,
      focusable: false,
      alwaysOnTop: settings.window.alwaysOnTop,
      show: false,
      icon: nativeImage.createFromBuffer(createIconPng(256)),
      webPreferences: {
        preload: join(__dirname, '../preload/index.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        backgroundThrottling: false
      }
    })

    this.win.setAlwaysOnTop(settings.window.alwaysOnTop, 'floating')
    this.win.setIgnoreMouseEvents(true, { forward: true })
    this.win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

    this.win.webContents.on('did-finish-load', () => {
      this.ready = true
      this.sendSettings()
      this.sendState()
      this.send('pet:hover', this.hovered)
    })

    this.win.once('ready-to-show', () => {
      this.win.showInactive()
      this.startHitTest()
      this.host.onVisibilityChanged?.()
    })

    this.win.on('closed', () => {
      if (this.hitTimer) clearInterval(this.hitTimer)
      this.hitTimer = null
    })

    this.loadRenderer()
  }

  private loadRenderer(): void {
    const rendererUrl = process.env['ELECTRON_RENDERER_URL']
    if (rendererUrl) {
      void this.win.loadURL(`${rendererUrl}/pet/index.html`)
    } else {
      void this.win.loadFile(join(__dirname, '../renderer/pet/index.html'))
    }
  }

  private initialPosition(
    saved: PersistedPosition | undefined,
    width: number,
    height: number
  ): PersistedPosition {
    if (saved) {
      return this.clampPosition(saved, width, height)
    }

    const workArea = screen.getPrimaryDisplay().workArea
    return {
      x: workArea.x + workArea.width - width - 32,
      y: workArea.y + workArea.height - height
    }
  }

  private clampPosition(
    position: PersistedPosition,
    width: number,
    height: number
  ): PersistedPosition {
    const display = screen.getDisplayNearestPoint({
      x: position.x + Math.round(width / 2),
      y: position.y + Math.round(height / 2)
    })
    const workArea = display.workArea
    return {
      x: clamp(position.x, workArea.x, workArea.x + workArea.width - width),
      y: clamp(position.y, workArea.y, workArea.y + workArea.height - height)
    }
  }

  getNativeWindow(): BrowserWindow {
    return this.win
  }

  getBounds(): Rectangle {
    return this.win.getBounds()
  }

  getDogScreenRect(): Rectangle {
    const bounds = this.win.getBounds()
    const display = petDisplaySize(this.settings.size)
    return {
      x: bounds.x + PET_PADDING_X,
      y: bounds.y + PET_PADDING_TOP,
      width: display,
      height: display
    }
  }

  setPosition(x: number, y: number): void {
    if (this.win.isDestroyed()) return
    const bounds = this.win.getBounds()
    const nextX = Math.round(x)
    const nextY = Math.round(y)
    if (bounds.x === nextX && bounds.y === nextY) return

    this.win.setPosition(nextX, nextY, false)
    this.host.onPositionChanged({ x: nextX, y: nextY })
  }

  ensureOnScreen(): void {
    if (this.win.isDestroyed()) return

    const bounds = this.win.getBounds()
    const display = screen.getDisplayNearestPoint({
      x: bounds.x + Math.round(bounds.width / 2),
      y: bounds.y + Math.round(bounds.height / 2)
    })
    const workArea = display.workArea
    const nextX = clamp(
      bounds.x,
      workArea.x,
      Math.max(workArea.x, workArea.x + workArea.width - bounds.width)
    )
    const nextY = clamp(
      bounds.y,
      workArea.y,
      Math.max(workArea.y, workArea.y + workArea.height - bounds.height)
    )

    if (nextX !== bounds.x || nextY !== bounds.y) {
      this.setPosition(nextX, nextY)
    }
  }

  setSettings(settings: PetSettings): void {
    const previous = this.settings
    this.settings = settings

    if (previous.size !== settings.size && !this.win.isDestroyed()) {
      const oldBounds = this.win.getBounds()
      const next = petWindowSize(settings.size)
      const centerX = oldBounds.x + oldBounds.width / 2
      const bottomY = oldBounds.y + oldBounds.height
      const display = screen.getDisplayNearestPoint({
        x: Math.round(centerX),
        y: Math.round(bottomY - next.height / 2)
      })
      const workArea = display.workArea
      const nextX = clamp(
        Math.round(centerX - next.width / 2),
        workArea.x,
        Math.max(workArea.x, workArea.x + workArea.width - next.width)
      )
      const nextY = clamp(
        Math.round(bottomY - next.height),
        workArea.y,
        Math.max(workArea.y, workArea.y + workArea.height - next.height)
      )
      this.win.setBounds({
        x: nextX,
        y: nextY,
        width: next.width,
        height: next.height
      })
      this.host.onPositionChanged({ x: nextX, y: nextY })
    }

    this.applyAlwaysOnTop()
    this.sendSettings()
    this.sendState()
  }

  setState(state: PetState, direction: Direction): void {
    this.state = state
    this.direction = direction
    this.sendState()
  }

  setPaused(): void {
    this.sendState()
  }

  setSettingsWindowOpen(open: boolean): void {
    this.settingsWindowOpen = open
    this.applyAlwaysOnTop()
  }

  private applyAlwaysOnTop(): void {
    if (this.win.isDestroyed()) return
    this.win.setAlwaysOnTop(
      this.settingsWindowOpen ? false : this.settings.window.alwaysOnTop,
      'floating'
    )
  }

  show(): void {
    if (this.win.isDestroyed() || this.win.isVisible()) return
    this.ignoring = true
    this.win.setIgnoreMouseEvents(true, { forward: true })
    this.win.showInactive()
    this.startHitTest()
    this.host.onVisibilityChanged?.()
  }

  hide(): void {
    if (this.win.isDestroyed()) return
    this.win.hide()
    this.setHovered(false)
    this.stopHitTest()
    this.host.onVisibilityChanged?.()
  }

  isVisible(): boolean {
    return !this.win.isDestroyed() && this.win.isVisible()
  }

  destroy(): void {
    this.stopHitTest()
    if (!this.win.isDestroyed()) this.win.destroy()
  }

  private startHitTest(): void {
    if (this.hitTimer) return
    this.hitTimer = setInterval(() => this.updateHitTest(), HIT_TEST_MS)
  }

  private stopHitTest(): void {
    if (!this.hitTimer) return
    clearInterval(this.hitTimer)
    this.hitTimer = null
  }

  private updateHitTest(): void {
    if (this.win.isDestroyed() || !this.win.isVisible()) return

    const cursor = screen.getCursorScreenPoint()
    const rect = this.getDogScreenRect()
    const over =
      cursor.x >= rect.x &&
      cursor.x < rect.x + rect.width &&
      cursor.y >= rect.y &&
      cursor.y < rect.y + rect.height

    this.setHovered(over)

    const dragging = this.host.isDragging()
    const shouldIgnore = !over && !dragging
    if (shouldIgnore !== this.ignoring) {
      this.ignoring = shouldIgnore
      this.win.setIgnoreMouseEvents(shouldIgnore, { forward: true })
    }
  }

  private setHovered(hovered: boolean): void {
    if (this.hovered === hovered) return
    this.hovered = hovered
    this.send('pet:hover', hovered)
  }

  private sendSettings(): void {
    this.send('settings:changed', this.settings)
  }

  private sendState(): void {
    const payload: PetStatePayload = {
      state: this.state,
      direction: this.direction,
      paused: this.settings.paused
    }
    this.send('pet:state', payload)
  }

  private send(channel: string, payload: unknown): void {
    if (!this.ready || this.win.isDestroyed() || this.win.webContents.isDestroyed()) return
    this.win.webContents.send(channel, payload)
  }
}
