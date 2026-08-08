import { describe, expect, it } from 'vitest'
import type { ConversionSettings } from '@/types/video'
import {
  calculateOutputDimensions,
  calculateOutputDuration,
  calculateFrameCount,
  frameSourceInterval,
} from './video'

const settings: ConversionSettings = {
  mode: 'speed',
  speed: 30,
  interval: 1,
  resolution: '1080p',
  fps: 30,
  quality: 'high',
  format: 'mp4',
  audioMode: 'mute',
  frameBlend: false,
}

describe('video calculations', () => {
  it('calculates speed output duration and frames', () => {
    expect(calculateOutputDuration(3600, settings)).toBe(120)
    expect(calculateFrameCount(3600, settings)).toBe(3600)
    expect(frameSourceInterval(settings)).toBe(1)
  })

  it('calculates interval output duration and frames', () => {
    const intervalSettings = { ...settings, mode: 'interval' as const, interval: 2 }
    expect(calculateFrameCount(3600, intervalSettings)).toBe(1800)
    expect(calculateOutputDuration(3600, intervalSettings)).toBe(60)
    expect(frameSourceInterval(intervalSettings)).toBe(2)
  })

  it('preserves aspect ratio and avoids upscaling', () => {
    expect(calculateOutputDimensions(3840, 2160, '1080p')).toEqual({ width: 1920, height: 1080 })
    expect(calculateOutputDimensions(1280, 720, '4k')).toEqual({ width: 1280, height: 720 })
  })
})
