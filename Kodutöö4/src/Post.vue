<script setup>
import { ref, onMounted } from 'vue'
import { useApi } from './api'
const { request, error, busy, router } = useApi()
const props = defineProps({ id: String })
// ID puudumisel lisame uue postituse. ID olemasolul kasutame konkreetse postituse aadressi.
const path = props.id ? 'posts/' + props.id : 'posts'
const body = ref('')
const ready = ref(!props.id)

// Muutmisel hoiame vormi lukus, kuni olemasolev tekst on serverist saabunud. Uus vorm on kohe valmis.
onMounted(async () => {
  if (!props.id) return
  const post = await request(path)
  if (post) {
    body.value = post.body
    ready.value = true
  }
})
// POST lisab ja PUT uuendab. Eduka salvestamise järel laadib avaleht värske loendi.
async function save() {
  if (await request(path, props.id ? 'PUT' : 'POST', { body: body.value })) router.push('/')
}
async function remove() {
  if (await request(path, 'DELETE')) router.push('/')
}
</script>

<template>
  <main>
    <form @submit.prevent="save">
      <h1>{{ id ? 'A Post' : 'Add Post' }}</h1>
      <label>Body <textarea rows="1" v-model="body" placeholder="body" required :disabled="!ready"></textarea></label>
      <p role="alert" v-if="error">{{ error }}</p>
      <div class="actions">
        <button :disabled="busy || !ready || !body.trim()">{{ id ? 'Update' : 'Add' }}</button>
        <button v-if="id" type="button" @click="remove" :disabled="busy || !ready">Delete</button>
      </div>
    </form>
  </main>
</template>
