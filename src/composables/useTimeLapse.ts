import { useRouter } from 'vue-router'
import { useProjectStore } from '@/stores/project'
import type { ConversionResult } from '@/types/video'
import { convertWithFfmpeg, terminateFfmpeg } from '@/services/ffmpeg'
import { friendlyError } from '@/utils/errors'
import { outputFileName } from '@/utils/format'
import { calculateOutputDuration } from '@/utils/video'
import { useWorker } from './useWorker'

export function useTimeLapse() {
  const store = useProjectStore()
  const router = useRouter()
  const worker = useWorker()
  let abortController: AbortController | null = null
  let startedAt = 0

  async function convert(preview = false) {
    if (!store.file || !store.info) throw new Error('请先选择视频')
    if (store.isConverting || store.isPreviewing) return

    store.resetProgress()
    store.clearResults()
    store.isPreviewing = preview
    store.isConverting = !preview
    abortController = new AbortController()
    startedAt = performance.now()
    if (!preview) await router.push('/converting')

    const previewRange = preview
      ? {
          start: Math.max(0, store.info.duration / 2 - 5),
          duration: Math.min(10, store.info.duration),
        }
      : undefined

    try {
      const baseOptions = {
        settings: { ...store.settings },
        source: {
          duration: store.info.duration,
          width: store.info.width,
          height: store.info.height,
          fps: store.info.fps,
          codec: store.info.codec,
        },
        preview: previewRange,
      }
      let blob: Blob
      let duration: number
      let engine = store.engine

      if (store.engine === 'webcodecs') {
        try {
          const result = await worker.run({
            file: store.file,
            options: baseOptions,
            signal: abortController.signal,
            onProgress: updateProgress,
          })
          blob = result.blob
          duration = result.duration
        } catch (error) {
          if (abortController.signal.aborted) throw error
          engine = 'ffmpeg'
          store.progress.stage = '高性能通道不可用，正在切换兼容模式'
          blob = await convertWithFfmpeg({
            file: store.file,
            info: store.info,
            settings: { ...store.settings },
            backgroundMusic: store.backgroundMusic,
            preview: previewRange,
            signal: abortController.signal,
            onProgress: updateProgress,
          })
          duration = previewRange
            ? calculateOutputDuration(previewRange.duration, store.settings)
            : store.outputDuration
        }
      } else {
        blob = await convertWithFfmpeg({
          file: store.file,
          info: store.info,
          settings: { ...store.settings },
          backgroundMusic: store.backgroundMusic,
          preview: previewRange,
          signal: abortController.signal,
          onProgress: updateProgress,
        })
        duration = previewRange
          ? calculateOutputDuration(previewRange.duration, store.settings)
          : store.outputDuration
      }

      const result: ConversionResult = {
        blob,
        url: URL.createObjectURL(blob),
        name: outputFileName(store.file.name, store.settings.format, preview),
        duration,
        size: blob.size,
        format: store.settings.format,
        engine,
      }
      store.setResult(result, preview)
      store.progress = {
        percent: 100,
        processedSeconds: previewRange?.duration ?? store.info.duration,
        totalSeconds: previewRange?.duration ?? store.info.duration,
        estimatedRemaining: 0,
        stage: '转换完成',
      }
      if (!preview) await router.push('/result')
    } catch (error) {
      if (abortController?.signal.aborted) {
        store.error = '转换已取消'
        if (!preview) await router.push('/editor')
      } else {
        store.error = friendlyError(error)
        if (!preview) await router.push('/editor')
      }
      throw error
    } finally {
      store.isConverting = false
      store.isPreviewing = false
      abortController = null
    }
  }

  function updateProgress(progress: typeof store.progress) {
    const elapsed = (performance.now() - startedAt) / 1000
    const completed = progress.percent / 100
    const estimatedRemaining = completed > 0.02 ? Math.max(0, elapsed / completed - elapsed) : 0
    store.progress = { ...progress, estimatedRemaining }
  }

  function cancel() {
    store.cancelRequested = true
    abortController?.abort()
    worker.terminate()
    terminateFfmpeg()
  }

  async function saveResult(result = store.result) {
    if (!result) return
    if ('showSaveFilePicker' in window) {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: result.name,
          types: [
            {
              description: result.format === 'mp4' ? 'MP4 视频' : 'WebM 视频',
              accept: { [result.blob.type]: [`.${result.format}`] },
            },
          ],
        })
        const writable = await handle.createWritable()
        await writable.write(result.blob)
        await writable.close()
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    const anchor = document.createElement('a')
    anchor.href = result.url
    anchor.download = result.name
    anchor.click()
  }

  return { convert, cancel, saveResult }
}
