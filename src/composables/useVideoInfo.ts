import { createFile, type MP4BoxBuffer, type Movie } from 'mp4box'
import type { VideoInfo } from '@/types/video'

const MP4_EXTENSIONS = new Set(['mp4', 'mov', 'm4v'])

export function useVideoInfo() {
  async function readVideoInfo(file: File): Promise<VideoInfo> {
    const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
    const metadata = await readMediaElementMetadata(file)

    if (!MP4_EXTENSIONS.has(extension)) {
      return {
        name: file.name,
        size: file.size,
        duration: metadata.duration,
        width: metadata.width,
        height: metadata.height,
        fps: 30,
        codec: extension === 'webm' ? 'WebM（浏览器解析）' : '浏览器支持的编码',
        container: extension.toUpperCase(),
        hasAudio: true,
      }
    }

    try {
      const movie = await parseMp4Metadata(file)
      const videoTrack = movie.videoTracks[0]
      if (!videoTrack) throw new Error('未找到视频轨道')
      const duration = movie.duration / movie.timescale
      const trackDuration = videoTrack.samples_duration / videoTrack.timescale
      const fps = trackDuration > 0 ? videoTrack.nb_samples / trackDuration : 30

      return {
        name: file.name,
        size: file.size,
        duration: Number.isFinite(duration) && duration > 0 ? duration : metadata.duration,
        width: videoTrack.video?.width || videoTrack.track_width || metadata.width,
        height: videoTrack.video?.height || videoTrack.track_height || metadata.height,
        fps: Number.isFinite(fps) && fps > 0 ? Number(fps.toFixed(2)) : 30,
        codec: videoTrack.codec || '未知',
        container: movie.brands[0]?.toUpperCase() || extension.toUpperCase(),
        hasAudio: movie.audioTracks.length > 0,
      }
    } catch {
      return {
        name: file.name,
        size: file.size,
        duration: metadata.duration,
        width: metadata.width,
        height: metadata.height,
        fps: 30,
        codec: '浏览器支持的编码',
        container: extension.toUpperCase(),
        hasAudio: true,
      }
    }
  }

  return { readVideoInfo }
}

function readMediaElementMetadata(file: File): Promise<{ duration: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    const url = URL.createObjectURL(file)
    const clean = () => {
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
    }
    video.preload = 'metadata'
    video.muted = true
    video.onloadedmetadata = () => {
      const data = { duration: video.duration, width: video.videoWidth, height: video.videoHeight }
      clean()
      resolve(data)
    }
    video.onerror = () => {
      clean()
      reject(new Error('无法读取视频信息，文件可能已损坏或编码不受支持'))
    }
    video.src = url
  })
}

function parseMp4Metadata(file: File): Promise<Movie> {
  return new Promise((resolve, reject) => {
    const mp4box = createFile()
    let offset = 0
    const chunkSize = 4 * 1024 * 1024

    mp4box.onReady = (movie) => {
      mp4box.stop()
      resolve(movie)
    }
    mp4box.onError = (_module, message) => reject(new Error(message))

    const readNext = async () => {
      try {
        while (offset < file.size) {
          const end = Math.min(file.size, offset + chunkSize)
          const buffer = (await file.slice(offset, end).arrayBuffer()) as MP4BoxBuffer
          buffer.fileStart = offset
          offset = end
          mp4box.appendBuffer(buffer, offset >= file.size)
          if (mp4box.readySent) return
          await new Promise((continueReading) => setTimeout(continueReading, 0))
        }
        mp4box.flush()
        if (!mp4box.readySent) reject(new Error('无法解析视频容器'))
      } catch (error) {
        reject(error)
      }
    }

    void readNext()
  })
}
