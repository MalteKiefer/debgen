import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig(({ isSsrBuild }) => ({
  base: process.env.VITE_BASE_PATH ?? '/',
  publicDir: 'public',
  plugins: [
    vue(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    assetsDir: 'assets',
    chunkSizeWarningLimit: 500,
    manifest: !isSsrBuild,
    rollupOptions: isSsrBuild
      ? { output: { entryFileNames: 'server.js' } }
      : { input: fileURLToPath(new URL('./src/workbench/client.ts', import.meta.url)) },
  },
  test: {
    exclude: [...configDefaults.exclude, '**/.worktrees/**'],
    environment: 'jsdom',
    globals: true,
  },
}))
