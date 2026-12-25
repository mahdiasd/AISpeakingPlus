import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const apiProxyTarget = process.env.VITE_API_PROXY_TARGET ?? 'https://staging.aispeaking.ir';
const distributionChannel = (process.env.VITE_DISTRIBUTION_CHANNEL ?? 'web').trim().toLowerCase();
const isCapacitorBuild = distributionChannel === 'cafebazaar' || distributionChannel === 'myket';
const appBase = isCapacitorBuild ? '/' : '/app/';
const isOtaBuild = process.env.VITE_OTA_BUILD === 'true';

const sharedProxy = {
  '/api': {
    target: apiProxyTarget,
    changeOrigin: true,
    secure: true,
    ws: true,
  },
  '/uploads': {
    target: apiProxyTarget,
    changeOrigin: true,
    secure: true,
  },
  '/resources': {
    target: apiProxyTarget,
    changeOrigin: true,
    secure: true,
  },
  '/audio_cache': {
    target: apiProxyTarget,
    changeOrigin: true,
    secure: true,
  },
  '/models': {
    target: apiProxyTarget,
    changeOrigin: true,
    secure: true,
  },
};

export default defineConfig({
  base: appBase,
  plugins: [react(), tailwindcss()],
  build: isOtaBuild ? { sourcemap: false } : undefined,
  server: {
    port: 5173,
    host: true,
    proxy: sharedProxy,
  },
  preview: {
    port: 4173,
    host: true,
    proxy: sharedProxy,
  },
});
