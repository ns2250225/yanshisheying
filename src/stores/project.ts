import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import type {
  ConversionProgress,
  ConversionResult,
  ConversionSettings,
  ProcessingEngine,
  VideoInfo,
} from '@/types/video'
import { idbGet, idbSet } from '@/services/idb'
import { browserCapabilities, calculateFrameCount, calculateOutputDuration, estimateOutputBytes } from '@/utils/video'

const defaultSettings: ConversionSettings = {
  mode: 'speed',
  speed: 30,
  interval: 1,
  resolution: 'original',
  fps: 30,
  quality: 'high',
  format: 'mp4',
  audioMode: 'mute',
  frameBlend: false,
}

export const useProjectStore = defineStore('project', () => {
  const file = ref<File | null>(null)
  const videoUrl = ref('')
  const info = ref<VideoInfo | null>(null)
  const settings = ref<ConversionSettings>({ ...defaultSettings })
  const backgroundMusic = ref<File | null>(null)
  const backgroundMusicUrl = ref('')
  const result = ref<ConversionResult | null>(null)
  const previewResult = ref<ConversionResult | null>(null)
  const progress = ref<ConversionProgress>({
    percent: 0,
    processedSeconds: 0,
    totalSeconds: 0,
    estimatedRemaining: 0,
    stage: '准备中',
  })
  const error = ref('')
  const isConverting = ref(false)
  const isPreviewing = ref(false)
  const cancelRequested = ref(false)
  const engine = ref<ProcessingEngine>(browserCapabilities().webCodecs ? 'webcodecs' : 'ffmpeg')

  const outputDuration = computed(() => (info.value ? calculateOutputDuration(info.value.duration, settings.value) : 0))
  const outputFrameCount = computed(() => (info.value ? calculateFrameCount(info.value.duration, settings.value) : 0))
  const estimatedOutputSize = computed(() => (info.value ? estimateOutputBytes(info.value, settings.value) : 0))

  function revokeUrl(url: string) {
    if (url) URL.revokeObjectURL(url)
  }

  function setSource(nextFile: File, nextInfo: VideoInfo) {
    revokeUrl(videoUrl.value)
    clearResults()
    file.value = nextFile
    info.value = nextInfo
    videoUrl.value = URL.createObjectURL(nextFile)
    error.value = ''
  }

  function setBackgroundMusic(nextFile: File | null) {
    revokeUrl(backgroundMusicUrl.value)
    backgroundMusic.value = nextFile
    backgroundMusicUrl.value = nextFile ? URL.createObjectURL(nextFile) : ''
  }

  function setResult(nextResult: ConversionResult, preview = false) {
    const target = preview ? previewResult : result
    if (target.value) revokeUrl(target.value.url)
    target.value = nextResult
  }

  function clearResults() {
    if (result.value) revokeUrl(result.value.url)
    if (previewResult.value) revokeUrl(previewResult.value.url)
    result.value = null
    previewResult.value = null
  }

  function resetProgress() {
    progress.value = {
      percent: 0,
      processedSeconds: 0,
      totalSeconds: info.value?.duration ?? 0,
      estimatedRemaining: 0,
      stage: '准备中',
    }
    cancelRequested.value = false
    error.value = ''
  }

  function resetProject() {
    revokeUrl(videoUrl.value)
    revokeUrl(backgroundMusicUrl.value)
    clearResults()
    file.value = null
    videoUrl.value = ''
    info.value = null
    backgroundMusic.value = null
    backgroundMusicUrl.value = ''
    settings.value = { ...defaultSettings }
    resetProgress()
    isConverting.value = false
    isPreviewing.value = false
  }

  async function restorePreferences() {
    try {
      const saved = await idbGet<Partial<ConversionSettings>>('conversion-settings')
      if (saved) settings.value = { ...defaultSettings, ...saved }
    } catch {
      // IndexedDB may be disabled in private browsing. Defaults remain usable.
    }
  }

  watch(
    settings,
    (value) => {
      void idbSet('conversion-settings', { ...value }).catch(() => undefined)
    },
    { deep: true },
  )

  return {
    file,
    videoUrl,
    info,
    settings,
    backgroundMusic,
    backgroundMusicUrl,
    result,
    previewResult,
    progress,
    error,
    isConverting,
    isPreviewing,
    cancelRequested,
    engine,
    outputDuration,
    outputFrameCount,
    estimatedOutputSize,
    setSource,
    setBackgroundMusic,
    setResult,
    clearResults,
    resetProgress,
    resetProject,
    restorePreferences,
  }
})
