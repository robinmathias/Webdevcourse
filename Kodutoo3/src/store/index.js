import { createStore } from 'vuex'
import posts from './posts.json'

export default createStore({
  state: {
    // Iga postitus saab oma loenduri. Kopeerimine jätab JSON-ist imporditud objektid puutumata.
    posts: posts.map(post => ({ ...post, likes: 0 }))
  },
  mutations: {
    // Nupu vajutusel suurendame ainult selle postituse loendurit, mille ID kaart kaasa andis.
    addLike(state, id) {
      const post = state.posts.find(post => post.id === id)
      if (post) post.likes++
    },
    resetLikes(state) {
      state.posts.forEach(post => {
        post.likes = 0
      })
    }
  }
})
