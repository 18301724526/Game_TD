import { vi } from 'vitest'

vi.mock('../src/core/csv.js', () => ({
  loadCsv: vi.fn(async () => [
    { ' mapId ': '1_1', ' MapSpineJson ': 'assets/map/1-1/skeleton.json' },
    { 'mapId': '1_2', 'mapSpineJson': 'assets/map/1-2/skeleton.json' },
  ])
}))

import { getLevelConfig } from '../src/integration/level-loader.js'
import { loadCsv } from '../src/core/csv.js'

describe('integration/level-loader getLevelConfig', () => {
  it('returns LevelConfig by mapid with normalized headers', async () => {
    const cfg = await getLevelConfig('1_1')
    expect(cfg).toEqual({ id: '1_1', spineJson: 'assets/map/1-1/skeleton.json' })
    expect(loadCsv).toHaveBeenCalledWith('./config/地图配置表.csv')
  })

  it('errors when row not found', async () => {
    loadCsv.mockResolvedValueOnce([{ mapId: 'x', mapSpineJson: 'p' }])
    await expect(getLevelConfig('nope')).rejects.toThrow('Level not found')
  })

  it('errors when required columns missing', async () => {
    loadCsv.mockResolvedValueOnce([{ foo: 'bar' }])
    await expect(getLevelConfig('1')).rejects.toThrow('地图配置表缺少必需列')
  })

  it('errors when mapspinejson missing for row', async () => {
    loadCsv.mockResolvedValueOnce([{ mapId: '1' , mapSpineJson: '' }])
    await expect(getLevelConfig('1')).rejects.toThrow('Missing mapspinejson')
  })
})
