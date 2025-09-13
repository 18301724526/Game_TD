import { describe, it, expect, vi } from 'vitest'

vi.mock('../src/core/csv.js', () => ({
  loadCsv: vi.fn(async () => ([{
    id: 'id_1001', name: 'hero', defaultAnim: 'idle', spineJson: 'assets/h.json', x: -100, y: -50,
    hp: 100, attack: 20, attackInterval: 1.5, attackRange: 70, shootBone: 'shoot', arrowId: 'js_5001'
  }]))
}))

import { loadHeroes } from '../src/config/hero-config.js'

describe('config/hero-config normalization', () => {
  it('includes shootBone and arrowId fields', async () => {
    const heroes = await loadHeroes('./config/主角配置表.csv')
    expect(heroes.length).toBe(1)
    const h = heroes[0]
    expect(h.shootBone).toBe('shoot')
    expect(h.arrowId).toBe('js_5001')
    expect(h.attackRange).toBe(70)
    expect(h.attackInterval).toBe(1.5)
  })
})

