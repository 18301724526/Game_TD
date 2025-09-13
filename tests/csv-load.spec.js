import { loadCsv, loadCsvKeyValue } from '../src/core/csv.js'

function bufferFromString(s, enc = 'utf-8') {
  return new TextEncoder().encode(s).buffer
}

describe('core/csv loadCsv & loadCsvKeyValue', () => {
  beforeEach(() => {
    globalThis.XLSX = {
      read: (text, opts) => ({
        SheetNames: ['S1'],
        Sheets: { S1: { _text: text, _opts: opts } },
      }),
      utils: {
        sheet_to_json: (sheet, options) => {
          if (options && options.header === 1) {
            // For key-value
            return [
              ['默认关卡ID', '1_1'],
              ['K', 'V'],
              ['', 'skip'],
            ]
          }
          // For object rows
          return [
            { 关卡ID: '1_1', 地图资源: 'assets/map/1-1/skeleton.json' },
            { 关卡ID: '1_2', 地图资源: 'assets/map/1-2/skeleton.json' },
          ]
        },
      },
    }

    globalThis.fetch = async (url) => ({
      ok: true,
      status: 200,
      statusText: 'OK',
      arrayBuffer: async () => bufferFromString('id,name\n1,a'),
    })
  })

  afterEach(() => {
    delete globalThis.XLSX
    delete globalThis.fetch
  })

  it('loadCsv returns parsed rows (auto encoding)', async () => {
    const rows = await loadCsv('dummy.csv')
    expect(rows.length).toBe(2)
    expect(rows[0]['关卡ID']).toBe('1_1')
  })

  it('loadCsvKeyValue returns mapping (explicit utf-8)', async () => {
    const kv = await loadCsvKeyValue('dummy.csv', 'utf-8')
    expect(kv['默认关卡ID']).toBe('1_1')
    expect(kv['K']).toBe('V')
    expect(Object.keys(kv)).not.toContain('')
  })
})

