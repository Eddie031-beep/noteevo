// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = process.cwd()

function files(dir: string, ext: RegExp, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) files(p, ext, out)
    else if (ext.test(name)) out.push(p)
  }
  return out
}

function offenders(paths: string[], re: RegExp, skip: (rel: string) => boolean): string[] {
  const found: string[] = []
  for (const p of paths) {
    const rel = relative(ROOT, p).replace(/\\/g, '/')
    if (skip(rel)) continue
    readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
      if (re.test(line)) found.push(`${rel}:${i + 1}`)
    })
  }
  return found
}

describe('guardias del sistema "Borde fino"', () => {
  it('solo radios por rol fuera de components/ui', () => {
    const tsx = [...files(join(ROOT, 'components'), /\.tsx$/), ...files(join(ROOT, 'app'), /\.tsx$/)]
    const bad = offenders(tsx, /\brounded-(sm|md|lg|xl|2xl|3xl)\b|\brounded-\[/, (rel) => rel.startsWith('components/ui/'))
    expect(bad, `Radios fuera del sistema:\n${bad.join('\n')}`).toEqual([])
  })

  it('ningún emoji en la interfaz, plantillas ni prompts', () => {
    const src = [
      ...files(join(ROOT, 'components'), /\.tsx?$/),
      ...files(join(ROOT, 'app'), /\.tsx?$/),
      ...files(join(ROOT, 'lib'), /\.tsx?$/),
    ]
    const bad = offenders(src, /\p{Extended_Pictographic}|✓|✔/u, (rel) => rel === 'components/editor/ExportModal.tsx')
    expect(bad, `Emojis encontrados:\n${bad.join('\n')}`).toEqual([])
  })


  it('prioridad e Importante usan tokens de la paleta, no colores sueltos', () => {
    const fixed = /\b(blue|yellow|orange|red)-[45]00\b/
    for (const rel of ['components/tasks/TaskList.tsx', 'components/tasks/TaskModal.tsx']) {
      const bad = readFileSync(join(ROOT, rel), 'utf8').split('\n')
        .map((l, i) => (fixed.test(l) ? `${rel}:${i + 1}` : '')).filter(Boolean)
      expect(bad, `Colores fijos:\n${bad.join('\n')}`).toEqual([])
    }
    const cal = readFileSync(join(ROOT, 'components/calendar/CalendarView.tsx'), 'utf8').split('\n')
    const badCal = cal.filter((l) => /^\s*(high|medium|low):/.test(l) && fixed.test(l))
    expect(badCal).toEqual([])
  })
})
