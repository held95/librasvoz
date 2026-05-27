/**
 * Maps API gloss strings to animation file paths.
 *
 * Lookup order:
 *  1. Exact match: "BOA-TARDE" → /animations/signs/BOA-TARDE.json
 *  2. Stem split: "BOA" + "TARDE" as separate signs
 *  3. Synonym table
 *  4. Fingerspelling (letter by letter)
 *  5. Skip
 */

export type GlossResolution =
  | { type: 'exact'; gloss: string; path: string }
  | { type: 'split'; glosses: string[]; paths: string[] }
  | { type: 'synonym'; original: string; resolved: string; path: string }
  | { type: 'fingerspell'; letters: string[] }
  | { type: 'skip'; gloss: string }

// Master index loaded from /animations/signs/index.json
let _knownGlosses: Set<string> = new Set()

// Synonyms: if canonical is unknown, try these alternatives
const SYNONYMS: Record<string, string[]> = {
  IR: ['ANDAR', 'MOVER'],
  FALAR: ['DIZER', 'COMUNICAR'],
  QUERER: ['DESEJAR'],
  FAZER: ['REALIZAR'],
  VER: ['OLHAR'],
  SABER: ['CONHECER', 'ENTENDER'],
  BRINCAR: ['JOGAR'],
  TRABALHAR: ['EMPREGO'],
  ESCOLA: ['ESTUDAR'],
  COMER: ['COMIDA'],
}

export function initGlossIndex(glosses: string[]): void {
  _knownGlosses = new Set(glosses.map((g) => g.toUpperCase()))
}

export function resolveGloss(gloss: string): GlossResolution {
  const upper = gloss.toUpperCase().trim()

  // 1. Exact match
  if (_knownGlosses.has(upper) || upper.length === 0) {
    return {
      type: 'exact',
      gloss: upper,
      path: `/animations/signs/${upper}.json`,
    }
  }

  // 2. Split on hyphen: "BOA-TARDE" → ["BOA", "TARDE"]
  if (upper.includes('-')) {
    const parts = upper.split('-').filter(Boolean)
    const allKnown = parts.every((p) => _knownGlosses.has(p))
    if (allKnown) {
      return {
        type: 'split',
        glosses: parts,
        paths: parts.map((p) => `/animations/signs/${p}.json`),
      }
    }
  }

  // 3. Synonym lookup
  const synonyms = SYNONYMS[upper] || []
  for (const syn of synonyms) {
    if (_knownGlosses.has(syn)) {
      return {
        type: 'synonym',
        original: upper,
        resolved: syn,
        path: `/animations/signs/${syn}.json`,
      }
    }
  }

  // 4. Fingerspell (only pure alphabetic glosses)
  if (/^[A-Z]+$/.test(upper)) {
    return {
      type: 'fingerspell',
      letters: upper.split(''),
    }
  }

  // 5. Skip
  return { type: 'skip', gloss: upper }
}

export function resolveGlossList(glosses: string[]): GlossResolution[] {
  return glosses.map(resolveGloss)
}

export function getAnimationPaths(glosses: string[]): string[] {
  const paths: string[] = []
  for (const resolution of resolveGlossList(glosses)) {
    switch (resolution.type) {
      case 'exact':
        paths.push(resolution.path)
        break
      case 'split':
        paths.push(...resolution.paths)
        break
      case 'synonym':
        paths.push(resolution.path)
        break
      case 'fingerspell':
        paths.push(...resolution.letters.map((l) => `/animations/signs/fingerspelling/${l}.json`))
        break
      case 'skip':
        // Log but don't add path
        console.warn(`[GlossMapper] No animation for: ${resolution.gloss}`)
        break
    }
  }
  return paths
}
