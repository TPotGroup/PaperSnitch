import console from 'node:console'
import { env } from 'node:process'
import { gzipSync } from 'node:zlib'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const api = env.API_ORIGIN ?? 'http://127.0.0.1:3000'
const clientCheck = {
  name: 'check-client',
  apply: 'build',
  writeBundle(_, bundle) {
    if (this.environment.name !== 'client') return
    const chunks = Object.values(bundle).filter((file) => file.type === 'chunk')
    const initial = new Set()
    function include(chunk) {
      if (!chunk || chunk.type !== 'chunk' || initial.has(chunk)) return
      initial.add(chunk)
      for (const name of chunk.imports) include(bundle[name])
    }
    for (const chunk of chunks) {
      for (const id of chunk.moduleIds) {
        if (
          /\/(?:packages\/(?:db|core|documents|providers)|apps\/(?:api|worker)|src\/(?:mocks|ui\/previews)|drizzle-orm|@aws-sdk)\//.test(
            id,
          )
        )
          this.error('Server or preview module in client build ' + id)
      }
      if (chunk.isEntry || chunk.name === 'imports') include(chunk)
    }
    if (!chunks.some((chunk) => chunk.name === 'imports'))
      this.error('Missing paper submission route')
    const bytes = [...initial].reduce(
      (size, chunk) => size + gzipSync(chunk.code).length,
      0,
    )
    console.log('Initial /imports JavaScript (gzip bytes)', bytes)
  },
}
export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 3100,
    strictPort: true,
    proxy: { '/api/': api, '/mcp': api },
  },
  plugins: [
    tanstackStart({ router: { addExtensions: true } }),
    react(),
    clientCheck,
  ],
})
