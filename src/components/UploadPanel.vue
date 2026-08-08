<script setup lang="ts">
import { ref } from 'vue'
import { validateVideoFile } from '@/utils/video'

const emit = defineEmits<{ selected: [file: File] }>()
const input = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)
const error = ref('')

function choose() {
  input.value?.click()
}

function receive(files: FileList | null) {
  const file = files?.[0]
  if (!file) return
  const validation = validateVideoFile(file)
  if (validation) {
    error.value = validation
    return
  }
  error.value = ''
  emit('selected', file)
}

function drop(event: DragEvent) {
  isDragging.value = false
  receive(event.dataTransfer?.files ?? null)
}
</script>

<template>
  <div>
    <button
      type="button"
      class="group relative flex min-h-72 w-full flex-col items-center justify-center overflow-hidden rounded-3xl border border-dashed px-6 py-12 text-center transition duration-300"
      :class="isDragging ? 'border-cyan-300 bg-cyan-300/10 scale-[1.01]' : 'border-white/20 bg-white/[0.025] hover:border-cyan-400/60 hover:bg-cyan-400/[0.04]'"
      @click="choose"
      @dragenter.prevent="isDragging = true"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="drop"
    >
      <div class="absolute inset-0 opacity-0 transition group-hover:opacity-100" style="background: radial-gradient(circle at center, rgba(34,211,238,.09), transparent 50%)" />
      <span class="relative grid h-16 w-16 place-items-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-300 shadow-xl shadow-cyan-950/30">
        <svg viewBox="0 0 24 24" class="h-8 w-8 fill-none stroke-current" stroke-width="1.7">
          <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
        </svg>
      </span>
      <h2 class="relative mt-6 text-xl font-semibold text-white">拖入视频开始创作</h2>
      <p class="relative mt-2 text-sm text-slate-400">或点击从设备中选择文件</p>
      <span class="relative mt-6 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition group-hover:bg-cyan-300 group-hover:text-slate-950">选择视频</span>
      <p class="relative mt-5 text-xs text-slate-500">MP4 · MOV · WebM · M4V · 支持超大文件</p>
    </button>
    <input ref="input" class="hidden" type="file" accept="video/mp4,video/quicktime,video/webm,.m4v" @change="receive(($event.target as HTMLInputElement).files)" />
    <p v-if="error" class="mt-3 text-center text-sm text-rose-300">{{ error }}</p>
  </div>
</template>
