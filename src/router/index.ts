import { createRouter, createWebHashHistory } from 'vue-router'
import { routes, handleHotUpdate } from 'vue-router/auto-routes'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      redirect: '/templates',
    },
    ...routes,
  ],
})

if (import.meta.hot) {
  handleHotUpdate(router)
}

export default router
