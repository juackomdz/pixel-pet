import { screen } from 'electron'
import type { Display, Point, Rectangle } from 'electron'
import { clamp } from '@shared/settings'
import type { Direction, PetSettings, PetState } from '@shared/types'

export interface PetBrainHost {
  getBounds(): Rectangle
  setPosition(x: number, y: number): void
  setState(state: PetState, direction: Direction): void
  getSettings(): PetSettings
}

const TICK_MS = 16
const GRAVITY = 1500

export class PetBrain {
  private state: PetState = 'idle'
  private direction: Direction = 'right'
  private timer = 4
  private followTimer = 4
  private lastInteraction = Date.now()
  private lastTick = Date.now()
  private dragging = false
  private dragOffsetX = 0
  private dragOffsetY = 0
  private fallVelocity = 0
  private bounces = 0
  private targetX = 0
  private hidden = false
  private interval: NodeJS.Timeout | null = null

  constructor(private readonly host: PetBrainHost) {}

  start(): void {
    if (this.interval) return
    this.lastTick = Date.now()
    this.interval = setInterval(() => this.tick(), TICK_MS)
  }

  stop(): void {
    if (!this.interval) return
    clearInterval(this.interval)
    this.interval = null
  }

  setHidden(hidden: boolean): void {
    this.hidden = hidden

    if (hidden) {
      this.dragging = false
      this.fallVelocity = 0
      this.bounces = 0
      if (this.state === 'drag' || this.state === 'fall') {
        this.goIdle(2)
      }
      this.stop()
    } else {
      this.start()
    }
  }

  getState(): PetState {
    return this.state
  }

  getDirection(): Direction {
    return this.direction
  }

  isDragging(): boolean {
    return this.dragging
  }

  interact(): void {
    this.lastInteraction = Date.now()
    if (this.dragging || this.state === 'fall') return

    this.changeState('happy')
    this.timer = 1.1
  }

  beginDrag(cursor: Point): void {
    const bounds = this.host.getBounds()
    this.dragOffsetX = cursor.x - bounds.x
    this.dragOffsetY = cursor.y - bounds.y
    this.dragging = true
    this.lastInteraction = Date.now()
    this.fallVelocity = 0
    this.bounces = 0
    this.changeState('drag')
  }

  endDrag(): void {
    if (!this.dragging) return
    this.dragging = false
    this.lastInteraction = Date.now()

    const bounds = this.host.getBounds()
    const display = this.displayFor(bounds)
    const floor = this.floorFor(display, bounds)
    const minX = display.workArea.x
    const maxX = display.workArea.x + display.workArea.width - bounds.width
    const safeX = clamp(bounds.x, minX, Math.max(minX, maxX))

    if (safeX !== bounds.x) {
      bounds.x = safeX
      this.host.setPosition(safeX, bounds.y)
    }

    if (bounds.y < floor - 2) {
      this.fallVelocity = 0
      this.bounces = 0
      this.changeState('fall')
    } else {
      this.host.setPosition(bounds.x, floor)
      this.goIdle(1.4)
    }
  }

  wake(): void {
    this.lastInteraction = Date.now()
    if (this.state === 'sleep') {
      this.goIdle(2)
    }
  }

  onSettingsChanged(): void {
    const settings = this.host.getSettings()
    this.lastInteraction = Date.now()

    if (settings.paused && this.state === 'walk') {
      this.goIdle(3)
    }
    if (!settings.behavior.sleepEnabled && this.state === 'sleep') {
      this.goIdle(2)
    }
    if (!settings.paused) {
      this.timer = Math.min(this.timer, 3)
    }
  }

  private tick(): void {
    if (this.hidden) return

    const now = Date.now()
    const dt = clamp((now - this.lastTick) / 1000, 0, 0.05)
    this.lastTick = now

    const settings = this.host.getSettings()
    const bounds = this.host.getBounds()
    const display = this.displayFor(bounds)
    const floor = this.floorFor(display, bounds)

    if (this.dragging) {
      const cursor = screen.getCursorScreenPoint()
      this.host.setPosition(cursor.x - this.dragOffsetX, cursor.y - this.dragOffsetY)
      return
    }

    if (settings.paused) {
      // Mientras está en pausa, el tiempo de inactividad no avanza.
      this.lastInteraction = now
      if (this.state === 'walk') this.goIdle(3)
      if (this.state === 'fall') {
        this.stepFall(bounds, floor, dt)
      } else if (this.state === 'happy') {
        this.timer -= dt
        if (this.timer <= 0) this.goIdle(2)
      } else if (this.state === 'sleep') {
        this.host.setPosition(bounds.x, floor)
      }
      return
    }

    switch (this.state) {
      case 'fall':
        this.stepFall(bounds, floor, dt)
        break

      case 'walk':
        this.stepWalk(settings, bounds, display, floor, dt)
        break

      case 'happy':
        this.timer -= dt
        if (this.timer <= 0) this.goIdle(2)
        break

      case 'sleep':
        if (Math.abs(bounds.y - floor) > 1) {
          this.host.setPosition(bounds.x, floor)
        }
        break

      case 'idle':
      case 'sit':
      default:
        this.stepIdle(settings, bounds, display, floor, dt)
        break
    }
  }

