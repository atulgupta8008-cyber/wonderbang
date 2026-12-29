import { loadEnv, defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// On Vercel the site's address is the project's production domain, unless VITE_SITE_URL is set.
if (!process.env.VITE_SITE_URL && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  process.env.VITE_SITE_URL = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
}

// The physics engine ships as WebAssembly. Load it as its own file, which downloads and starts faster.
const physics = {
  name: 'physics-wasm',
  enforce: 'pre',
  transform(code, id) {
    if (!/@dimforge[\\/]rapier3d[\\/]rapier_wasm3d\.js/.test(id)) return null
    return code.replace(/import \* as wasm from "\.\/rapier_wasm3d_bg\.wasm";/, `import wasmUrl from "./rapier_wasm3d_bg.wasm?url";
import * as glue from "./rapier_wasm3d_bg.js";
const load = async () => { const r = await fetch(wasmUrl); const imports = { "./rapier_wasm3d_bg.js": glue };
  try { return await WebAssembly.instantiateStreaming(r.clone(), imports); } catch { return WebAssembly.instantiate(await r.arrayBuffer(), imports); } };
const wasm = (await load()).instance.exports;`)
  },
}

// "npm run dev" runs the functions in api/ too, with the keys from .env, so the AI works the same as on Vercel.
const functions = {
  name: 'local-functions',
  configureServer(server) {
    server.middlewares.use('/api/what-if', async (req, res) => {
      const { default: handler } = await server.ssrLoadModule('/api/what-if.js')
      const out = await handler.fetch(new Request(`http://localhost/api/what-if${req.url.replace(/^\//, '')}`, { headers: { 'x-forwarded-for': 'local' } }))
      res.statusCode = out.status
      out.headers.forEach((v, k) => res.setHeader(k, v))
      res.end(await out.text())
    })
  },
}

export default defineConfig(({ mode }) => {
  for (const [k, v] of Object.entries({ ...loadEnv(mode, '..', ['GEMINI_', 'GROQ_']), ...loadEnv(mode, '.', ['GEMINI_', 'GROQ_']) })) if (v && process.env[k] === undefined) process.env[k] = v
  process.env.VITE_AI = process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY ? 'on' : 'off' // the pages say which, and ask nothing when it's off
  return {
    plugins: [physics, react(), functions],
    optimizeDeps: { exclude: ['@dimforge/rapier3d'] },
    build: { target: 'es2022' },
  }
})
