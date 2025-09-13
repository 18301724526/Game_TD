import { vi } from 'vitest'

vi.mock('../src/core/csv.js', () => ({
  loadCsvKeyValue: vi.fn(async () => ({ '默认关卡ID': '1_1', other: 'x' }))
}))

import { getDefaultLevelId } from '../src/integration/default-level.js'
import { loadCsvKeyValue } from '../src/core/csv.js'

describe('integration/default-level.getDefaultLevelId', () => {
  it('reads default level id from config CSV (CN key)', async () => {
    const id = await getDefaultLevelId()
    expect(id).toBe('1_1')
    expect(loadCsvKeyValue).toHaveBeenCalledWith('./config/游戏配置表.csv')
  })

  it('reads from EN key fallback', async () => {
    loadCsvKeyValue.mockResolvedValueOnce({ defaultLevelId: '2_2' })
    const id = await getDefaultLevelId()
    expect(id).toBe('2_2')
  })

  it('throws when missing both keys', async () => {
    loadCsvKeyValue.mockResolvedValueOnce({})
    await expect(getDefaultLevelId()).rejects.toThrow('未在游戏配置表中找到')
  })
})

