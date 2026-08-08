<script setup lang="ts">
import { computed } from 'vue'
import { useProjectStore } from '@/stores/project'
import { useTimeLapse } from '@/composables/useTimeLapse'
import { formatDuration, formatRemaining } from '@/utils/format'

const store = useProjectStore()
const { cancel } = useTimeLapse()
const circumference = 2 * Math.PI * 54
const dashOffset = computed(() => circumference * (1 - store.progress.percent / 100))
</script>

<template>
  <div class="page-shell grid min-h-[calc(100vh-4rem)] place-items-center py-12">
    <section class="glass-panel w-full max-w-2xl overflow-hidden p-6 text-center sm:p-10">
      <div class="relative mx-auto h-36 w-36">
        <svg viewBox="0 0 120 120" class="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="7" />
          <circle cx="60" cy="60" r="54" fill="none" stroke="url(#progress-gradient)" stroke-linecap="round" stroke-width="7" :stroke-dasharray="circumference" :stroke-dashoffset="dashOffset" class="transition-all duration-500" />
          <defs><linearGradient id="progress-gradient"><stop stop-color="#22d3ee"/><stop offset="1" stop-color="#818cf8"/></linearGradient></defs>
        </svg>
        <div class="absolute inset-0 grid place-items-center"><div><p class="text-3xl font-bold text-white">{{ Math.round(store.progress.percent) }}%</p><p class="mt-1 text-[10px] uppercase tracking-widest text-slate-500">处理中</p></div></div>
      </div>
      <h1 class="mt-7 text-2xl font-bold text-white">{{ store.progress.stage }}</h1>
      <p class="mt-2 text-sm text-slate-500">请保持此页面打开。视频只在当前设备中处理。</p>

      <div class="mt-8 h-2 overflow-hidden rounded-full bg-white/[0.06]"><div class="h-full rounded-full bg-gradient-to-r from-cyan-300 to-indigo-400 transition-all duration-500" :style="{ width: `${store.progress.percent}%` }" /></div>
      <div class="mt-6 grid grid-cols-2 divide-x divide-white/[0.08] rounded-2xl border border-white/[0.07] bg-white/[0.025] py-4">
        <div><p class="text-xs text-slate-600">已处理</p><p class="mt-1 font-semibold text-slate-200">{{ formatDuration(store.progress.processedSeconds) }}</p></div>
        <div><p class="text-xs text-slate-600">预计剩余</p><p class="mt-1 font-semibold text-slate-200">{{ formatRemaining(store.progress.estimatedRemaining) }}</p></div>
      </div>

      <button class="secondary-button mt-8 min-w-32 border-rose-400/20 text-rose-200 hover:bg-rose-400/10" @click="cancel">取消转换</button>
      <div class="mt-8 flex items-center justify-center gap-2 text-xs text-emerald-300/80"><svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current" stroke-width="2"><path d="M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5z" /></svg>本地处理，不上传任何数据</div>
    </section>
  </div>
</template>
