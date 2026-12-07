<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SLEEP_MINUTES_OPTIONS } from '@shared/constants'
import { FUR_PRESETS, PALETTE_KEYS, PALETTE_LABELS, PRESET_IDS } from '@shared/palettes'
import type { PresetId } from '@shared/palettes'
import type { AppInfo, GlassesId, HatId, PetPalette } from '@shared/types'
import ColorField from './components/ColorField.vue'
import PetPreview from './components/PetPreview.vue'
import SettingRow from './components/SettingRow.vue'
import ToggleSwitch from './components/ToggleSwitch.vue'
import { useSettings } from './useSettings'

type TabId = 'general' | 'appearance' | 'behavior' | 'system'

const { settings, status, load, applyRemote, reset, flush } = useSettings()
const appInfo = ref<AppInfo | null>(null)
const actualAutostart = ref(false)
const activeTab = ref<TabId>('general')
const showReset = ref(false)
const nameDraft = ref('')
let offSettings: (() => void) | undefined

watch(
  () => settings.value?.name,
  (name) => {
    if (name !== undefined) nameDraft.value = name
  },
  { immediate: true }
)

const tabs: { id: TabId; label: string; icon: string }[] = [
  { id: 'general', label: 'General', icon: '🐾' },
  { id: 'appearance', label: 'Apariencia', icon: '🎨' },
  { id: 'behavior', label: 'Comportamiento', icon: '🦴' },
  { id: 'system', label: 'Sistema', icon: '⚙️' }
]

const currentTab = computed(() => tabs.find((tab) => tab.id === activeTab.value) ?? tabs[0])
const autostartSupported = computed(() => appInfo.value?.autostartSupported ?? false)
const appVersion = computed(() => appInfo.value?.version ?? '1.0.0')

onMounted(async () => {
  offSettings = window.pixelpet.onSettingsChanged((next) => {
    applyRemote(next)
    actualAutostart.value = next.window.startWithWindows
  })

  await load()
  appInfo.value = await window.pixelpet.getAppInfo()
  actualAutostart.value = await window.pixelpet.getAutostart()
})

onBeforeUnmount(() => {
  offSettings?.()
})

function selectPreset(id: PresetId): void {
  if (!settings.value) return
  settings.value.palettePreset = id
  settings.value.palette = { ...FUR_PRESETS[id].palette }
}

function commitName(): void {
  if (!settings.value) return
  const trimmed = nameDraft.value.trim().slice(0, 24)
  const name = trimmed || 'Firulais'
  nameDraft.value = name
  if (settings.value.name !== name) settings.value.name = name
}

function setPaletteColor(key: keyof PetPalette, value: string): void {
  if (!settings.value) return
  settings.value.palettePreset = 'custom'
  settings.value.palette[key] = value
}

function setHat(value: string): void {
  if (settings.value) settings.value.accessories.hat = value as HatId
}

function setGlasses(value: string): void {
  if (settings.value) settings.value.accessories.glasses = value as GlassesId
}

async function confirmReset(): Promise<void> {
  await reset()
  actualAutostart.value = await window.pixelpet.getAutostart()
  showReset.value = false
}

function showPet(): void {
  window.pixelpet.showPet()
}

function hidePet(): void {
  window.pixelpet.hidePet()
}

async function quitApp(): Promise<void> {
  await flush()
  window.pixelpet.quit()
}
</script>

