<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import UploadPanel from '@/components/UploadPanel.vue'
import { useProjectStore } from '@/stores/project'
import { useVideoInfo } from '@/composables/useVideoInfo'
import { friendlyError } from '@/utils/errors'

const store = useProjectStore()
const router = useRouter()
const { readVideoInfo } = useVideoInfo()
const loading = ref(false)
const error = ref('')

async function selectFile(file: File) {
  loading.value = true
  error.value = ''
  try {
    const info = await readVideoInfo(file)
    store.setSource(file, info)
    await router.push('/editor')
  } catch (reason) {
    error.value = friendlyError(reason)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="page-shell pb-16 pt-12 sm:pt-20">
    <section class="mx-auto max-w-4xl text-center">
      <div class="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/15 bg-cyan-300/[0.07] px-4 py-2 text-xs font-semibold tracking-wide text-cyan-200">
        <svg viewBox="0 0 24 24" class="h-4 w-4 fill-none stroke-current" stroke-width="2"><path d="M12 3v18m9-9H3" /></svg>
        浏览器里的专业延时摄影工具
      </div>
      <h1 class="text-balance text-4xl font-bold leading-tight tracking-tight text-white sm:text-6xl">
        把漫长时光，浓缩成
        <span class="bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-400 bg-clip-text text-transparent">震撼瞬间</span>
      </h1>
      <p class="mx-auto mt-6 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
        无需安装，无需上传。一键抽帧、加速与重新编码，在浏览器中将普通视频转换成流畅的延时摄影。
      </p>
    </section>

    <section class="glass-panel mx-auto mt-10 max-w-4xl p-3 sm:p-5">
      <UploadPanel @selected="selectFile" />
      <div v-if="loading" class="absolute inset-0 z-20 grid place-items-center rounded-3xl bg-slate-950/80 backdrop-blur-sm">
        <div class="text-center">
          <span class="mx-auto block h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-cyan-300" />
          <p class="mt-4 text-sm font-medium text-slate-200">正在读取视频信息…</p>
        </div>
      </div>
    </section>
    <p v-if="error" class="mx-auto mt-4 max-w-3xl rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-center text-sm text-rose-200">{{ error }}</p>

    <section class="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-3">
      <div v-for="feature in [
        ['锁', '100% 隐私', '视频始终留在你的设备中'],
        ['⚡', '硬件级速度', 'WebCodecs 流式解码与编码'],
        ['∞', '长视频友好', '分块读取并及时释放帧内存'],
      ]" :key="feature[1]" class="subtle-panel px-5 py-5 text-left">
        <div class="mb-3 text-xl text-cyan-300">{{ feature[0] }}</div>
        <h3 class="font-semibold text-white">{{ feature[1] }}</h3>
        <p class="mt-1 text-sm leading-6 text-slate-500">{{ feature[2] }}</p>
      </div>
    </section>

    <div class="mx-auto mt-12 flex max-w-4xl flex-wrap items-center justify-center gap-x-8 gap-y-3 border-t border-white/[0.06] pt-8 text-xs text-slate-600">
      <span>MP4 / MOV / WebM / M4V</span><span>最高 4K</span><span>24–60 FPS</span><span>无需注册</span><span>完全本地</span>
    </div>
  </div>
</template>
