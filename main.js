import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { locale } from './i18n.js'

document.documentElement.lang = locale
createApp(App).mount('#app')
