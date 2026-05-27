import { describe, it, expect, beforeEach } from 'vitest'
import { initGlossIndex, resolveGloss, resolveGlossList, getAnimationPaths } from '@/lib/glossMapper'

describe('GlossMapper', () => {
  beforeEach(() => {
    initGlossIndex(['OLA', 'TUDO-BEM', 'BOA', 'TARDE', 'SIM', 'NAO'])
  })

  describe('resolveGloss', () => {
    it('resolves exact match', () => {
      const result = resolveGloss('OLA')
      expect(result.type).toBe('exact')
      if (result.type === 'exact') {
        expect(result.path).toBe('/animations/signs/OLA.json')
      }
    })

    it('normalizes to uppercase', () => {
      const result = resolveGloss('ola')
      expect(result.type).toBe('exact')
    })

    it('resolves hyphenated gloss via stem split', () => {
      const result = resolveGloss('BOA-TARDE')
      expect(result.type).toBe('split')
      if (result.type === 'split') {
        expect(result.glosses).toEqual(['BOA', 'TARDE'])
        expect(result.paths).toHaveLength(2)
      }
    })

    it('resolves via synonym', () => {
      initGlossIndex(['ANDAR']) // IR not in index, but ANDAR is
      const result = resolveGloss('IR')
      expect(result.type).toBe('synonym')
      if (result.type === 'synonym') {
        expect(result.resolved).toBe('ANDAR')
      }
    })

    it('falls back to fingerspelling for unknown all-caps word', () => {
      initGlossIndex([]) // Empty index
      const result = resolveGloss('PYTHON')
      expect(result.type).toBe('fingerspell')
      if (result.type === 'fingerspell') {
        expect(result.letters).toEqual(['P', 'Y', 'T', 'H', 'O', 'N'])
      }
    })

    it('skips unknown gloss with special chars', () => {
      const result = resolveGloss('XYZABC123')
      expect(result.type).toBe('skip')
    })
  })

  describe('getAnimationPaths', () => {
    it('returns paths for known glosses', () => {
      const paths = getAnimationPaths(['OLA', 'SIM'])
      expect(paths).toContain('/animations/signs/OLA.json')
      expect(paths).toContain('/animations/signs/SIM.json')
    })

    it('expands fingerspelling to letter paths', () => {
      initGlossIndex([])
      const paths = getAnimationPaths(['ABC'])
      expect(paths).toEqual([
        '/animations/signs/fingerspelling/A.json',
        '/animations/signs/fingerspelling/B.json',
        '/animations/signs/fingerspelling/C.json',
      ])
    })

    it('expands split gloss', () => {
      const paths = getAnimationPaths(['BOA-TARDE'])
      expect(paths).toContain('/animations/signs/BOA.json')
      expect(paths).toContain('/animations/signs/TARDE.json')
    })
  })
})
