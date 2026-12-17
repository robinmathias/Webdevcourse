<template>
  <SiteHeader />
  <!-- Lehe vahetamisel muutub ainult selle koha sisu. Päis ja jalus jäävad mõlemas vaates alles. -->
  <router-view />
  <SiteFooter />
</template>

<script>
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'

export default {
  components: { SiteHeader, SiteFooter }
}
</script>
