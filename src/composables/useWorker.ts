import type { ConversionProgress, WorkerConversionOptions, WorkerOutgoingMessage } from '@/types/video'

interface WorkerRunOptions {
  file: File
  options: WorkerConversionOptions
  signal: AbortSignal
  onProgress: (progress: ConversionProgress) => void
}

export function useWorker() {
  let worker: Worker | null = null

  function run(options: WorkerRunOptions): Promise<{ blob: Blob; duration: number }> {
    terminate()
    worker = new Worker(new URL('../workers/timelapse.worker.ts', import.meta.url), { type: 'module' })

    return new Promise((resolve, reject) => {
      const currentWorker = worker
      if (!currentWorker) {
        reject(new Error('无法创建视频处理 Worker'))
        return
      }
      const cleanup = () => {
        options.signal.removeEventListener('abort', cancel)
        currentWorker?.terminate()
        if (worker === currentWorker) worker = null
      }
      const cancel = () => currentWorker?.postMessage({ type: 'cancel' })
      options.signal.addEventListener('abort', cancel, { once: true })

      currentWorker.onmessage = (event: MessageEvent<WorkerOutgoingMessage>) => {
        const message = event.data
        if (message.type === 'progress') options.onProgress(message.progress)
        if (message.type === 'complete') {
          cleanup()
          resolve({ blob: new Blob([message.buffer], { type: message.mimeType }), duration: message.duration })
        }
        if (message.type === 'error') {
          cleanup()
          reject(new Error(message.message))
        }
        if (message.type === 'cancelled') {
          cleanup()
          reject(new DOMException('转换已取消', 'AbortError'))
        }
      }
      currentWorker.onerror = (event) => {
        cleanup()
        reject(new Error(event.message || '视频处理 Worker 运行失败'))
      }
      currentWorker.postMessage({ type: 'start', file: options.file, options: options.options })
    })
  }

  function terminate() {
    worker?.terminate()
    worker = null
  }

  return { run, terminate }
}
