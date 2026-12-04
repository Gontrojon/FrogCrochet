import { defineConfig } from 'vite'

export default defineConfig({
  base: '/FrogCrochet/', // GitHub Pages sirve el repo en /FrogCrochet/
  // shortcut: JSX sin @vitejs/plugin-react (sin Fast Refresh, recarga completa), añadirlo si se echa de menos
  oxc: { jsx: { runtime: 'automatic' } },
})
