import { vi } from 'vitest'

vi.mock('../src/integration/level-loader.js', () => ({
  getLevelConfig: vi.fn(async (id) => ({ id, spineJson: 'assets/map/1-1/skeleton.json' }))
}))

vi.mock('../src/integration/spine-stage.js', () => ({
  createStage: vi.fn(async (cfg, mount) => ({
    start: vi.fn(), resize: vi.fn(), dispose: vi.fn()
  }))
}))

vi.mock('../src/integration/hero/hero-manager.js', () => ({
  spawnHero: vi.fn(async () => {})
}))

vi.mock('../src/business/level-id-source.js', () => ({
  getLevelId: vi.fn(async () => 'X_Y')
}))

import { bootstrap } from '../src/app/bootstrap.js'
import { getLevelConfig } from '../src/integration/level-loader.js'
import { createStage } from '../src/integration/spine-stage.js'
import { getLevelId } from '../src/business/level-id-source.js'

describe('app/bootstrap', () => {
  let backupDoc, backupWin
  beforeEach(() => {
    backupDoc = globalThis.document
    backupWin = globalThis.window
    globalThis.document = {
      getElementById: (id) => id === 'stage' ? ({ nodeType: 1 }) : null
    }
    globalThis.window = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
  })
  afterEach(() => { globalThis.document = backupDoc; globalThis.window = backupWin })

  it('bootstraps: reads level id, loads config, creates and starts stage, binds resize', async () => {
    const handle = await bootstrap()
    expect(getLevelId).toHaveBeenCalled()
    expect(getLevelConfig).toHaveBeenCalledWith('X_Y')
    expect(createStage).toHaveBeenCalled()
    // resize listener bound
    expect(window.addEventListener).toHaveBeenCalledWith('resize', expect.any(Function))
    expect(handle.stage).toBeTruthy()
    expect(typeof handle.dispose).toBe('function')

    // dispose should unbind listener and call stage.dispose
    const stage = (createStage.mock.results[0].value instanceof Promise)
      ? await createStage.mock.results[0].value
      : createStage.mock.results[0].value
    await handle.dispose()
    expect(window.removeEventListener).toHaveBeenCalled()
    expect(stage.dispose).toHaveBeenCalled()
  })

  it('throws if #stage not found', async () => {
    document.getElementById = () => null
    await expect(bootstrap()).rejects.toThrow('#stage')
  })
})
