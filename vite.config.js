import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const port = Number(process.env.PORT) || 7927

export default defineConfig({
  plugins: [vue(), tailwindcss(), viteSingleFile()],
  server: { port },
  preview: { port },
})
