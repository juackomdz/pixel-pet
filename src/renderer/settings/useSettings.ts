import { ref, watch } from 'vue'
import type { PetSettings } from '@shared/types'

export type SaveStatus = 'idle' | 'saving' | 'saved'

export function useSettings() {
  const settings = ref<PetSettings | null>(null)
  const status = ref<SaveStatus>('idle')
  let saveTimer: number | undefined
  let statusTimer: number | undefined
  let suppress = false

  watch(
    settings,
    () => {
      if (suppress || !settings.value) return
      scheduleSave()
    },
    { deep: true }
  )

  function markSaved(): void {
    status.value = 'saved'
    if (statusTimer) clearTimeout(statusTimer)
    statusTimer = window.setTimeout(() => {
      status.value = 'idle'
    }, 1600)
  }

  async function load(): Promise<void> {
    suppress = true
    try {
      settings.value = await window.pixelpet.getSettings()
    } finally {
      window.setTimeout(() => {
        suppress = false
      }, 0)
    }
  }

  function scheduleSave(): void {
    status.value = 'saving'
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = undefined
    }
    saveTimer = window.setTimeout(async () => {
      saveTimer = undefined
      if (!settings.value) return
      const snapshot = JSON.parse(JSON.stringify(settings.value)) as PetSettings
      const serialized = JSON.stringify(snapshot)

      try {
        const saved = await window.pixelpet.updateSettings(snapshot)

        // Si hubo cambios mientras se guardaba, no los sobrescribas.
        if (!settings.value || JSON.stringify(settings.value) !== serialized) return

        // Si el proceso principal normalizó algo (por ejemplo, un nombre vacío),
        // conserva el borrador local para no interrumpir la edición.
        if (JSON.stringify(saved) !== serialized) {
          markSaved()
          return
        }

        suppress = true
        settings.value = saved
        window.setTimeout(() => {
          suppress = false
        }, 0)
        markSaved()
      } catch (error) {
        console.error('[settings] No se pudo guardar:', error)
        status.value = 'idle'
      }
    }, 300)
  }

  function applyRemote(next: PetSettings): void {
    // Si hay cambios locales pendientes, la versión remota puede ser más antigua.
    if (saveTimer || status.value === 'saving') return

    if (settings.value && JSON.stringify(settings.value) === JSON.stringify(next)) return

    suppress = true
    settings.value = next
    window.setTimeout(() => {
      suppress = false
    }, 0)
    markSaved()
  }

  async function flush(): Promise<void> {
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = undefined
    }
    if (!settings.value) return

    try {
      const snapshot = JSON.parse(JSON.stringify(settings.value)) as PetSettings
      const saved = await window.pixelpet.updateSettings(snapshot)
      suppress = true
      settings.value = saved
      window.setTimeout(() => {
        suppress = false
      }, 0)
      markSaved()
    } catch (error) {
      console.error('[settings] No se pudo guardar antes de salir:', error)
    }
  }

  async function reset(): Promise<void> {
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = undefined
    }
    if (statusTimer) {
      clearTimeout(statusTimer)
      statusTimer = undefined
    }

    const saved = await window.pixelpet.resetSettings()
    suppress = true
    settings.value = saved
    window.setTimeout(() => {
      suppress = false
    }, 0)
    markSaved()
  }

  return { settings, status, load, applyRemote, reset, flush }
}
