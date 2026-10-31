import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

// Custom zero-dependency native Node zlib Brotli & Gzip compression plugin
function compressionPlugin() {
  return {
    name: 'vite-native-compression',
    apply: 'build',
    enforce: 'post',
    closeBundle: async () => {
      const distDir = path.resolve(import.meta.dirname, 'dist')
      if (!fs.existsSync(distDir)) return

      const compressFiles = (dir) => {
        const entries = fs.readdirSync(dir, { withFileTypes: true })
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name)
          if (entry.isDirectory()) {
            compressFiles(fullPath)
          } else if (/\.(js|css|html|svg|json)$/i.test(entry.name) && !entry.name.endsWith('.br') && !entry.name.endsWith('.gz')) {
            const content = fs.readFileSync(fullPath)
            if (content.length > 512) {
              // Brotli (.br)
              const brContent = zlib.brotliCompressSync(content, {
                params: {
                  [zlib.constants.BROTLI_PARAM_QUALITY]: zlib.constants.BROTLI_MAX_QUALITY,
                },
              })
              fs.writeFileSync(`${fullPath}.br`, brContent)

              // Gzip (.gz)
              const gzContent = zlib.gzipSync(content, { level: 9 })
              fs.writeFileSync(`${fullPath}.gz`, gzContent)
            }
          }
        }
      }

      compressFiles(distDir)
      console.log('⚡ Native Brotli (.br) & Gzip (.gz) compression generated successfully for all static assets.')
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    compressionPlugin(),
  ],
  build: {
    cssCodeSplit: true,
    modulePreload: {
      resolveDependencies(url, deps, context) {
        // Exclude deferred heavy motion chunks from initial HTML modulepreloads
        if (context.hostType === 'html') {
          return deps.filter((dep) => !dep.includes('vendor-motion') && !dep.includes('WorkWorld'))
        }
        return deps
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (
              id.includes('/node_modules/react/') ||
              id.includes('/node_modules/react-dom/') ||
              id.includes('/node_modules/scheduler/')
            ) {
              return 'vendor-react'
            }
            if (id.includes('/node_modules/gsap/')) {
              return 'vendor-gsap'
            }
            if (
              id.includes('/node_modules/motion/') ||
              id.includes('/node_modules/motion-dom/') ||
              id.includes('/node_modules/motion-utils/') ||
              id.includes('/node_modules/framer-motion/')
            ) {
              return 'vendor-motion'
            }
            return 'vendor-core'
          }
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
})
