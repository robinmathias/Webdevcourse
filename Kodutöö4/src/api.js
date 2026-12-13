import { ref } from 'vue'
import { useRouter } from 'vue-router'

export function useApi() {
  const router = useRouter()
  const error = ref('')
  const busy = ref(false)
  async function request(path, method = 'GET', data) {
    busy.value = true
    error.value = ''
    try {
      const response = await fetch('/api/' + path, {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      })
      if (response.status === 401 && path !== 'login') {
        await router.replace('/login')
        return
      }
      const result = await response.json()
      if (!response.ok) error.value = result.error
      else return result
    } catch {
      error.value = 'Cannot reach the server. Please try again.'
    } finally {
      busy.value = false
    }
  }
  return { request, error, busy, router }
}
