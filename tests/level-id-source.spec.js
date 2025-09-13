import { vi } from 'vitest'

vi.mock('../src/integration/default-level.js', () => ({
  getDefaultLevelId: vi.fn(async () => 'DFT')
}))

import { getLevelId, setLevelId } from '../src/business/level-id-source.js'
import { getDefaultLevelId } from '../src/integration/default-level.js'

describe('business/level-id-source', () => {
  let backupWindow
  beforeEach(() => {
    backupWindow = globalThis.window
    const store = new Map()
    globalThis.window = {
      location: { href: 'https://game.test/?x=1' },
      localStorage: {
        getItem: (k) => store.get(k) || null,
        setItem: (k, v) => { store.set(k, String(v)) },
      },
      addEventListener: () => {},
      removeEventListener: () => {},
    }
  })
  afterEach(() => { globalThis.window = backupWindow })

  it('prefers ?level= from URL', async () => {
    window.location.href = 'https://game.test/?level=3_1'
    expect(await getLevelId()).toBe('3_1')
  })

  it('falls back to localStorage when query absent', async () => {
    window.location.href = 'https://game.test/?x=1'
    window.localStorage.setItem('levelId', 'LSV')
    expect(await getLevelId()).toBe('LSV')
  })

  it('falls back to CSV default when none present', async () => {
    window.location.href = 'https://game.test/'
    expect(await getLevelId()).toBe('DFT')
    expect(getDefaultLevelId).toHaveBeenCalled()
  })

  it('setLevelId writes to localStorage', () => {
    setLevelId('5_5')
    expect(window.localStorage.getItem('levelId')).toBe('5_5')
  })
})

