<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SPRITE_SIZE } from '@shared/constants'
import type { Direction, PetSettings, PetState } from '@shared/types'
import { renderDog } from '../pixel/draw'

const props = withDefaults(
  defineProps<{
    settings: PetSettings
    state?: PetState
    direction?: Direction
    displaySize?: number
  }>(),
  {
    state: 'idle',
    direction: 'right',
    displaySize: 0
  }
)

const canvas = ref<HTMLCanvasElement | null>(null)
const blink = ref(false)
const timeOffset = ref(0)
let frame = 0
let blinkTimer: number | undefined
let blinkOffTimer: number | undefined
let disposed = false

const size = computed(() =>
  props.displaySize > 0 ? props.displaySize : SPRITE_SIZE * props.settings.size
)

function draw(now: number): void {
  if (disposed) return
  const ctx = canvas.value?.getContext('2d')
  if (ctx) {
    renderDog(ctx, {
      state: props.state,
      direction: props.direction,
      time: now / 1000 + timeOffset.value,
      palette: props.settings.palette,
      accessories: props.settings.accessories,
      blink: blink.value
    })
  }
  frame = requestAnimationFrame(draw)
}

function scheduleBlink(): void {
  if (disposed) return
  blinkTimer = window.setTimeout(() => {
    blink.value = true
    blinkOffTimer = window.setTimeout(() => {
      blink.value = false
      scheduleBlink()
    }, 120)
  }, 2200 + Math.random() * 3200)
}

onMounted(() => {
  timeOffset.value = Math.random() * 5
  frame = requestAnimationFrame(draw)
  scheduleBlink()
})

onBeforeUnmount(() => {
  disposed = true
  cancelAnimationFrame(frame)
  if (blinkTimer) clearTimeout(blinkTimer)
  if (blinkOffTimer) clearTimeout(blinkOffTimer)
})

watch(
  () => props.state,
  () => {
    blink.value = false
  }
)
</script>

<template>
  <canvas
    ref="canvas"
    class="pet-sprite"
    width="32"
    height="32"
    :style="{ width: `${size}px`, height: `${size}px` }"
  />
</template>

<style scoped>
.pet-sprite {
  display: block;
  image-rendering: pixelated;
  pointer-events: none;
}
</style>
