import './app.css'
import { mount } from 'svelte'
import App from './App.svelte'

// Tauri ships its own files, a service worker would only serve stale ones there
if (import.meta.env.PROD && !('__TAURI_INTERNALS__' in window)) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }))
}

mount(App, { target: document.getElementById('app')! })
