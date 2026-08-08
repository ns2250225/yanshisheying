/// <reference lib="webworker" />

import { createFile, DataStream, Endianness, type MP4BoxBuffer, type Movie, type Sample, type VisualSampleEntry } from 'mp4box'
import { ArrayBufferTarget as Mp4Target, Muxer as Mp4Muxer } from 'mp4-muxer'
import { ArrayBufferTarget as WebMTarget, Muxer as WebMMuxer } from 'webm-muxer'
import type {
  ConversionProgress,
  WorkerConversionOptions,
  WorkerIncomingMessage,
  WorkerOutgoingMessage,
} from '@/types/video'
import { calculateBitrate, calculateOutputDimensions, frameSourceInterval } from '@/utils/video'

const context: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope
let cancelled = false
let activeDecoder: VideoDecoder | null = null
let activeEncoder: VideoEncoder | null = null

context.onmessage = (event: MessageEvent<WorkerIncomingMessage>) => {
  if (event.data.type === 'cancel') {
    cancelled = true
    try {
      activeDecoder?.reset()
      activeEncoder?.reset()
    } catch {
      // Reset is best-effort during cancellation.
    }
    return
  }

  cancelled = false
  void convert(event.data.file, event.data.options).catch((error: unknown) => {
    if (cancelled) {
      post({ type: 'cancelled' })
      return
    }
    post({ type: 'error', message: error instanceof Error ? error.message : String(error) })
  })
}

