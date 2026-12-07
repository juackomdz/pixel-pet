<script setup lang="ts">
defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

function onInput(event: Event): void {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <label class="color-field">
    <span class="color-swatch" :style="{ background: modelValue }">
      <input type="color" :value="modelValue" @input="onInput" />
    </span>
    <span class="color-hex">{{ modelValue.toUpperCase() }}</span>
  </label>
</template>

<style scoped>
.color-field {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  padding: 4px 8px 4px 4px;
  cursor: pointer;
  background: #12151b;
  border: 1px solid #2a303c;
  border-radius: 8px;
}

.color-field:hover {
  border-color: #4b5566;
}

.color-swatch {
  position: relative;
  display: block;
  width: 26px;
  height: 26px;
  overflow: hidden;
  border: 2px solid #3a4250;
  border-radius: 6px;
}

.color-swatch input {
  position: absolute;
  inset: -6px;
  width: 40px;
  height: 40px;
  padding: 0;
  cursor: pointer;
  border: none;
  opacity: 0;
}

.color-hex {
  font-family: 'Courier New', monospace;
  font-size: 11px;
  color: #b9bec8;
  letter-spacing: 0.04em;
}
</style>
