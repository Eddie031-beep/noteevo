// Copia el binario WebAssembly de sql.js a /public para el modo navegador
// (desarrollo y E2E). La app instalada usa el plugin SQL de Tauri, no esto.
import { copyFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const src = join(dirname(require.resolve('sql.js')), 'sql-wasm.wasm')
mkdirSync('public', { recursive: true })
copyFileSync(src, join('public', 'sql-wasm.wasm'))
