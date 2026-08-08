export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / 1024 ** index
  return `${value >= 100 || index === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`
}

export function formatDuration(seconds: number, compact = false): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0
  const rounded = Math.round(seconds)
  const hours = Math.floor(rounded / 3600)
  const minutes = Math.floor((rounded % 3600) / 60)
  const secs = rounded % 60

  if (compact && hours === 0) return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  return [hours, minutes, secs].map((value) => value.toString().padStart(2, '0')).join(':')
}

export function formatRemaining(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '不到 1 分钟'
  if (seconds < 60) return `${Math.ceil(seconds)} 秒`
  const minutes = Math.ceil(seconds / 60)
  if (minutes < 60) return `${minutes} 分钟`
  return `${Math.floor(minutes / 60)} 小时 ${minutes % 60} 分钟`
}

export function outputFileName(inputName: string, extension: string, preview = false): string {
  const base = inputName.replace(/\.[^.]+$/, '')
  return `${base}-${preview ? 'preview' : 'timelapse'}.${extension}`
}
