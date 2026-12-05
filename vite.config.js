import { defineConfig } from 'vite'

export default defineConfig({
  base: '/FrogCrochet/', // GitHub Pages sirve el repo en /FrogCrochet/
  // shortcut: JSX sin @vitejs/plugin-react (sin Fast Refresh, recarga completa), añadirlo si se echa de menos
  oxc: { jsx: { runtime: 'automatic' } },
  // Three.js va en su propio archivo (~560 KB, se carga al abrir una pieza): no avisar por su tamaño
  build: { chunkSizeWarningLimit: 700 },
})
