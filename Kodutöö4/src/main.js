import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import Auth from './Auth.vue'
import Home from './Home.vue'
import Post from './Post.vue'
import App from './App.vue'
import './style.css'

// Iga aadress määrab kuvatava komponendi. /signup annab Authile lipu signup ja /posts/:id annab Postile ID.
const router = createRouter({
  // History API võimaldab liikuda lehtede vahel ilma tervet HTML-dokumenti uuesti laadimata.
  history: createWebHistory(),
  routes: [
    { path: '/', component: Home },
    { path: '/login', component: Auth },
    { path: '/signup', component: Auth, props: { signup: true } },
    // Dünaamiline import laadib kontaktide komponendi alles siis, kui kasutaja seda vajab.
    { path: '/contacts', component: () => import('./Contacts.vue') },
    { path: '/add', component: Post },
    // Näiteks /posts/7 korral saab Post.vue tänu props: true seadele id väärtuseks teksti „7”.
    { path: '/posts/:id', component: Post, props: true },
    // Kui ükski eelnev tee ei sobi, suuname kasutaja avalehele.
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})
// Enne lehe vahetust kontrollime, kas sihtleht on avalik. Muudel juhtudel küsime serverilt seansi olekut.
// Kui kontroll ebaõnnestub, suuname kasutaja sisselogimislehele. API juurdepääsu kontrollib server eraldi.
router.beforeEach(async to => {
  if (['/login', '/signup', '/contacts'].includes(to.path)) return true
  try {
    if ((await fetch('/api/session')).ok) return true
  } catch {}
  return '/login'
})
// Ühendame ruuteri Vue rakendusega ja kuvame rakenduse index.html-i elemendis #app.
createApp(App).use(router).mount('#app')
