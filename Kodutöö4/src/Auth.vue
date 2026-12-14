<script setup>
import { ref } from 'vue'
import { useApi } from './api'
// Mõlemad lehed kasutavad sama vormi. Ruuter määrab signup kaudu, millisele API aadressile andmed saata.
const props = defineProps({ signup: Boolean })
// Skriptis loeme ref-muutuja väärtust .value kaudu. Mallis teeb Vue selle sammu ise.
const email = ref('')
const password = ref('')
const { request, error, busy, router } = useApi()

async function submit() {
  const result = await request(props.signup ? 'signup' : 'login', 'POST',
    { email: email.value, password: password.value })
  // Edu korral asendab replace vormi brauseri ajaloos avalehega. Vea korral jääb vorm nähtavaks.
  if (result) router.replace('/')
}
</script>

<template>
  <main>
    <!-- v-model seob väljad Vue muutujatega. @submit.prevent käivitab submit-funktsiooni lehte uuesti laadimata. -->
    <form @submit.prevent="submit">
      <!-- trim eemaldab aadressi ümbert tühikud. Parooli puhul võivad tühikud olla parooli osa. -->
      <label>Email <input type="email" placeholder="Email" v-model.trim="email" autocomplete="email" required></label>
      <label>Password <input type="password" placeholder="Password" v-model="password"
        :autocomplete="signup ? 'new-password' : 'current-password'" required></label>
      <!-- v-if lisab teate lehele ainult vea korral. roll alert aitab ekraanilugejal seda märgata. -->
      <p role="alert" v-if="error">{{ error }}</p>
      <div class="actions">
        <button :disabled="busy">{{ signup ? 'Signup' : 'Login' }}</button>
        <!-- Registreerumise nupp viib teisele lehele. type="button" takistab sellel sisselogimisvormi saatmist. -->
        <template v-if="!signup">
          Or <button type="button" @click="router.push('/signup')">Signup</button>
        </template>
      </div>
    </form>
  </main>
</template>
