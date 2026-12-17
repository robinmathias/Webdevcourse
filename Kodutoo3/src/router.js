import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import SignupView from './views/SignupView.vue'

export default createRouter({
  // Aadressi # järel olev osa määrab vaate, nii et serverilt küsitakse ikka sama HTML-faili.
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: HomeView },
    { path: '/signup', component: SignupView }
  ]
})
