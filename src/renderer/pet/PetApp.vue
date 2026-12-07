<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { PET_PADDING_TOP, PET_PADDING_X, SPRITE_SIZE } from '@shared/constants'
import type { Direction, PetSettings, PetState } from '@shared/types'
import PetSprite from '../shared/components/PetSprite.vue'

interface Heart {
  id: number
  x: number
  y: number
}

const settings = ref<PetSettings | null>(null)
const petState = ref<PetState>('idle')
const direction = ref<Direction>('right')
const paused = ref(false)
const hovered = ref(false)
const dragging = ref(false)
const hearts = ref<Heart[]>([])

let heartId = 0
let startX = 0
let startY = 0
let moved = false
let offSettings: (() => void) | undefined
let offState: (() => void) | undefined
let offHover: (() => void) | undefined
const heartTimers = new Set<number>()

const displaySize = computed(() => SPRITE_SIZE * (settings.value?.size ?? 4))

const stageStyle = computed(() => ({
  left: `${PET_PADDING_X}px`,
  top: `${PET_PADDING_TOP}px`,
  width: `${displaySize.value}px`,
  height: `${displaySize.value}px`
}))

const bubbleVisible = computed(
  () => Boolean(settings.value) && (hovered.value || settings.value?.window.showNameBubble === true)
)

const bubbleText = computed(() => {
  if (paused.value) return 'En pausa'
  return settings.value?.name ?? 'Firulais'
})

function spawnHearts(): void {
  for (let index = 0; index < 3; index += 1) {
    const id = (heartId += 1)
    hearts.value.push({
      id,
      x: displaySize.value / 2 - 10 + Math.random() * 20,
      y: 12 + Math.random() * 10
    })
    const timer = window.setTimeout(() => {
      hearts.value = hearts.value.filter((heart) => heart.id !== id)
      heartTimers.delete(timer)
    }, 950)
    heartTimers.add(timer)
  }
}

function onPointerDown(event: PointerEvent): void {
  if (event.button !== 0) return
  event.preventDefault()
  hovered.value = true
  dragging.value = true
  moved = false
  startX = event.screenX
  startY = event.screenY
  try {
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  } catch {
    // Si el navegador no permite capturar el puntero, el arrastre sigue funcionando
    // mientras el cursor permanezca sobre la ventana.
  }
  window.pixelpet.dragStart()
}

function releasePointer(event: PointerEvent): void {
  const target = event.currentTarget
  if (!(target instanceof HTMLElement)) return
  try {
    if (target.hasPointerCapture(event.pointerId)) {
      target.releasePointerCapture(event.pointerId)
    }
  } catch {
    // El puntero ya no está capturado.
  }
}

function finishPointer(event: PointerEvent, allowClick: boolean): void {
  if (!dragging.value) return
  releasePointer(event)
  dragging.value = false

  if (allowClick && !moved) {
    window.pixelpet.dragEnd()
    window.pixelpet.clickPet()
    spawnHearts()
  } else {
    window.pixelpet.dragEnd()
  }
}

function onPointerMove(event: PointerEvent): void {
  if (!dragging.value) return

  // Si se soltó el botón fuera de la ventana, el primer movimiento lo detecta.
  if (event.buttons === 0) {
    finishPointer(event, false)
    return
  }

  if (Math.abs(event.screenX - startX) > 4 || Math.abs(event.screenY - startY) > 4) {
    moved = true
  }
}

function onPointerUp(event: PointerEvent): void {
  finishPointer(event, true)
}

function onPointerCancel(event: PointerEvent): void {
  finishPointer(event, false)
}

function onDoubleClick(): void {
  window.pixelpet.openSettings()
}

function onContextMenu(): void {
  window.pixelpet.showContextMenu()
}

onMounted(async () => {
  offSettings = window.pixelpet.onSettingsChanged((next) => {
    settings.value = next
    paused.value = next.paused
  })

  offState = window.pixelpet.onPetState((next) => {
    petState.value = next.state
    direction.value = next.direction
    paused.value = next.paused
  })

  offHover = window.pixelpet.onHover((next) => {
    hovered.value = next
  })

  settings.value = await window.pixelpet.getSettings()
  const state = await window.pixelpet.getPetState()
  petState.value = state.state
  direction.value = state.direction
  paused.value = state.paused
})

onBeforeUnmount(() => {
  offSettings?.()
  offState?.()
  offHover?.()
  for (const timer of heartTimers) clearTimeout(timer)
  heartTimers.clear()
})
</script>

<template>
  <div
    class="pet-root"
    :class="{ dragging }"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
    @dblclick="onDoubleClick"
    @contextmenu.prevent="onContextMenu"
  >
    <div
      v-if="bubbleVisible"
      class="name-bubble"
      :style="{ borderColor: settings?.palette.outline, color: settings?.palette.outline }"
    >
      {{ bubbleText }}
    </div>

    <div class="pet-stage" :style="stageStyle">
      <PetSprite
        v-if="settings"
        :settings="settings"
        :state="petState"
        :direction="direction"
        :display-size="displaySize"
      />

      <div v-if="petState === 'sleep'" class="zzz" aria-hidden="true">
        <span>Z</span><span>Z</span><span>Z</span>
      </div>

      <div
        v-for="heart in hearts"
        :key="heart.id"
        class="heart"
        :style="{ left: `${heart.x}px`, top: `${heart.y}px`, color: settings?.palette.heart }"
      >
        ♥
      </div>
    </div>

    <div v-if="paused" class="pause-badge">II</div>
  </div>
</template>
