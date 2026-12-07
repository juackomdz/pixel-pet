import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createDefaultSettings, SETTINGS_VERSION } from '@shared/defaults'
import { normalizeSettings, updateSettings } from '@shared/settings'
import type { PersistedPosition, PetSettings } from '@shared/types'

interface PersistedData {
  version: number
  settings: PetSettings
  position?: PersistedPosition
}

export class SettingsStore {
  private readonly file: string
  private data: PersistedData
  private saveTimer: NodeJS.Timeout | null = null

  constructor() {
    this.file = join(app.getPath('userData'), 'pixelpet.json')
    this.data = this.load()
  }

  private load(): PersistedData {
    const fallback: PersistedData = {
      version: SETTINGS_VERSION,
      settings: createDefaultSettings()
    }

    try {
      if (!existsSync(this.file)) return fallback
      const parsed = JSON.parse(readFileSync(this.file, 'utf8')) as Partial<PersistedData>
      return {
        version: SETTINGS_VERSION,
        settings: normalizeSettings(parsed.settings),
        position:
          parsed.position &&
          Number.isFinite(parsed.position.x) &&
          Number.isFinite(parsed.position.y)
            ? { x: Math.round(parsed.position.x), y: Math.round(parsed.position.y) }
            : undefined
      }
    } catch (error) {
      console.error('[store] No se pudo leer la configuración:', error)
      return fallback
    }
  }

  get settings(): PetSettings {
    return this.data.settings
  }

  get position(): PersistedPosition | undefined {
    return this.data.position
  }

  update(patch: unknown): PetSettings {
    this.data.settings = updateSettings(this.data.settings, patch)
    this.saveNow()
    return this.data.settings
  }

  reset(): PetSettings {
    this.data.settings = createDefaultSettings()
    this.saveNow()
    return this.data.settings
  }

  setPosition(position: PersistedPosition): void {
    const next = { x: Math.round(position.x), y: Math.round(position.y) }
    if (this.data.position?.x === next.x && this.data.position?.y === next.y) return
    this.data.position = next
    this.scheduleSave()
  }

  private scheduleSave(): void {
    if (this.saveTimer) return
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null
      this.saveNow()
    }, 1000)
  }

  flush(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer)
      this.saveTimer = null
    }
    this.saveNow()
  }

  private saveNow(): void {
    try {
      const folder = dirname(this.file)
      if (!existsSync(folder)) mkdirSync(folder, { recursive: true })

      const temp = `${this.file}.tmp`
      const payload: PersistedData = {
        version: SETTINGS_VERSION,
        settings: this.data.settings,
        position: this.data.position
      }
      writeFileSync(temp, JSON.stringify(payload, null, 2), 'utf8')
      renameSync(temp, this.file)
    } catch (error) {
      console.error('[store] No se pudo guardar la configuración:', error)
    }
  }
}
