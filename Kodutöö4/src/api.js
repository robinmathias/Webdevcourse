import { ref } from 'vue'
import { useRouter } from 'vue-router'

// Iga useApi() väljakutse loob komponendile oma veateate ja laadimisoleku. Vue uuendab vaadet nende muutumisel.
export function useApi() {
  const router = useRouter()
  const error = ref('')
  const busy = ref(false)
  // Näiteks request(„posts”) küsib loendi GET-päringuga. Salvestamisel annab vorm kaasa ka meetodi ja andmed.
  async function request(path, method = 'GET', data) {
    // Päringu ajaks keelavad vormid nupud ja eelmine veateade kaob.
    busy.value = true
    error.value = ''
    try {
      // Saadame andmed JSON-ina. Sama päritoluga päringule lisab brauser sobiva küpsise ise.
      const response = await fetch('/api/' + path, {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      })
      // Aegunud seansi korral läheme tagasi sisselogimislehele. Vale parooli korral kuvame vea samal vormil.
      if (response.status === 401 && path !== 'login') {
        await router.replace('/login')
        return
      }
      // Loeme vastuse JSON-i JavaScripti väärtuseks. Loendi puhul saame massiivi, ühe postituse puhul objekti.
      const result = await response.json()
      // fetch ei viska HTTP veakoodi puhul erindit, seega kontrollime vastuse olekut ise.
      if (!response.ok) error.value = result.error
      else return result
    } catch {
      // Siia jõuame näiteks võrguvea korral või siis, kui vastust ei õnnestu JSON-ina lugeda.
      error.value = 'Cannot reach the server. Please try again.'
    } finally {
      // finally lõpetab laadimisoleku ka vea või varajase return-i korral.
      busy.value = false
    }
  }
  // Komponendid saavad siit päringufunktsiooni ja samad reaktiivsed väärtused, mida funktsioon muudab.
  return { request, error, busy, router }
}
