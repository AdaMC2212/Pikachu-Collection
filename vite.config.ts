import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readdirSync } from 'node:fs';

// Slugs that have a generated model in public/models (restart dev server after adding one).
const models = existsSync('public/models')
  ? readdirSync('public/models').filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4))
  : [];

// Slugs that have a Story Video in public/videos (restart dev server after adding one).
const videos = existsSync('public/videos')
  ? readdirSync('public/videos').filter((f) => f.endsWith('.mp4')).map((f) => f.slice(0, -4))
  : [];

export default defineConfig({
  plugins: [react()],
  define: { __MODELS__: JSON.stringify(models), __VIDEOS__: JSON.stringify(videos) },
});
