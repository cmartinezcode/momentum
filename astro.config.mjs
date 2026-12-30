import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import AstroPWA from '@vite-pwa/astro';

export default defineConfig({
  site: 'https://momentum.app',
  integrations: [
    react(),
    AstroPWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      manifest: {
        name: 'Momentum — Productividad personal',
        short_name: 'Momentum',
        description: 'Menos pendientes en tu cabeza. Más objetivos cumplidos.',
        lang: 'es',
        start_url: '/#/hoy',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#6b46a8',
        background_color: '#f8f5fc',
        categories: ['productivity', 'lifestyle'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Nueva tarea',
            short_name: 'Nueva tarea',
            url: '/?action=new-task#/hoy',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Bandeja de entrada',
            short_name: 'Bandeja',
            url: '/#/bandeja',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        importScripts: ['sw-notifications.js'],
      },
    }),
  ],
});
