<script setup lang="ts">
import { ref } from 'vue'
import type { Direction, PetSettings, PetState } from '@shared/types'
import PetSprite from '../../shared/components/PetSprite.vue'

defineProps<{
  settings: PetSettings
}>()

const state = ref<PetState>('idle')
const direction = ref<Direction>('right')

const states: { id: PetState; label: string }[] = [
  { id: 'idle', label: 'Quieto' },
  { id: 'walk', label: 'Caminar' },
  { id: 'sit', label: 'Sentado' },
  { id: 'sleep', label: 'Dormir' },
  { id: 'happy', label: 'Feliz' },
  { id: 'drag', label: 'Colgado' }
]
</script>

<template>
  <div class="preview">
    <div class="preview-stage">
      <div class="preview-grid" />
      <div class="preview-bubble">{{ settings.name }}</div>
      <div class="preview-dog">
        <PetSprite
          :settings="settings"
          :state="state"
          :direction="direction"
          :display-size="128"
        />
        <div v-if="state === 'sleep'" class="preview-zzz">Zzz</div>
        <div v-if="state === 'happy'" class="preview-heart">♥</div>
      </div>
      <div class="preview-floor" />
    </div>

    <div class="preview-controls">
      <button
        v-for="item in states"
        :key="item.id"
        type="button"
        class="chip"
        :class="{ active: state === item.id }"
        @click="state = item.id"
      >
        {{ item.label }}
      </button>
      <button
        type="button"
        class="chip flip"
        title="Cambiar dirección"
        @click="direction = direction === 'right' ? 'left' : 'right'"
      >
        ↔
      </button>
    </div>
  </div>
</template>

<style scoped>
.preview {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.preview-stage {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  height: 230px;
  overflow: hidden;
  background: linear-gradient(180deg, #1a2030 0%, #131722 70%, #10131b 100%);
  border: 1px solid #2a303c;
  border-radius: 14px;
}

.preview-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px);
  background-size: 24px 24px;
  mask-image: linear-gradient(180deg, #000 30%, transparent 100%);
}

.preview-bubble {
  position: absolute;
  top: 14px;
  left: 50%;
  max-width: calc(100% - 24px);
  padding: 3px 9px;
  overflow: hidden;
  font-size: 11px;
  font-weight: 700;
  color: #3a2415;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: #fff7e0;
  border: 2px solid #3a2415;
  border-radius: 4px;
  transform: translateX(-50%);
  box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.25);
}

.preview-dog {
  position: relative;
  z-index: 2;
  padding-bottom: 12px;
}

.preview-floor {
  position: absolute;
  right: 18px;
  bottom: 11px;
  left: 18px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(232, 163, 61, 0.35), transparent);
}

.preview-zzz {
  position: absolute;
  top: 0;
  right: -10px;
  font-size: 13px;
  font-weight: 700;
  color: #9bd1ff;
  text-shadow: 1px 1px 0 #1b3a5c;
  animation: preview-zzz 1.8s ease-in-out infinite;
}

.preview-heart {
  position: absolute;
  top: 6px;
  right: -8px;
  font-size: 18px;
  color: #ff5c8a;
  text-shadow: 1px 1px 0 rgba(80, 10, 30, 0.45);
  animation: preview-heart 900ms ease-out infinite;
}

.preview-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip {
  padding: 5px 9px;
  font-family: inherit;
  font-size: 11px;
  color: #aeb5c1;
  cursor: pointer;
  background: #171b23;
  border: 1px solid #2a303c;
  border-radius: 6px;
  transition: all 120ms ease;
}

.chip:hover {
  color: #e8e6e1;
  border-color: #4b5566;
}

.chip.active {
  color: #1a130a;
  background: #e8a33d;
  border-color: #f3c06f;
}

.flip {
  margin-left: auto;
  font-size: 14px;
}

@keyframes preview-zzz {
  0%,
  100% {
    opacity: 0.35;
    transform: translate(0, 0);
  }
  50% {
    opacity: 1;
    transform: translate(4px, -5px);
  }
}

@keyframes preview-heart {
  0% {
    opacity: 0;
    transform: translateY(4px) scale(0.7);
  }
  30% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translateY(-18px) scale(1.1);
  }
}
</style>
