import type { ConversionSettings, QualityPreset, ResolutionPreset, VideoInfo } from '@/types/video'

export const ACCEPTED_VIDEO_EXTENSIONS = ['mp4', 'mov', 'webm', 'm4v']
export const ACCEPTED_AUDIO_EXTENSIONS = ['mp3', 'aac', 'wav', 'm4a']
export const SPEED_PRESETS = [2, 5, 10, 20, 30, 60, 120]
export const INTERVAL_PRESETS = [0.5, 1, 2, 5, 10, 30, 60]

const resolutionHeights: Record<Exclude<ResolutionPreset, 'original'>, number> = {
  '4k': 2160,
  '1440p': 1440,
  '1080p': 1080,
  '720p': 720,
  '480p': 480,
}

const qualityFactors: Record<QualityPreset, number> = {
  standard: 0.075,
  high: 0.12,
  ultra: 0.18,
}

export function validateVideoFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!ACCEPTED_VIDEO_EXTENSIONS.includes(extension)) {
    return '请选择 MP4、MOV、WebM 或 M4V 视频文件'
  }
  if (file.size === 0) return '视频文件为空，请重新选择'
  return null
}

export function validateAudioFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!ACCEPTED_AUDIO_EXTENSIONS.includes(extension)) return '请选择 MP3、AAC 或 WAV 音频文件'
  if (file.size === 0) return '音频文件为空，请重新选择'
  return null
}

export function calculateOutputDimensions(width: number, height: number, preset: ResolutionPreset) {
  if (preset === 'original') return makeEvenDimensions(width, height)
  const targetHeight = resolutionHeights[preset]
  if (height <= targetHeight) return makeEvenDimensions(width, height)
  return makeEvenDimensions(width * (targetHeight / height), targetHeight)
}

function makeEvenDimensions(width: number, height: number) {
  return {
    width: Math.max(2, Math.round(width / 2) * 2),
    height: Math.max(2, Math.round(height / 2) * 2),
  }
}

export function calculateOutputDuration(duration: number, settings: ConversionSettings): number {
  if (!duration) return 0
  if (settings.mode === 'speed') return duration / Math.max(1, settings.speed)
  return calculateFrameCount(duration, settings) / settings.fps
}

export function calculateFrameCount(duration: number, settings: ConversionSettings): number {
  if (!duration) return 0
  if (settings.mode === 'speed') return Math.max(1, Math.ceil((duration * settings.fps) / settings.speed))
  return Math.max(1, Math.ceil(duration / Math.max(0.1, settings.interval)))
}

export function calculateBitrate(width: number, height: number, fps: number, quality: QualityPreset): number {
  return Math.round(Math.max(1_000_000, Math.min(45_000_000, width * height * fps * qualityFactors[quality])))
}

export function estimateOutputBytes(info: VideoInfo, settings: ConversionSettings): number {
  const { width, height } = calculateOutputDimensions(info.width, info.height, settings.resolution)
  const duration = calculateOutputDuration(info.duration, settings)
  return (calculateBitrate(width, height, settings.fps, settings.quality) * duration) / 8
}

export function frameSourceInterval(settings: ConversionSettings): number {
  return settings.mode === 'speed' ? settings.speed / settings.fps : settings.interval
}

export function browserCapabilities() {
  return {
    webCodecs: typeof VideoDecoder !== 'undefined' && typeof VideoEncoder !== 'undefined',
    worker: typeof Worker !== 'undefined',
    offscreenCanvas: typeof OffscreenCanvas !== 'undefined',
    fileSystemAccess: 'showSaveFilePicker' in window,
    crossOriginIsolated: window.crossOriginIsolated,
  }
}
