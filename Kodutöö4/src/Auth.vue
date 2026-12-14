<script setup>
import { ref } from 'vue'
import { useApi } from './api'
// Mõlemad lehed kasutavad sama vormi. Ruuter määrab signup kaudu, millisele API aadressile andmed saata.
const props = defineProps({ signup: Boolean })
const email = ref('')
const password = ref('')
const { request, error, busy, router } = useApi()

async function submit() {
  const result = await request(props.signup ? 'signup' : 'login', 'POST',
    { email: email.value, password: password.value })
  if (result) router.replace('/')
}
</script>

<template>
  <main>
    <!-- v-model seob väljad Vue muutujatega. @submit.prevent käivitab submit-funktsiooni lehte uuesti laadimata. -->
    <form @submit.prevent="submit">
      <label>Email <input type="email" placeholder="Email" v-model.trim="email" autocomplete="email" required></label>
      <label>Password <input type="password" placeholder="Password" v-model="password"
        :autocomplete="signup ? 'new-password' : 'current-password'" required></label>
      <p role="alert" v-if="error">{{ error }}</p>
      <div class="actions">
        <button :disabled="busy">{{ signup ? 'Signup' : 'Login' }}</button>
        <template v-if="!signup">
          Or <button type="button" @click="router.push('/signup')">Signup</button>
        </template>
      </div>
    </form>
  </main>
</template>
