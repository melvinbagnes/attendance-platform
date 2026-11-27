import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import vuetify from './plugins/vuetify'

// Pinia must be installed before the router: the first navigation runs the auth guard.
createApp(App).use(createPinia()).use(router).use(vuetify).mount('#app')
