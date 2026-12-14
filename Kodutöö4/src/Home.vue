<script setup>
import { ref, onMounted } from 'vue'
import { useApi } from './api'
const { request, error, busy, router } = useApi()
const posts = ref([])
// Loome ühe kuupäevavormindaja, mida kasutame kõigi postituste puhul.
const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })

// Kui avaleht on ekraanil, küsime postitused serverist. Muutus posts.value sees uuendab loendit.
onMounted(async () => {
  posts.value = await request('posts') || []
})
// Enne suunamist ootame serveri vastust, mis käsib brauseril seansiküpsise kustutada.
async function logout() {
  if (await request('logout', 'POST')) router.replace('/login')
}
// Küsime kinnitust, sest kustutamine mõjutab kõiki. Tühjendame vaate alles pärast serveri edukat vastust.
async function clearPosts() {
  if (confirm('Delete all posts for everyone?') && await request('posts', 'DELETE')) posts.value = []
}
</script>

<template>
  <main class="home">
    <div class="feed">
      <button @click="logout" :disabled="busy">Logout</button>
      <p role="alert" v-if="error">{{ error }}</p>
      <!-- Tühja loendi teadet kuvame alles pärast laadimist ja ainult siis, kui päring ei andnud viga. -->
      <p v-else-if="!busy && !posts.length">No posts yet.</p>
      <!-- v-for loob iga postituse jaoks lingi. ID aitab Vuel ridu eristada ja määrab lingi sihtaadressi. -->
      <RouterLink class="post" v-for="post in posts" :key="post.id" :to="'/posts/' + post.id">
        <!-- datetime säilitab täpse ajatempliga väärtuse. Kasutaja näeb vormindatud kuupäeva. -->
        <time :datetime="post.created_at">{{ date.format(new Date(post.created_at)) }}</time>
        {{ post.body }}
      </RouterLink>
      <div class="actions">
        <button @click="router.push('/add')">Add post</button>
        <button @click="clearPosts" :disabled="busy || !posts.length">Delete all</button>
      </div>
    </div>
  </main>
</template>
