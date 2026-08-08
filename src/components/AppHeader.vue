<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useProjectStore } from '@/stores/project'

const store = useProjectStore()
const router = useRouter()

function goHome() {
  if (store.isConverting) return
  if (store.file) store.resetProject()
  void router.push('/')
}
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-white/[0.07] bg-[#060b14]/80 backdrop-blur-xl">
    <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
      <button class="group flex items-center gap-3" :disabled="store.isConverting" @click="goHome">
        <span class="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-cyan-300 to-indigo-500 shadow-lg shadow-cyan-500/20">
          <svg viewBox="0 0 24 24" class="h-5 w-5 fill-none stroke-slate-950" stroke-width="2.3">
            <path d="M7 4v16M17 4v16M4 8h16M4 16h16" />
          </svg>
        </span>
        <span class="text-left">
          <span class="block text-sm font-bold tracking-wide text-white sm:text-base">TimeLapse Studio</span>
          <span class="hidden text-[10px] uppercase tracking-[0.22em] text-slate-500 sm:block">Local video lab</span>
        </span>
      </button>
      <div class="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
        <span class="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7]" />
        本地处理 · 永不上传
      </div>
    </div>
  </header>
</template>
