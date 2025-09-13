import { describe, it, expect } from 'vitest'
import { deriveAtlasUrl, deriveAtlasCandidates, detectAlphaModeFromAtlas } from '../src/integration/stage/spine-helpers.js'

describe('stage/spine-helpers', () => {
  it('deriveAtlasUrl strips query/hash and swaps json->atlas', () => {
    expect(deriveAtlasUrl('a/b/c.json?v=1#x')).toBe('a/b/c.atlas')
    expect(deriveAtlasUrl('a/b/c')).toBe('a/b/c.atlas')
  })

  it('deriveAtlasCandidates includes .atlas and .atlas.txt with de-dup', () => {
    const c = deriveAtlasCandidates('path/skeleton.json')
    expect(c).toEqual(['path/skeleton.atlas','path/skeleton.atlas.txt'])
  })

  it('detectAlphaModeFromAtlas reads pma flags', () => {
    expect(detectAlphaModeFromAtlas({ pages: [{ pma: true }] })).toBe('premultiplied')
    expect(detectAlphaModeFromAtlas({ pages: [{ pma: false }] })).toBe('straight')
    expect(detectAlphaModeFromAtlas({ pages: [{}] })).toBeUndefined()
  })
})

