import { createApp } from 'vue'
import App from './App.vue'
import { reveal } from './directives/reveal'
import './styles/main.css'
import { syncDocumentLocale } from './data/locale'

syncDocumentLocale()

createApp(App).directive('reveal', reveal).mount('#app')