async function convert(file: File, options: WorkerConversionOptions) {
  if (typeof VideoDecoder === 'undefined' || typeof VideoEncoder === 'undefined') {
    throw new Error('当前浏览器不支持 WebCodecs')
  }
  if (!/\.(mp4|mov|m4v)$/i.test(file.name)) {
    throw new Error('WebCodecs 高性能通道当前支持 MP4、MOV 和 M4V，请使用兼容模式转换此文件')
  }

  report(1, 0, options.source.duration, 0, '正在解析视频')
  const parsed = await parseVideo(file)
  checkCancelled()

  const { width, height } = calculateOutputDimensions(
    options.source.width,
    options.source.height,
    options.settings.resolution,
  )
  const outputFps = options.settings.fps
  const outputCodec = options.settings.format === 'mp4' ? await selectAvcCodec(width, height, outputFps) : await selectVpCodec(width, height, outputFps)
  const bitrate = calculateBitrate(width, height, outputFps, options.settings.quality)
  const muxer = createMuxer(options.settings.format, width, height, outputFps)
  const sourceInterval = frameSourceInterval(options.settings)
  const previewStart = options.preview?.start ?? 0
  const sourceEnd = options.preview ? previewStart + options.preview.duration : options.source.duration
  const outputDuration = Math.max(0.04, (sourceEnd - previewStart) / (options.settings.mode === 'speed' ? options.settings.speed : 1))
  const samples = parsed.samples.filter((sample) => {
    const time = sample.cts / sample.timescale
    return time >= Math.max(0, previewStart - 2) && time <= sourceEnd + 1
  })
  if (samples.length === 0) throw new Error('视频轨道中没有可处理的帧')

  let encodedFrames = 0
  let lastSelectedSourceTime = -Infinity
  let decodeError: Error | null = null
  let firstDecodedFrameChecked = false
  let previousFrame: VideoFrame | null = null
  let pendingBlend: { previous: VideoFrame | null; current: VideoFrame; sourceTime: number } | null = null
  const canvas = new OffscreenCanvas(width, height)
  const canvasContext = canvas.getContext('2d', { alpha: false, desynchronized: true })
  if (!canvasContext) throw new Error('无法创建离屏画布')
  const encoder = new VideoEncoder({
    output: (chunk, metadata) => muxer.addVideoChunk(chunk, metadata),
    error: (error) => {
      decodeError = error
    },
  })
  activeEncoder = encoder
  encoder.configure({
    codec: outputCodec,
    width,
    height,
    bitrate,
    framerate: outputFps,
    latencyMode: 'quality',
    bitrateMode: 'variable',
    avc: options.settings.format === 'mp4' ? { format: 'avc' } : undefined,
  })

  const encodeCanvasFrame = (sourceTime: number) => {
    const timestamp = Math.round((encodedFrames / outputFps) * 1_000_000)
    const outputFrame = new VideoFrame(canvas, {
      timestamp,
      duration: Math.round(1_000_000 / outputFps),
    })
    const keyFrame = encodedFrames % Math.max(outputFps * 2, 1) === 0
    encoder.encode(outputFrame, { keyFrame })
    outputFrame.close()
    encodedFrames += 1
    const processed = Math.min(sourceEnd, Math.max(previewStart, sourceTime))
    const percent = 8 + ((processed - previewStart) / Math.max(0.01, sourceEnd - previewStart)) * 87
    report(percent, processed, sourceEnd, 0, options.preview ? '正在生成预览' : '正在抽帧并编码')
  }

  const drawFrame = (frame: VideoFrame, alpha = 1) => {
    canvasContext.globalAlpha = alpha
    canvasContext.drawImage(frame, 0, 0, width, height)
    canvasContext.globalAlpha = 1
  }

  const encodeBlendedFrame = (previous: VideoFrame | null, current: VideoFrame, next: VideoFrame, sourceTime: number) => {
    canvasContext.clearRect(0, 0, width, height)
    const count = previous ? 3 : 2
    if (previous) drawFrame(previous, 1 / count)
    drawFrame(current, 1 / count)
    drawFrame(next, 1 / count)
    encodeCanvasFrame(sourceTime)
  }

  const decoder = new VideoDecoder({
    output: (frame) => {
      try {
        if (cancelled) return
        if (!firstDecodedFrameChecked) {
          firstDecodedFrameChecked = true
          if (looksLikeFlatDecodedFrame(frame)) {
            decodeError = new Error('首帧解码结果疑似纯色/黑帧，浏览器可能无法正确解码该视频')
            return
          }
        }
        const sourceTime = frame.timestamp / 1_000_000
        if (sourceTime + 0.0005 < previewStart || sourceTime > sourceEnd) return

        if (pendingBlend) {
          encodeBlendedFrame(pendingBlend.previous, pendingBlend.current, frame, pendingBlend.sourceTime)
          pendingBlend.previous?.close()
          pendingBlend.current.close()
          pendingBlend = null
        }

        if (sourceTime - lastSelectedSourceTime + 0.0005 >= sourceInterval) {
          lastSelectedSourceTime = sourceTime
          if (options.settings.mode === 'interval' && options.settings.frameBlend) {
            pendingBlend = {
              previous: previousFrame?.clone() ?? null,
              current: frame.clone(),
              sourceTime,
            }
          } else {
            canvasContext.clearRect(0, 0, width, height)
            drawFrame(frame)
            encodeCanvasFrame(sourceTime)
          }
        }

        previousFrame?.close()
        previousFrame = frame.clone()
      } finally {
        frame.close()
      }
    },
    error: (error) => {
      decodeError = error
    },
  })
  activeDecoder = decoder
  decoder.configure({
    codec: parsed.codec,
    codedWidth: parsed.width,
    codedHeight: parsed.height,
    description: parsed.description,
    optimizeForLatency: true,
  })

  try {
    let firstDecoded = false
    for (const sample of samples) {
      checkCancelled()
      if (!firstDecoded && !sample.is_sync) continue
      firstDecoded = true
      const data = sample.data
      if (!data) continue
      while (decoder.decodeQueueSize > 12 || encoder.encodeQueueSize > 8) {
        checkCancelled()
        await delay(2)
      }
      decoder.decode(
        new EncodedVideoChunk({
          type: sample.is_sync ? 'key' : 'delta',
          timestamp: Math.round((sample.cts / sample.timescale) * 1_000_000),
          duration: Math.max(1, Math.round((sample.duration / sample.timescale) * 1_000_000)),
          data,
        }),
      )
    }

    await decoder.flush()
    checkCancelled()
    if (decodeError) throw decodeError
    const finalBlend = pendingBlend as { previous: VideoFrame | null; current: VideoFrame; sourceTime: number } | null
    if (finalBlend !== null) {
      canvasContext.clearRect(0, 0, width, height)
      if (finalBlend.previous) drawFrame(finalBlend.previous, 0.5)
      drawFrame(finalBlend.current, finalBlend.previous ? 0.5 : 1)
      encodeCanvasFrame(finalBlend.sourceTime)
      finalBlend.previous?.close()
      finalBlend.current.close()
      pendingBlend = null
    }
    const finalPreviousFrame = previousFrame as VideoFrame | null
    if (finalPreviousFrame !== null) finalPreviousFrame.close()
    previousFrame = null
    if (decodeError) throw decodeError
    if (encodedFrames === 0) throw new Error('没有抽取到可编码的视频帧')
    report(96, sourceEnd, sourceEnd, 0, '正在封装视频')
    await encoder.flush()
    checkCancelled()
    muxer.finalize()
    const buffer = muxer.target.buffer
    const mimeType = options.settings.format === 'mp4' ? 'video/mp4' : 'video/webm'
    post(
      {
        type: 'complete',
        buffer,
        mimeType,
        duration: encodedFrames / outputFps || outputDuration,
      },
      [buffer],
    )
  } finally {
    if (decoder.state !== 'closed') decoder.close()
    if (encoder.state !== 'closed') encoder.close()
    activeDecoder = null
    activeEncoder = null
    parsed.samples.length = 0
  }
}

type MediaMuxer =
  | Mp4Muxer<Mp4Target>
  | WebMMuxer<WebMTarget>

function createMuxer(format: 'mp4' | 'webm', width: number, height: number, fps: number): MediaMuxer {
  if (format === 'mp4') {
    return new Mp4Muxer({
      target: new Mp4Target(),
      video: { codec: 'avc', width, height, frameRate: fps },
      fastStart: 'fragmented',
      firstTimestampBehavior: 'strict',
      minFragmentDuration: 2,
    })
  }
  return new WebMMuxer({
    target: new WebMTarget(),
    video: { codec: 'V_VP9', width, height, frameRate: fps },
    firstTimestampBehavior: 'strict',
  })
}

