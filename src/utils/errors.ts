export function friendlyError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  const lower = message.toLowerCase()

  if (lower.includes('memory') || lower.includes('allocation')) {
    return '内存不足，请关闭其他页面或降低输出分辨率后重试'
  }
  if (lower.includes('codec') || lower.includes('decode')) {
    return '浏览器无法解码此视频，请尝试使用 MP4/H.264 视频或兼容模式'
  }
  if (lower.includes('encode')) {
    return '视频编码失败，请降低分辨率或 FPS 后重试'
  }
  if (lower.includes('cancel') || lower.includes('abort')) return '转换已取消'
  if (lower.includes('invalid') || lower.includes('corrupt')) return '视频文件可能已损坏，无法继续处理'
  return message || '转换失败，请尝试降低输出分辨率后重试'
}
