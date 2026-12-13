import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import Auth from './Auth.vue'
import Home from './Home.vue'
import Post from './Post.vue'
import App from './App.vue'
import './style.css'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Home },
    { path: '/login', component: Auth },
    { path: '/signup', component: Auth, props: { signup: true } },
    { path: '/contacts', component: () => import('./Contacts.vue') },
    { path: '/add', component: Post },
    { path: '/posts/:id', component: Post, props: true },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})
router.beforeEach(async to => {
  if (['/login', '/signup', '/contacts'].includes(to.path)) return true
  try {
    if ((await fetch('/api/session')).ok) return true
  } catch {}
  return '/login'
})
createApp(App).use(router).mount('#app')
