import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Lists the built files, so public/sw.js knows what to keep for use without internet
const offlineFiles = () => ({
  name: 'offline-files',
  apply: 'build',
  generateBundle(_options, bundle) {
    const files = ['/index.html', '/favicon.png', '/manifest.webmanifest', ...Object.keys(bundle).filter((name) => name.startsWith('assets/')).map((name) => `/${name}`)]
    this.emitFile({ type: 'asset', fileName: 'offline-files.json', source: JSON.stringify(files) })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), offlineFiles()],
})