async function selectAvcCodec(width: number, height: number, fps: number) {
  const candidates = ['avc1.640033', 'avc1.4d0033', 'avc1.42E01F']
  for (const codec of candidates) {
    const support = await VideoEncoder.isConfigSupported({ codec, width, height, framerate: fps, bitrate: 5_000_000 })
    if (support.supported) return codec
  }
  throw new Error('浏览器没有可用的 H.264 编码器')
}

async function selectVpCodec(width: number, height: number, fps: number) {
  const candidates = ['vp09.00.41.08', 'vp09.00.31.08', 'vp8']
  for (const codec of candidates) {
    const support = await VideoEncoder.isConfigSupported({ codec, width, height, framerate: fps, bitrate: 5_000_000 })
    if (support.supported) return codec
  }
  throw new Error('浏览器没有可用的 WebM 编码器')
}

interface ParsedVideo {
  codec: string
  width: number
  height: number
  description?: AllowSharedBufferSource
  samples: Sample[]
}

function parseVideo(file: File): Promise<ParsedVideo> {
  return new Promise((resolve, reject) => {
    const mp4box = createFile()
    let movie: Movie | null = null
    let videoTrackId = 0
    const samples: Sample[] = []
    let offset = 0
    const chunkSize = 8 * 1024 * 1024

    mp4box.onReady = (info) => {
      movie = info
      const track = info.videoTracks[0]
      if (!track) {
        reject(new Error('未找到视频轨道'))
        return
      }
      videoTrackId = track.id
      mp4box.setExtractionOptions(track.id, null, { nbSamples: 100 })
      mp4box.start()
    }
    mp4box.onSamples = (id, _user, nextSamples) => {
      if (id === videoTrackId) samples.push(...nextSamples)
    }
    mp4box.onError = (_module, message) => reject(new Error(message))

    const read = async () => {
      try {
        while (offset < file.size) {
          checkCancelled()
          const end = Math.min(file.size, offset + chunkSize)
          const buffer = (await file.slice(offset, end).arrayBuffer()) as MP4BoxBuffer
          buffer.fileStart = offset
          offset = end
          mp4box.appendBuffer(buffer, offset >= file.size)
          report(Math.min(7, (offset / file.size) * 7), 0, file.size, 0, '正在流式解析视频')
          await delay(0)
        }
        mp4box.flush()
        if (!movie) throw new Error('无法解析 MP4 视频')
        const track = movie.videoTracks[0]
        if (!track) throw new Error('未找到视频轨道')
        const trak = mp4box.getTrackById(track.id)
        const entry = trak.mdia.minf.stbl.stsd.entries[0] as VisualSampleEntry | undefined
        if (!entry) throw new Error('无法读取视频编码配置')
        const description = extractDescription(entry)
        resolve({
          codec: track.codec,
          width: track.video?.width || track.track_width,
          height: track.video?.height || track.track_height,
          description,
          samples,
        })
      } catch (error) {
        reject(error)
      }
    }
    void read()
  })
}

function extractDescription(entry: VisualSampleEntry): Uint8Array | undefined {
  const config = entry.avcC ?? entry.hvcC ?? entry.vpcC ?? entry.av1C
  if (!config) return undefined
  const stream = new DataStream(undefined, 0, Endianness.BIG_ENDIAN)
  config.write(stream as never)
  return new Uint8Array(stream.buffer, 8)
}

function looksLikeFlatDecodedFrame(frame: VideoFrame): boolean {
  const width = 16
  const height = 16
  const probe = new OffscreenCanvas(width, height)
  const probeContext = probe.getContext('2d', { willReadFrequently: true })
  if (!probeContext) return false
  probeContext.drawImage(frame, 0, 0, width, height)
  const pixels = probeContext.getImageData(0, 0, width, height).data
  let sum = 0
  let min = 255
  let max = 0
  let nonZero = 0
  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index] ?? 0
    const green = pixels[index + 1] ?? 0
    const blue = pixels[index + 2] ?? 0
    const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722
    sum += luminance
    min = Math.min(min, luminance)
    max = Math.max(max, luminance)
    if (luminance > 8) nonZero += 1
  }
  const average = sum / (pixels.length / 4)
  // 检查「全黑/几乎纯色」而非把真实夜景误判为失败：同时满足低亮度、极低对比度和大部分像素接近黑色。
  const isFlatBlack = average < 4 && max - min < 8 && nonZero < pixels.length / 16
  if (isFlatBlack) return true
  return false
}

function report(percent: number, processedSeconds: number, totalSeconds: number, estimatedRemaining: number, stage: string) {
  const progress: ConversionProgress = {
    percent: Math.max(0, Math.min(100, percent)),
    processedSeconds,
    totalSeconds,
    estimatedRemaining,
    stage,
  }
  post({ type: 'progress', progress })
}

function post(message: WorkerOutgoingMessage, transfer: Transferable[] = []) {
  context.postMessage(message, transfer)
}

function checkCancelled() {
  if (cancelled) throw new DOMException('转换已取消', 'AbortError')
}

function delay(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds))
}
