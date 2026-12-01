// Copia el binario WebAssembly de sql.js a /public para el modo navegador
// (desarrollo y E2E). La app instalada usa el plugin SQL de Tauri, no esto.
import { copyFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const dist = dirname(require.resolve('sql.js'))
mkdirSync('public', { recursive: true })
// sql.js usa sql-wasm-browser.wasm en el bundle de navegador y sql-wasm.wasm en Node
for (const name of ['sql-wasm.wasm', 'sql-wasm-browser.wasm']) {
  copyFileSync(join(dist, name), join('public', name))
}
