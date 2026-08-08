<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useProjectStore } from '@/stores/project'
import { useTimeLapse } from '@/composables/useTimeLapse'
import VideoPreview from '@/components/VideoPreview.vue'
import { formatBytes, formatDuration } from '@/utils/format'

const store = useProjectStore()
const router = useRouter()
const { saveResult } = useTimeLapse()

function retry() {
  store.clearResults()
  void router.push('/editor')
}
</script>

<template>
  <div v-if="store.result" class="page-shell pb-16 pt-10 sm:pt-16">
    <section class="mx-auto max-w-3xl text-center">
      <span class="mx-auto grid h-14 w-14 place-items-center rounded-full border border-emerald-300/20 bg-emerald-300/10 text-emerald-300"><svg viewBox="0 0 24 24" class="h-7 w-7 fill-none stroke-current" stroke-width="2.3"><path d="m5 12 4.5 4.5L19 7" /></svg></span>
      <p class="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">Processing complete</p>
      <h1 class="mt-2 text-3xl font-bold text-white sm:text-4xl">转换成功</h1>
      <p class="mt-3 text-slate-400">你的延时摄影已经准备好了，视频从未离开你的设备。</p>

      <div class="glass-panel mt-8 p-3 sm:p-5"><VideoPreview :src="store.result.url" :title="store.result.name" /></div>
      <div class="mt-5 grid grid-cols-3 divide-x divide-white/[0.08] rounded-2xl border border-white/[0.07] bg-white/[0.025] py-4">
        <div><p class="text-xs text-slate-600">时长</p><p class="mt-1 text-sm font-semibold text-white">{{ formatDuration(store.result.duration, true) }}</p></div>
        <div><p class="text-xs text-slate-600">文件大小</p><p class="mt-1 text-sm font-semibold text-white">{{ formatBytes(store.result.size) }}</p></div>
        <div><p class="text-xs text-slate-600">格式</p><p class="mt-1 text-sm font-semibold uppercase text-white">{{ store.result.format }}</p></div>
      </div>
      <div class="mt-7 flex flex-col justify-center gap-3 sm:flex-row"><button class="primary-button min-w-44" @click="saveResult()"><svg viewBox="0 0 24 24" class="h-5 w-5 fill-none stroke-current" stroke-width="2"><path d="M12 3v12m0 0 5-5m-5 5-5-5M5 21h14" /></svg>下载视频</button><button class="secondary-button min-w-44" @click="retry">重新转换</button></div>
      <p class="mt-5 text-xs text-slate-600">文件名：{{ store.result.name }} · 引擎：{{ store.result.engine === 'webcodecs' ? 'WebCodecs' : 'FFmpeg.wasm' }}</p>
    </section>
  </div>
</template>
