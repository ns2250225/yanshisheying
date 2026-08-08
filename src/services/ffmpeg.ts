import type { ConversionProgress, ConversionSettings, VideoInfo } from '@/types/video'
import { calculateOutputDimensions } from '@/utils/video'

interface FfmpegConversionOptions {
  file: File
  info: VideoInfo
  settings: ConversionSettings
  backgroundMusic?: File | null
  preview?: { start: number; duration: number }
  signal: AbortSignal
  onProgress: (progress: ConversionProgress) => void
}

let activeTerminate: (() => void) | null = null

export function terminateFfmpeg() {
  activeTerminate?.()
  activeTerminate = null
}

export async function convertWithFfmpeg(options: FfmpegConversionOptions): Promise<Blob> {
  const [{ FFmpeg }, { fetchFile }] = await Promise.all([import('@ffmpeg/ffmpeg'), import('@ffmpeg/util')])
  const ffmpeg = new FFmpeg()
  activeTerminate = () => ffmpeg.terminate()
  options.signal.addEventListener('abort', () => ffmpeg.terminate(), { once: true })

  const progressHandler = ({ progress, time }: { progress: number; time: number }) => {
    const percent = Math.max(8, Math.min(95, 8 + progress * 87))
    options.onProgress({
      percent,
      processedSeconds: Math.max(0, time / 1_000_000),
      totalSeconds: options.preview?.duration ?? options.info.duration,
      estimatedRemaining: 0,
      stage: '兼容模式正在转换',
    })
  }
  ffmpeg.on('progress', progressHandler)

  try {
    options.onProgress({ percent: 1, processedSeconds: 0, totalSeconds: options.info.duration, estimatedRemaining: 0, stage: '正在加载兼容引擎' })
    await ffmpeg.load({
      coreURL: new URL('@ffmpeg/core', import.meta.url).href,
      wasmURL: new URL('@ffmpeg/core/wasm', import.meta.url).href,
    })
    if (options.signal.aborted) throw new DOMException('转换已取消', 'AbortError')

    const inputExt = options.file.name.split('.').pop()?.toLowerCase() || 'mp4'
    const inputName = `input.${inputExt}`
    const outputName = `output.${options.settings.format}`
    await ffmpeg.writeFile(inputName, await fetchFile(options.file))
    if (options.backgroundMusic) await ffmpeg.writeFile('background-audio', await fetchFile(options.backgroundMusic))

    const args = buildFfmpegArguments(options, inputName, outputName)
    const exitCode = await ffmpeg.exec(args)
    if (exitCode !== 0) throw new Error(`FFmpeg 转换失败（退出码 ${exitCode}）`)
    const data = await ffmpeg.readFile(outputName)
    if (typeof data === 'string') throw new Error('FFmpeg 输出格式异常')
    const bytes = new Uint8Array(data.byteLength)
    bytes.set(data)
    return new Blob([bytes.buffer], { type: options.settings.format === 'mp4' ? 'video/mp4' : 'video/webm' })
  } finally {
    ffmpeg.off('progress', progressHandler)
    if (ffmpeg.loaded) ffmpeg.terminate()
    activeTerminate = null
  }
}

function buildFfmpegArguments(options: FfmpegConversionOptions, inputName: string, outputName: string): string[] {
  const { settings, info, preview } = options
  const { width, height } = calculateOutputDimensions(info.width, info.height, settings.resolution)
  const videoFilter = settings.mode === 'speed'
    ? `setpts=PTS/${settings.speed},scale=${width}:${height}:flags=lanczos,fps=${settings.fps}`
    : `select='not(mod(t,${settings.interval}))',setpts=N/${settings.fps}/TB,scale=${width}:${height}:flags=lanczos`
  const quality = settings.quality === 'standard' ? '28' : settings.quality === 'high' ? '23' : '18'
  const args: string[] = []
  if (preview) args.push('-ss', String(preview.start), '-t', String(preview.duration))
  args.push('-i', inputName)

  const replaceAudio = settings.audioMode === 'replace' && options.backgroundMusic
  if (replaceAudio) args.push('-stream_loop', '-1', '-i', 'background-audio')
  args.push('-vf', videoFilter)

  if (settings.format === 'mp4') {
    args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', quality, '-pix_fmt', 'yuv420p', '-movflags', '+faststart')
  } else {
    args.push('-c:v', 'libvpx-vp9', '-crf', quality, '-b:v', '0', '-deadline', 'good')
  }

  if (settings.audioMode === 'keep' && settings.mode === 'speed') {
    const tempoFilters = buildAtempoFilters(settings.speed)
    args.push('-filter:a', tempoFilters, '-shortest')
    args.push('-c:a', settings.format === 'mp4' ? 'aac' : 'libopus')
  } else if (replaceAudio) {
    args.push('-map', '0:v:0', '-map', '1:a:0', '-shortest', '-c:a', settings.format === 'mp4' ? 'aac' : 'libopus')
  } else {
    args.push('-an')
  }

  args.push(outputName)
  return args
}

function buildAtempoFilters(speed: number): string {
  const filters: number[] = []
  let remaining = speed
  while (remaining > 2) {
    filters.push(2)
    remaining /= 2
  }
  while (remaining < 0.5) {
    filters.push(0.5)
    remaining /= 0.5
  }
  filters.push(remaining)
  return filters.map((value) => `atempo=${value.toFixed(4)}`).join(',')
}
