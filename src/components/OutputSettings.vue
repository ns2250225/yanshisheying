<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ConversionSettings } from '@/types/video'
import { validateAudioFile } from '@/utils/video'

const props = defineProps<{ modelValue: ConversionSettings; hasAudio: boolean; backgroundMusicName?: string }>()
const emit = defineEmits<{
  'update:modelValue': [value: ConversionSettings]
  'music-selected': [file: File | null]
}>()
const musicInput = ref<HTMLInputElement | null>(null)
const audioError = ref('')
const settings = computed({ get: () => props.modelValue, set: (value) => emit('update:modelValue', value) })

function update<K extends keyof ConversionSettings>(key: K, value: ConversionSettings[K]) {
  settings.value = { ...settings.value, [key]: value }
}

function pickMusic(files: FileList | null) {
  const file = files?.[0]
  if (!file) return
  const error = validateAudioFile(file)
  if (error) {
    audioError.value = error
    return
  }
  audioError.value = ''
  emit('music-selected', file)
}
</script>

<template>
  <section class="space-y-4">
    <div class="grid grid-cols-2 gap-3">
      <label><span class="field-label">输出格式</span><select class="select-field" :value="settings.format" @change="update('format', ($event.target as HTMLSelectElement).value as ConversionSettings['format'])"><option value="mp4">MP4（推荐）</option><option value="webm">WebM</option></select></label>
      <label><span class="field-label">分辨率</span><select class="select-field" :value="settings.resolution" @change="update('resolution', ($event.target as HTMLSelectElement).value as ConversionSettings['resolution'])"><option value="original">原尺寸</option><option value="4k">4K</option><option value="1440p">1440P</option><option value="1080p">1080P</option><option value="720p">720P</option><option value="480p">480P</option></select></label>
      <label><span class="field-label">帧率</span><select class="select-field" :value="settings.fps" @change="update('fps', Number(($event.target as HTMLSelectElement).value) as ConversionSettings['fps'])"><option v-for="fps in [24,25,30,50,60]" :key="fps" :value="fps">{{ fps }} FPS</option></select></label>
      <label><span class="field-label">视频质量</span><select class="select-field" :value="settings.quality" @change="update('quality', ($event.target as HTMLSelectElement).value as ConversionSettings['quality'])"><option value="standard">标准</option><option value="high">高</option><option value="ultra">极高</option></select></label>
    </div>

    <div>
      <span class="field-label">音频处理</span>
      <div class="grid grid-cols-2 gap-2">
        <button v-for="item in [
          ['mute','静音'], ['keep','保留并加速'], ['remove','删除'], ['replace','替换音乐']
        ]" :key="item[0]" :disabled="item[0] === 'keep' && !hasAudio" class="rounded-lg border px-2 py-2 text-xs transition disabled:cursor-not-allowed disabled:opacity-30" :class="settings.audioMode === item[0] ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-200' : 'border-white/[0.07] bg-white/[0.03] text-slate-500 hover:text-slate-200'" @click="update('audioMode', item[0] as ConversionSettings['audioMode'])">{{ item[1] }}</button>
      </div>
      <div v-if="settings.audioMode === 'replace'" class="mt-3 rounded-xl border border-white/[0.07] bg-slate-950/40 p-3">
        <button class="flex w-full items-center justify-between gap-3 text-left text-xs" @click="musicInput?.click()"><span class="truncate text-slate-300">{{ backgroundMusicName || '选择 MP3 / AAC / WAV 背景音乐' }}</span><span class="shrink-0 font-semibold text-cyan-300">选择</span></button>
        <input ref="musicInput" class="hidden" type="file" accept="audio/mpeg,audio/aac,audio/wav,.m4a" @change="pickMusic(($event.target as HTMLInputElement).files)" />
        <p v-if="audioError" class="mt-2 text-xs text-rose-300">{{ audioError }}</p>
        <p class="mt-2 text-[11px] text-slate-600">背景音乐将自动裁剪至输出视频时长</p>
      </div>
    </div>
  </section>
</template>
