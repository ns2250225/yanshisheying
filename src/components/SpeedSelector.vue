<script setup lang="ts">
import { computed } from 'vue'
import type { ConversionSettings } from '@/types/video'
import { INTERVAL_PRESETS, SPEED_PRESETS } from '@/utils/video'

const props = defineProps<{ modelValue: ConversionSettings }>()
const emit = defineEmits<{ 'update:modelValue': [value: ConversionSettings] }>()
const settings = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

function update<K extends keyof ConversionSettings>(key: K, value: ConversionSettings[K]) {
  settings.value = { ...settings.value, [key]: value }
}
</script>

<template>
  <section>
    <div class="mb-4 flex rounded-xl bg-slate-950/60 p-1">
      <button class="flex-1 rounded-lg px-3 py-2 text-sm font-medium transition" :class="settings.mode === 'speed' ? 'bg-white/10 text-white shadow' : 'text-slate-500 hover:text-slate-300'" @click="update('mode', 'speed')">倍速模式</button>
      <button class="flex-1 rounded-lg px-3 py-2 text-sm font-medium transition" :class="settings.mode === 'interval' ? 'bg-white/10 text-white shadow' : 'text-slate-500 hover:text-slate-300'" @click="update('mode', 'interval')">时间抽帧</button>
    </div>

    <div v-if="settings.mode === 'speed'">
      <div class="mb-3 flex items-end justify-between"><label class="field-label mb-0">延时倍速</label><span class="text-2xl font-bold text-cyan-300">{{ settings.speed }}×</span></div>
      <input class="range-input w-full" type="range" min="2" max="120" step="1" :value="settings.speed" @input="update('speed', Number(($event.target as HTMLInputElement).value))" />
      <div class="mt-4 grid grid-cols-4 gap-2">
        <button v-for="speed in SPEED_PRESETS" :key="speed" class="rounded-lg border px-2 py-2 text-xs font-medium transition" :class="settings.speed === speed ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-200' : 'border-white/[0.07] bg-white/[0.03] text-slate-500 hover:text-slate-200'" @click="update('speed', speed)">{{ speed }}×</button>
        <label class="flex items-center rounded-lg border border-white/[0.07] bg-white/[0.03] px-2">
          <input class="w-full bg-transparent text-center text-xs text-slate-200 outline-none" type="number" min="2" max="120" :value="settings.speed" aria-label="自定义倍速" @change="update('speed', Math.max(2, Math.min(120, Number(($event.target as HTMLInputElement).value))))" />
        </label>
      </div>
    </div>

    <div v-else>
      <label class="field-label">每隔多长时间抽取 1 帧</label>
      <div class="grid grid-cols-4 gap-2">
        <button v-for="interval in INTERVAL_PRESETS" :key="interval" class="rounded-lg border px-2 py-2 text-xs font-medium transition" :class="settings.interval === interval ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-200' : 'border-white/[0.07] bg-white/[0.03] text-slate-500 hover:text-slate-200'" @click="update('interval', interval)">{{ interval }} 秒</button>
        <label class="flex items-center rounded-lg border border-white/[0.07] bg-white/[0.03] px-2"><input class="w-full bg-transparent text-center text-xs text-slate-200 outline-none" type="number" min="0.1" step="0.1" :value="settings.interval" aria-label="自定义抽帧间隔" @change="update('interval', Math.max(0.1, Number(($event.target as HTMLInputElement).value)))" /></label>
      </div>
      <label class="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 transition hover:border-cyan-300/30">
        <input class="mt-0.5 h-4 w-4 accent-cyan-300" type="checkbox" :checked="settings.frameBlend" @change="update('frameBlend', ($event.target as HTMLInputElement).checked)" />
        <span><span class="block text-sm font-medium text-slate-200">帧混合拖影</span><span class="mt-1 block text-xs leading-5 text-slate-500">平均抽取帧前后的画面，减少运动卡顿，让移动物体产生更自然的拖影。</span></span>
      </label>
    </div>
  </section>
</template>