<template>
  <div v-if="!settings" class="loading-screen">
    <div class="loading-dog">🐕</div>
    <p>Cargando a Firulais…</p>
  </div>

  <div v-else class="app-shell">
    <aside class="sidebar">
      <div class="brand">
        <span class="brand-mark">🐕</span>
        <div>
          <strong>PixelPet</strong>
          <span>Ajustes de la mascota</span>
        </div>
      </div>

      <nav class="nav">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          class="nav-item"
          :class="{ active: activeTab === tab.id }"
          @click="activeTab = tab.id"
        >
          <span class="nav-icon">{{ tab.icon }}</span>
          {{ tab.label }}
        </button>
      </nav>

      <div class="sidebar-footer">
        <span>v{{ appVersion }}</span>
        <span>{{ settings.name }}</span>
      </div>
    </aside>

    <main class="content">
      <header class="content-header">
        <div>
          <h1>{{ currentTab.label }}</h1>
          <p class="subtitle">
            {{
              activeTab === 'general'
                ? 'Datos básicos y tamaño de tu mascota.'
                : activeTab === 'appearance'
                  ? 'Colores, pelajes y accesorios.'
                  : activeTab === 'behavior'
                    ? 'Cómo se mueve y cuándo descansa.'
                    : 'Integración con Windows y opciones de la app.'
            }}
          </p>
        </div>
        <div class="save-status" :class="status">
          <span v-if="status === 'saving'">Guardando…</span>
          <span v-else-if="status === 'saved'">Guardado ✓</span>
          <span v-else>Guardado automático</span>
        </div>
      </header>

      <div class="content-body">
        <section class="panel form-panel">
          <template v-if="activeTab === 'general'">
            <h2 class="section-title">Datos de la mascota</h2>

            <SettingRow label="Nombre" hint="Aparece en la burbuja y en la bandeja del sistema.">
              <input
                v-model="nameDraft"
                class="text-input"
                type="text"
                maxlength="24"
                placeholder="Firulais"
                @blur="commitName"
                @keydown.enter.prevent="commitName"
              />
            </SettingRow>

            <SettingRow
              label="Tamaño"
              :hint="`Escala ×${settings.size}. La ventana se ajusta automáticamente.`"
            >
              <div class="range-wrap">
                <input
                  v-model.number="settings.size"
                  type="range"
                  min="2"
                  max="6"
                  step="1"
                  class="range"
                />
                <span class="range-value">×{{ settings.size }}</span>
              </div>
            </SettingRow>

            <SettingRow
              label="Burbuja con el nombre"
              hint="Muestra el nombre siempre, no solo al pasar el cursor."
            >
              <ToggleSwitch v-model="settings.window.showNameBubble" />
            </SettingRow>

            <div class="callout">
              <strong>Consejo:</strong> arrastra a {{ settings.name }} por el escritorio. Al soltarlo
              caerá con gravedad. Haz clic para acariciarlo y doble clic para abrir estos ajustes.
            </div>
          </template>

          <template v-else-if="activeTab === 'appearance'">
            <h2 class="section-title">Pelaje</h2>
            <div class="preset-grid">
              <button
                v-for="presetId in PRESET_IDS"
                :key="presetId"
                type="button"
                class="preset-card"
                :class="{ active: settings.palettePreset === presetId }"
                @click="selectPreset(presetId)"
              >
                <span class="preset-swatches">
                  <span :style="{ background: FUR_PRESETS[presetId].palette.fur }" />
                  <span :style="{ background: FUR_PRESETS[presetId].palette.furDark }" />
                  <span :style="{ background: FUR_PRESETS[presetId].palette.patch }" />
                </span>
                <span class="preset-name">{{ FUR_PRESETS[presetId].label }}</span>
                <span class="preset-description">{{ FUR_PRESETS[presetId].description }}</span>
              </button>
            </div>

            <h2 class="section-title spaced">Colores personalizados</h2>
            <p class="section-note">
              Al cambiar un color, el pelaje pasa a modo <strong>Personalizado</strong>.
            </p>
            <div class="color-grid">
              <div v-for="key in PALETTE_KEYS" :key="key" class="color-item">
                <span class="color-label">{{ PALETTE_LABELS[key] }}</span>
                <ColorField
                  :model-value="settings.palette[key]"
                  @update:model-value="setPaletteColor(key, $event)"
                />
              </div>
            </div>

            <h2 class="section-title spaced">Accesorios</h2>

            <SettingRow label="Collar" hint="Una banda con una pequeña placa dorada.">
              <div class="inline-controls">
                <ColorField v-model="settings.accessories.collarColor" />
                <ToggleSwitch v-model="settings.accessories.collar" />
              </div>
            </SettingRow>

            <SettingRow label="Pañuelo" hint="Triángulo de tela bajo el cuello.">
              <div class="inline-controls">
                <ColorField v-model="settings.accessories.bandanaColor" />
                <ToggleSwitch v-model="settings.accessories.bandana" />
              </div>
            </SettingRow>

            <SettingRow label="Moño" hint="Un lazo al costado del cuello.">
              <div class="inline-controls">
                <ColorField v-model="settings.accessories.bowColor" />
                <ToggleSwitch v-model="settings.accessories.bow" />
              </div>
            </SettingRow>

            <SettingRow label="Sombrero" hint="Gorra, copa o corona.">
              <div class="inline-controls">
                <select
                  class="select"
                  :value="settings.accessories.hat"
                  @change="setHat(($event.target as HTMLSelectElement).value)"
                >
                  <option value="none">Sin sombrero</option>
                  <option value="cap">Gorra</option>
                  <option value="tophat">Copa</option>
                  <option value="crown">Corona</option>
                </select>
                <ColorField
                  v-if="settings.accessories.hat !== 'none'"
                  v-model="settings.accessories.hatColor"
                />
              </div>
            </SettingRow>

            <SettingRow label="Lentes" hint="Gafas redondas o de sol.">
              <select
                class="select"
                :value="settings.accessories.glasses"
                @change="setGlasses(($event.target as HTMLSelectElement).value)"
              >
                <option value="none">Sin lentes</option>
                <option value="round">Redondos</option>
                <option value="sun">De sol</option>
              </select>
            </SettingRow>
          </template>

          <template v-else-if="activeTab === 'behavior'">
            <h2 class="section-title">Movimiento</h2>

            <SettingRow
              label="Velocidad al caminar"
              :hint="`${settings.behavior.speed} px por segundo.`"
            >
              <div class="range-wrap">
                <input
                  v-model.number="settings.behavior.speed"
                  type="range"
                  min="20"
                  max="120"
                  step="2"
                  class="range"
                />
                <span class="range-value">{{ settings.behavior.speed }}</span>
              </div>
            </SettingRow>

            <SettingRow
              label="Nivel de actividad"
              :hint="`${settings.behavior.activity}%. Más actividad significa más paseos y menos siestas.`"
            >
              <div class="range-wrap">
                <input
                  v-model.number="settings.behavior.activity"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  class="range"
                />
                <span class="range-value">{{ settings.behavior.activity }}</span>
              </div>
            </SettingRow>

            <SettingRow
              label="Seguir el cursor"
              hint="De vez en cuando caminará hacia el puntero del mouse."
            >
              <ToggleSwitch v-model="settings.behavior.followCursor" />
            </SettingRow>

            <h2 class="section-title spaced">Descanso</h2>

            <SettingRow
              label="Dormir por inactividad"
              hint="Se acuesta y muestra Zzz si no interactúas con él."
            >
              <ToggleSwitch v-model="settings.behavior.sleepEnabled" />
            </SettingRow>

            <SettingRow
              label="Tiempo hasta dormirse"
              hint="Solo se aplica si el descanso automático está activo."
            >
              <select
                v-model.number="settings.behavior.sleepAfterMinutes"
                class="select"
                :disabled="!settings.behavior.sleepEnabled"
              >
                <option v-for="minutes in SLEEP_MINUTES_OPTIONS" :key="minutes" :value="minutes">
                  {{ minutes }} min
                </option>
              </select>
            </SettingRow>

            <SettingRow label="Pausar comportamientos" hint="Se queda quieto hasta que lo reanudes.">
              <ToggleSwitch v-model="settings.paused" />
            </SettingRow>

            <div class="callout">
              <strong>Nota:</strong> el descanso se reinicia cada vez que lo arrastras, haces clic o
              abres su menú.
            </div>
          </template>

          <template v-else>
            <h2 class="section-title">Windows</h2>

            <SettingRow
              label="Siempre visible"
              hint="Se mantiene por encima de las demás ventanas."
            >
              <ToggleSwitch v-model="settings.window.alwaysOnTop" />
            </SettingRow>

            <SettingRow
              label="Iniciar con Windows"
              :hint="
                autostartSupported
                  ? actualAutostart
                    ? 'Activo en el sistema.'
                    : 'Desactivado en el sistema.'
                  : 'Disponible en la versión empaquetada.'
              "
            >
              <ToggleSwitch
                v-model="settings.window.startWithWindows"
                :disabled="!autostartSupported"
              />
            </SettingRow>

            <SettingRow label="Mostrar u ocultar" hint="También puedes hacerlo desde la bandeja.">
              <div class="inline-controls">
                <button type="button" class="button small" @click="showPet">Mostrar</button>
                <button type="button" class="button small ghost" @click="hidePet">Ocultar</button>
              </div>
            </SettingRow>

            <h2 class="section-title spaced">Aplicación</h2>

            <div class="info-box">
              <div>
                <span class="info-label">Versión</span>
                <strong>{{ appVersion }}</strong>
              </div>
              <div>
                <span class="info-label">Tecnología</span>
                <strong>Electron + Vue 3</strong>
              </div>
              <div>
                <span class="info-label">Mascota</span>
                <strong>{{ settings.name }}</strong>
              </div>
            </div>

            <div class="danger-zone">
              <div>
                <strong>Restablecer todo</strong>
                <p>Vuelve a los valores de fábrica: nombre, colores y comportamientos.</p>
              </div>
              <button type="button" class="button ghost" @click="showReset = true">
                Restablecer
              </button>
            </div>

            <div class="danger-zone">
              <div>
                <strong>Salir de PixelPet</strong>
                <p>La mascota dejará de aparecer hasta que vuelvas a abrir la app.</p>
              </div>
              <button type="button" class="button danger" @click="quitApp">Salir</button>
            </div>
          </template>
        </section>

        <aside class="panel preview-panel">
          <div class="preview-heading">
            <div>
              <h2>Vista previa</h2>
              <p>Prueba las animaciones con tu configuración actual.</p>
            </div>
          </div>
          <PetPreview :settings="settings" />
          <p class="preview-note">
            Los cambios se aplican al instante en la mascota del escritorio.
          </p>
        </aside>
      </div>
    </main>

    <div v-if="showReset" class="modal-backdrop" @click.self="showReset = false">
      <div class="modal">
        <h3>¿Restablecer a {{ settings.name }}?</h3>
        <p>
          Se perderán el nombre, los colores y los accesorios personalizados. Esta acción no se
          puede deshacer.
        </p>
        <div class="modal-actions">
          <button type="button" class="button ghost" @click="showReset = false">Cancelar</button>
          <button type="button" class="button danger" @click="confirmReset">Restablecer</button>
        </div>
      </div>
    </div>
  </div>
</template>
