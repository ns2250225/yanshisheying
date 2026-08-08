<script setup lang="ts">
import type { VideoInfo } from '@/types/video'
import { formatBytes, formatDuration } from '@/utils/format'

defineProps<{ info: VideoInfo }>()
</script>

<template>
  <div class="subtle-panel p-4">
    <div class="flex items-center justify-between gap-4">
      <div class="min-w-0">
        <p class="truncate text-sm font-semibold text-white">{{ info.name }}</p>
        <p class="mt-1 text-xs text-slate-500">{{ info.container }} · {{ info.codec }}</p>
      </div>
      <span class="shrink-0 rounded-lg bg-white/[0.06] px-2.5 py-1 text-xs text-slate-400">{{ formatBytes(info.size) }}</span>
    </div>
    <dl class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
      <div><dt class="text-[11px] uppercase tracking-wider text-slate-600">时长</dt><dd class="mt-1 text-sm font-medium text-slate-200">{{ formatDuration(info.duration) }}</dd></div>
      <div><dt class="text-[11px] uppercase tracking-wider text-slate-600">分辨率</dt><dd class="mt-1 text-sm font-medium text-slate-200">{{ info.width }}×{{ info.height }}</dd></div>
      <div><dt class="text-[11px] uppercase tracking-wider text-slate-600">帧率</dt><dd class="mt-1 text-sm font-medium text-slate-200">{{ info.fps }} FPS</dd></div>
      <div><dt class="text-[11px] uppercase tracking-wider text-slate-600">音频</dt><dd class="mt-1 text-sm font-medium text-slate-200">{{ info.hasAudio ? '有' : '无' }}</dd></div>
    </dl>
  </div>
</template>
