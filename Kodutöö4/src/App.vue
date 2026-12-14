<template>
  <!-- RouterLink vahetab vaadet Vue Routeri kaudu. Menüü jääb lehe vahetamisel nähtavaks. -->
  <nav><RouterLink to="/">Home</RouterLink> | <RouterLink to="/contacts">Contacts</RouterLink></nav>
  <!-- RouterView kuvab aktiivse lehe. Tee muutudes loob Vue uue komponendi, et eelmise vormi sisu kaasa ei tuleks. -->
  <RouterView :key="$route.path" />
  <footer></footer>
</template>
