import { describe, expect, it } from 'vitest'
import { createDefaultSettings } from './defaults'
import { normalizeSettings, updateSettings } from './settings'

describe('ajustes de PixelPet', () => {
  it('normaliza valores fuera de rango', () => {
    const settings = normalizeSettings({
      name: '  Firulais  ',
      size: 99,
      behavior: { speed: 500, activity: -10 },
      palettePreset: 'golden'
    })

    expect(settings.name).toBe('Firulais')
    expect(settings.size).toBe(6)
    expect(settings.behavior.speed).toBe(120)
    expect(settings.behavior.activity).toBe(0)
  })

  it('aplica un preset de pelaje', () => {
    const settings = updateSettings(createDefaultSettings(), {
      palettePreset: 'husky',
      palette: { fur: '#000000' }
    })

    expect(settings.palettePreset).toBe('husky')
    expect(settings.palette.fur).toBe('#9ca3af')
  })

  it('mantiene los colores personalizados', () => {
    const settings = updateSettings(createDefaultSettings(), {
      palettePreset: 'custom',
      palette: { fur: '#123456' }
    })

    expect(settings.palettePreset).toBe('custom')
    expect(settings.palette.fur).toBe('#123456')
  })

  it('evita nombres vacíos', () => {
    const settings = normalizeSettings({ name: '   ' })
    expect(settings.name).toBe('Firulais')
  })

  it('conserva la actividad en cero', () => {
    const settings = normalizeSettings({ behavior: { activity: 0 } })
    expect(settings.behavior.activity).toBe(0)
  })

  it('ajusta el tiempo de sueño a una opción válida', () => {
    const settings = normalizeSettings({ behavior: { sleepAfterMinutes: 7 } })
    expect([5, 10]).toContain(settings.behavior.sleepAfterMinutes)
  })

  it('interpreta booleanos de texto y usa el valor por defecto si no son válidos', () => {
    const settings = normalizeSettings({
      accessories: { collar: 'false' },
      window: { alwaysOnTop: 'no' },
      paused: 'false'
    })

    expect(settings.accessories.collar).toBe(false)
    expect(settings.window.alwaysOnTop).toBe(true)
    expect(settings.paused).toBe(false)
  })
})
