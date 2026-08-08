export type TimeLapseMode = 'speed' | 'interval'
export type OutputFormat = 'mp4' | 'webm'
export type ResolutionPreset = 'original' | '4k' | '1440p' | '1080p' | '720p' | '480p'
export type QualityPreset = 'standard' | 'high' | 'ultra'
export type AudioMode = 'mute' | 'keep' | 'remove' | 'replace'
export type ProcessingEngine = 'webcodecs' | 'ffmpeg'

export interface VideoInfo {
  name: string
  size: number
  duration: number
  width: number
  height: number
  fps: number
  codec: string
  container: string
  hasAudio: boolean
}

export interface ConversionSettings {
  mode: TimeLapseMode
  speed: number
  interval: number
  resolution: ResolutionPreset
  fps: 24 | 25 | 30 | 50 | 60
  quality: QualityPreset
  format: OutputFormat
  audioMode: AudioMode
  /** 在时间抽帧模式下，将抽取帧与相邻源帧平均，形成自然拖影。 */
  frameBlend: boolean
}

export interface ConversionProgress {
  percent: number
  processedSeconds: number
  totalSeconds: number
  estimatedRemaining: number
  stage: string
}

export interface ConversionResult {
  blob: Blob
  url: string
  name: string
  duration: number
  size: number
  format: OutputFormat
  engine: ProcessingEngine
}

export interface WorkerConversionOptions {
  settings: ConversionSettings
  source: Pick<VideoInfo, 'duration' | 'width' | 'height' | 'fps' | 'codec'>
  preview?: {
    start: number
    duration: number
  }
}

export interface WorkerStartMessage {
  type: 'start'
  file: File
  options: WorkerConversionOptions
}

export interface WorkerCancelMessage {
  type: 'cancel'
}

export type WorkerIncomingMessage = WorkerStartMessage | WorkerCancelMessage

export type WorkerOutgoingMessage =
  | { type: 'progress'; progress: ConversionProgress }
  | { type: 'complete'; buffer: ArrayBuffer; mimeType: string; duration: number }
  | { type: 'error'; message: string }
  | { type: 'cancelled' }
