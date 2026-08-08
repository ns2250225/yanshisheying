<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ src: string; title?: string; poster?: string }>()
const video = ref<HTMLVideoElement | null>(null)
const playing = ref(false)

function toggle() {
  if (!video.value) return
  if (video.value.paused) void video.value.play()
  else video.value.pause()
}
</script>

<template>
  <div class="relative aspect-video overflow-hidden rounded-2xl bg-black shadow-inner shadow-black">
    <video
      ref="video"
      class="h-full w-full object-contain"
      :src="src"
      :poster="poster"
      preload="metadata"
      playsinline
      @play="playing = true"
      @pause="playing = false"
      @ended="playing = false"
      @click="toggle"
    />
    <div class="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/70 to-transparent px-4 pb-3 pt-12">
      <span class="truncate text-xs font-medium text-white/80">{{ title }}</span>
      <span class="rounded-md bg-black/40 px-2 py-1 text-[10px] text-white/70">{{ playing ? '播放中' : '点击播放' }}</span>
    </div>
    <button v-if="!playing" class="absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-md transition hover:scale-105 hover:bg-cyan-400 hover:text-slate-950" @click="toggle">
      <svg viewBox="0 0 24 24" class="ml-1 h-6 w-6 fill-current"><path d="M8 5v14l11-7z" /></svg>
    </button>
  </div>
</template>
