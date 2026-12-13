<template>
  <nav><RouterLink to="/">Home</RouterLink> | <RouterLink to="/contacts">Contacts</RouterLink></nav>
  <RouterView :key="$route.path" />
  <footer></footer>
</template>
