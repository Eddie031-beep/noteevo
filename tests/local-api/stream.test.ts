// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { textStream } from '@/lib/local-api/common'

describe('textStream', () => {
  it('propaga un error a mitad del stream en vez de cortar en silencio', async () => {
    const res = textStream((async function* () {
      yield { choices: [{ delta: { content: 'Hola ' } }] }
      throw new Error('network down')
    })())
    await expect(res.text()).rejects.toThrow()
  })
})
