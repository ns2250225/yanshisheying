<script setup lang="ts">
import { computed, ref } from 'vue'
import { useProjectStore } from '@/stores/project'
import { useTimeLapse } from '@/composables/useTimeLapse'
import VideoPreview from '@/components/VideoPreview.vue'
import VideoInfoCard from '@/components/VideoInfoCard.vue'
import SpeedSelector from '@/components/SpeedSelector.vue'
import OutputSettings from '@/components/OutputSettings.vue'
import { formatBytes, formatDuration } from '@/utils/format'
import { browserCapabilities } from '@/utils/video'

const store = useProjectStore()
const { convert } = useTimeLapse()
const capabilities = browserCapabilities()
const conversionError = ref('')

const canConvert = computed(() => store.file && store.info && !(store.settings.audioMode === 'replace' && !store.backgroundMusic))

async function start(preview = false) {
  conversionError.value = ''
  try {
    await convert(preview)
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) conversionError.value = store.error
  }
}
</script>

<template>
  <div v-if="store.info" class="page-shell">
    <div class="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p class="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">编辑项目</p><h1 class="mt-2 text-3xl font-bold text-white">制作你的延时摄影</h1></div>
      <div class="flex items-center gap-2 text-xs text-slate-500"><span class="h-2 w-2 rounded-full" :class="store.engine === 'webcodecs' ? 'bg-emerald-400' : 'bg-amber-400'" />{{ store.engine === 'webcodecs' ? 'WebCodecs 高性能引擎' : 'FFmpeg 兼容引擎' }}</div>
    </div>

    <div class="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(340px,.8fr)]">
      <section class="space-y-5">
        <div class="glass-panel p-3 sm:p-5"><VideoPreview :src="store.videoUrl" :title="store.info.name" /></div>
        <VideoInfoCard :info="store.info" />

        <div class="glass-panel p-5">
          <div class="mb-4 flex items-center justify-between"><div><h2 class="section-title">延时预览</h2><p class="mt-1 text-xs text-slate-500">自动截取视频中间 10 秒，快速检查效果</p></div><button class="secondary-button px-4 py-2 text-sm" :disabled="store.isPreviewing" @click="start(true)"><span v-if="store.isPreviewing" class="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />{{ store.isPreviewing ? '生成中' : '生成预览' }}</button></div>
          <VideoPreview v-if="store.previewResult" :src="store.previewResult.url" title="延时预览" />
          <div v-else class="grid min-h-32 place-items-center rounded-xl border border-dashed border-white/10 bg-slate-950/30 text-center"><p class="text-sm text-slate-600">修改参数后，可随时生成中段预览</p></div>
        </div>
      </section>

      <aside class="space-y-5 lg:sticky lg:top-24 lg:self-start">
        <div class="glass-panel divide-y divide-white/[0.07]">
          <div class="p-5"><div class="mb-5 flex items-center gap-3"><span class="grid h-8 w-8 place-items-center rounded-lg bg-cyan-300/10 text-sm font-bold text-cyan-300">1</span><h2 class="section-title">延时方式</h2></div><SpeedSelector v-model="store.settings" /></div>
          <div class="p-5"><div class="mb-5 flex items-center gap-3"><span class="grid h-8 w-8 place-items-center rounded-lg bg-indigo-300/10 text-sm font-bold text-indigo-300">2</span><h2 class="section-title">输出设置</h2></div><OutputSettings v-model="store.settings" :has-audio="store.info.hasAudio" :background-music-name="store.backgroundMusic?.name" @music-selected="store.setBackgroundMusic" /></div>
        </div>

        <div class="glass-panel p-5">
          <div class="grid grid-cols-3 gap-3 text-center">
            <div><p class="text-[10px] uppercase tracking-wider text-slate-600">预计时长</p><p class="mt-1 text-sm font-semibold text-white">{{ formatDuration(store.outputDuration, true) }}</p></div>
            <div><p class="text-[10px] uppercase tracking-wider text-slate-600">抽取帧数</p><p class="mt-1 text-sm font-semibold text-white">{{ store.outputFrameCount.toLocaleString() }}</p></div>
            <div><p class="text-[10px] uppercase tracking-wider text-slate-600">预计大小</p><p class="mt-1 text-sm font-semibold text-white">{{ formatBytes(store.estimatedOutputSize) }}</p></div>
          </div>
          <button class="primary-button mt-5 w-full py-3.5" :disabled="!canConvert" @click="start(false)"><svg viewBox="0 0 24 24" class="h-5 w-5 fill-current"><path d="M8 5v14l11-7z" /></svg>开始转换</button>
          <p v-if="store.settings.audioMode === 'replace' && !store.backgroundMusic" class="mt-2 text-center text-xs text-amber-300">请先选择背景音乐</p>
        </div>

        <div v-if="!capabilities.webCodecs" class="rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 text-xs leading-5 text-amber-200">当前浏览器不支持 WebCodecs，将自动按需加载 FFmpeg.wasm 兼容引擎。</div>
        <div v-if="store.error || conversionError" class="rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm leading-6 text-rose-200"><p>{{ conversionError || store.error }}</p><p v-if="store.error.includes('纯色') || store.error.includes('黑帧')" class="mt-2 text-xs leading-5 text-rose-200/75">当前素材可能是 HEVC、AV1 等浏览器能读取元数据但无法正确解码的编码，请换用 H.264 MP4 片源后重试。</p></div>
      </aside>
    </div>
  </div>
</template>
