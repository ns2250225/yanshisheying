import { createRouter, createWebHistory } from 'vue-router'
import Home from '@/views/Home.vue'
import Editor from '@/views/Editor.vue'
import Converting from '@/views/Converting.vue'
import Result from '@/views/Result.vue'
import { useProjectStore } from '@/stores/project'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: Home },
    { path: '/editor', name: 'editor', component: Editor, meta: { needsFile: true } },
    { path: '/converting', name: 'converting', component: Converting, meta: { needsFile: true } },
    { path: '/result', name: 'result', component: Result, meta: { needsResult: true } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to) => {
  const store = useProjectStore()
  if (to.meta.needsFile && !store.file) return '/'
  if (to.meta.needsResult && !store.result) return store.file ? '/editor' : '/'
})

export default router