  private stepFall(bounds: Rectangle, floor: number, dt: number): void {
    this.fallVelocity += GRAVITY * dt
    let nextY = bounds.y + this.fallVelocity * dt

    if (nextY >= floor) {
      nextY = floor
      if (this.fallVelocity > 320 && this.bounces < 2) {
        this.fallVelocity = -this.fallVelocity * 0.3
        this.bounces += 1
      } else {
        this.fallVelocity = 0
        this.bounces = 0
        this.host.setPosition(bounds.x, floor)
        this.goIdle(1.4)
        return
      }
    }

    this.host.setPosition(bounds.x, nextY)
  }

  private stepWalk(
    settings: PetSettings,
    bounds: Rectangle,
    display: Display,
    floor: number,
    dt: number
  ): void {
    const workArea = display.workArea
    const minX = workArea.x
    const maxX = Math.max(minX, workArea.x + workArea.width - bounds.width)
    const targetX = clamp(this.targetX, minX, maxX)
    const distance = targetX - bounds.x
    const direction = distance >= 0 ? 1 : -1

    if (Math.abs(distance) <= 2) {
      this.host.setPosition(targetX, floor)
      this.goIdle(1.6)
      return
    }

    let nextX = bounds.x + direction * settings.behavior.speed * dt
    if ((direction > 0 && nextX >= targetX) || (direction < 0 && nextX <= targetX)) {
      nextX = targetX
    }
    nextX = clamp(nextX, minX, maxX)

    if (Math.abs(nextX - targetX) < 1) {
      this.host.setPosition(nextX, floor)
      this.goIdle(1.6)
      return
    }

    this.setDirection(direction > 0 ? 'right' : 'left')
    this.host.setPosition(nextX, floor)
  }

  private stepIdle(
    settings: PetSettings,
    bounds: Rectangle,
    display: Display,
    floor: number,
    dt: number
  ): void {
    if (Math.abs(bounds.y - floor) > 1) {
      this.host.setPosition(bounds.x, floor)
    }

    if (
      settings.behavior.sleepEnabled &&
      Date.now() - this.lastInteraction >= settings.behavior.sleepAfterMinutes * 60_000
    ) {
      this.changeState('sleep')
      return
    }

    if (settings.behavior.followCursor) {
      this.followTimer -= dt
      if (this.followTimer <= 0) {
        this.followTimer = 4
        this.maybeFollow(display, bounds)
        if (this.state === 'walk') return
      }
    }

    this.timer -= dt
    if (this.timer > 0) return

    this.chooseAction(settings, display, bounds)
  }

  private chooseAction(settings: PetSettings, display: Display, bounds: Rectangle): void {
    const workArea = display.workArea
    const minX = workArea.x + 8
    const maxX = workArea.x + workArea.width - bounds.width - 8
    if (maxX <= minX) {
      this.goIdle(4)
      return
    }

    const walkChance = 0.15 + (settings.behavior.activity / 100) * 0.55
    const roll = Math.random()

    if (roll < walkChance) {
      let target = minX + Math.random() * (maxX - minX)
      if (Math.abs(target - bounds.x) < 56) {
        target = bounds.x < (minX + maxX) / 2 ? maxX : minX
      }
      this.targetX = Math.round(target)
      this.setDirection(this.targetX >= bounds.x ? 'right' : 'left')
      this.changeState('walk')
      return
    }

    if (roll < walkChance + 0.22) {
      this.timer = 4 + Math.random() * 6
      this.changeState('sit')
      return
    }

    this.goIdle(3 + Math.random() * 5)
  }

  private maybeFollow(display: Display, bounds: Rectangle): void {
    const cursor = screen.getCursorScreenPoint()
    const cursorDisplay = screen.getDisplayNearestPoint(cursor)
    if (cursorDisplay.id !== display.id) return

    const workArea = display.workArea
    const minX = workArea.x + 8
    const maxX = workArea.x + workArea.width - bounds.width - 8
    if (maxX <= minX) return

    const desiredX = clamp(cursor.x - bounds.width / 2, minX, maxX)
    if (Math.abs(desiredX - bounds.x) < 70) return

    this.targetX = Math.round(desiredX)
    this.setDirection(this.targetX >= bounds.x ? 'right' : 'left')
    this.changeState('walk')
  }

  private goIdle(seconds: number): void {
    this.timer = seconds
    this.changeState('idle')
  }

  private changeState(state: PetState, direction: Direction = this.direction): void {
    const changed = this.state !== state || this.direction !== direction
    this.state = state
    this.direction = direction
    if (changed) this.host.setState(state, direction)
  }

  private setDirection(direction: Direction): void {
    if (this.direction === direction) return
    this.direction = direction
    this.host.setState(this.state, direction)
  }

  private displayFor(bounds: Rectangle): Display {
    return screen.getDisplayNearestPoint({
      x: bounds.x + Math.round(bounds.width / 2),
      y: bounds.y + Math.round(bounds.height / 2)
    })
  }

  private floorFor(display: Display, bounds: Rectangle): number {
    return display.workArea.y + display.workArea.height - bounds.height
  }
}
