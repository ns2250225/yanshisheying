# TimeLapse Studio

> 纯前端、完全本地运行的视频转延时摄影工具

TimeLapse Studio 可以把普通视频快速转换成延时摄影效果。所有处理都在浏览器本地完成，视频不会上传到服务器，适合摄影爱好者、Vlog 创作者、自媒体以及工程记录场景。

## 产品特点

- 无需安装软件，打开浏览器即可使用
- 视频全程本地处理，保护隐私
- 支持超长视频流式处理，降低内存占用
- 支持倍速延时与按时间抽帧
- 支持输出分辨率、帧率、质量与格式配置
- 支持静音、删除音频、保留并加速音频、替换背景音乐
- 支持中间 10 秒快速预览
- 支持抽帧模式帧混合，减少运动卡顿并产生自然拖影
- 解码首帧黑帧/纯色检测，提前识别 HEVC、AV1 等浏览器画面解码失败
- 支持转换进度显示与取消
- 支持 WebCodecs 高性能通道，不支持时自动降级到 FFmpeg.wasm

## 技术栈

| 模块 | 技术 |
|------|------|
| 前端框架 | Vue 3 |
| 构建工具 | Vite |
| 语言 | TypeScript |
| UI | Tailwind CSS |
| 状态管理 | Pinia |
| 路由 | Vue Router |
| 视频解析 | MP4Box.js |
| 高性能编解码 | WebCodecs |
| 输出封装 | MP4 Muxer / WebM Muxer |
| 兼容方案 | FFmpeg.wasm |
| 后台处理 | Web Worker |
| 本地缓存 | IndexedDB |

## 功能列表

### 上传与解析

- 支持 `MP4` / `MOV` / `WebM` / `M4V`
- 支持点击上传与拖拽上传
- 自动读取文件名、大小、时长、分辨率、FPS、编码格式与音频信息

### 延时模式

#### 1. 倍速模式

支持：

- `2×`
- `5×`
- `10×`
- `20×`
- `30×`
- `60×`
- `120×`
- 自定义倍速

会实时显示预计输出时长。

#### 2. 时间抽帧模式

例如：

- 每 `0.5` 秒抽 1 帧
- 每 `1` 秒抽 1 帧
- 每 `2` 秒抽 1 帧
- 每 `5` 秒抽 1 帧
- 每 `10` 秒抽 1 帧
- 每 `30` 秒抽 1 帧
- 每 `60` 秒抽 1 帧

会实时显示预计抽取帧数与输出时长。

### 输出设置

- 分辨率：原尺寸 / 4K / 1440P / 1080P / 720P / 480P
- 帧率：24 / 25 / 30 / 50 / 60
- 质量：标准 / 高 / 极高
- 格式：MP4 / WebM

### 音频处理

- 静音（默认）
- 保留并同步加速
- 删除音频
- 替换背景音乐

背景音乐支持：

- `MP3`
- `AAC`
- `WAV`
- `M4A`

并支持自动裁剪到输出视频时长。

### 预览、转换与下载

- 截取视频中间约 10 秒生成延时预览
- 显示转换进度、已处理时长、预计剩余时间
- 支持取消转换
- 转换完成后可预览结果并下载
- 支持重新转换

## 页面说明

### 首页

- Logo 与简介
- 拖拽上传区域
- 选择视频按钮
- 隐私提示：视频不会上传服务器

### 编辑页

- 左侧视频预览与视频信息
- 右侧延时模式、输出设置、音频设置
- 实时预计输出时长、帧数与体积
- 生成预览与开始转换

### 转换页

- 圆形进度与百分比
- 当前处理阶段
- 已处理时长与预计剩余时间
- 取消转换

### 完成页

- 结果预览
- 输出时长、大小、格式
- 下载视频
- 重新转换

## 技术架构

```text
Vue3
  ↓
Video Upload
  ↓
MP4Box.js
  ↓
VideoDecoder (WebCodecs)
  ↓
Frame Sampling
  ↓
VideoEncoder (WebCodecs)
  ↓
MP4 / WebM Muxer
  ↓
Blob
  ↓
Download
```

当浏览器不支持 WebCodecs 时：

```text
FFmpeg.wasm
  ↓
兼容转换
```

## 项目结构

```text
src/
├── assets/
├── components/
│   ├── AppHeader.vue
│   ├── OutputSettings.vue
│   ├── SpeedSelector.vue
│   ├── UploadPanel.vue
│   ├── VideoInfoCard.vue
│   └── VideoPreview.vue
├── composables/
│   ├── useTimeLapse.ts
│   ├── useVideoInfo.ts
│   └── useWorker.ts
├── services/
│   ├── ffmpeg.ts
│   └── idb.ts
├── stores/
│   └── project.ts
├── types/
│   └── video.ts
├── utils/
│   ├── errors.ts
│   ├── format.ts
│   └── video.ts
├── views/
│   ├── Home.vue
│   ├── Editor.vue
│   ├── Converting.vue
│   └── Result.vue
├── workers/
│   └── timelapse.worker.ts
├── App.vue
├── main.ts
└── router/
    └── index.ts
```

## 快速开始

### 环境要求

- Node.js 20+
- npm 10+

### 安装依赖

项目已配置国内 npm 源（`.npmrc`）：

```bash
npm install
```

如需手动指定源：

```bash
npm install --registry=https://registry.npmmirror.com
```

### 启动开发环境

```bash
npm run dev
```

默认地址：

```text
http://127.0.0.1:5173
```

### 类型检查

```bash
npm run typecheck
```

### 单元测试

```bash
npm test
```

### 生产构建

```bash
npm run build
```

### 本地预览构建结果

```bash
npm run preview
```

## 浏览器兼容性

优先支持：

- Chrome
- Edge
- 支持 WebCodecs 的 Safari

Firefox 或不支持 WebCodecs 的浏览器会自动降级到 FFmpeg.wasm 兼容模式。

## 隐私说明

- 视频不会上传服务器
- 不保存用户视频数据
- 所有解析、抽帧、编码、封装均在本地浏览器完成
- 首次加载后可离线完成视频处理（页面资源已加载的前提下）

## 注意事项

1. 超大视频会依赖浏览器内存与磁盘能力，建议优先使用 Chrome / Edge。
2. WebCodecs 高性能通道当前优先支持 MP4 / MOV / M4V；其他格式会走兼容模式。
3. 保留音频并加速时，会按倍速对音频做时间伸缩处理。
4. 替换背景音乐时，音乐长度会自动裁剪到输出视频时长。
5. FFmpeg.wasm 体积较大，仅在兼容模式时按需加载。

## 开发脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 类型检查并打包生产版本 |
| `npm run preview` | 预览生产构建 |
| `npm run typecheck` | 仅执行 TypeScript 检查 |
| `npm test` | 运行单元测试 |

## 版本范围（V1.0）

当前已实现：

- 视频上传与信息解析
- 倍速延时与时间抽帧
- 输出分辨率 / FPS / 质量 / 格式配置
- 静音、删除、保留并加速、替换背景音乐
- 中间预览
- 转换进度与取消
- 结果预览与下载
- WebCodecs + FFmpeg.wasm 双通道
- 完全本地处理

## 许可证

本项目仅供学习与演示使用。如需二次分发或商用，请自行确认相关依赖许可证。
