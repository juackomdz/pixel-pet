<script setup lang="ts">
defineProps<{
  modelValue: boolean
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()
</script>

<template>
  <button
    type="button"
    class="switch"
    :class="{ on: modelValue, disabled }"
    :disabled="disabled"
    role="switch"
    :aria-checked="modelValue"
    @click="emit('update:modelValue', !modelValue)"
  >
    <span class="knob" />
  </button>
</template>

<style scoped>
.switch {
  position: relative;
  width: 42px;
  height: 24px;
  padding: 0;
  cursor: pointer;
  background: #2a303c;
  border: 2px solid #3a4250;
  border-radius: 999px;
  transition: background 140ms ease, border-color 140ms ease;
}

.switch.on {
  background: #b8791f;
  border-color: #e8a33d;
}

.switch.disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  background: #f3efe6;
  border-radius: 50%;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
  transition: transform 140ms ease;
}

.switch.on .knob {
  transform: translateX(18px);
  background: #fff7e0;
}
</style>
