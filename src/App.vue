<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import { useProjectStore } from '@/stores/project'

const store = useProjectStore()
onMounted(() => void store.restorePreferences())
</script>

<template>
  <div class="min-h-screen text-slate-100">
    <AppHeader />
    <main>
      <RouterView />
    </main>
  </div>
</template>
