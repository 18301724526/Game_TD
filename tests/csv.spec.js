import { parseCsv, parseCsvKeyValue } from '../src/core/csv.js'

describe('core/csv parsing', () => {
  beforeEach(() => {
    // Mock global XLSX used by parseCsv / parseCsvKeyValue
    globalThis.XLSX = {
      read: (text, opts) => ({
        SheetNames: ['S1'],
        Sheets: { S1: { _text: text, _opts: opts } },
      }),
      utils: {
        sheet_to_json: (sheet, options) => {
          if (options && options.header === 1) {
            // For parseCsvKeyValue: return 2D arrays
            return [
              ['默认关卡ID', '1_1'],
              ['another', 'value'],
              ['', 'should be skipped'],
            ]
          }
          // For parseCsv: return object rows
          return [
            { 关卡ID: '1_1', 地图资源: 'assets/map/1-1/skeleton.json' },
            { 关卡ID: '1_2', 地图资源: 'assets/map/1-2/skeleton.json' },
          ]
        },
      },
    }
  })

  afterEach(() => {
    delete globalThis.XLSX
  })

  it('parseCsv returns object rows from text', () => {
    const rows = parseCsv('any text')
    expect(Array.isArray(rows)).toBe(true)
    expect(rows.length).toBe(2)
    expect(rows[0]['关卡ID']).toBe('1_1')
  })

  it('parseCsvKeyValue returns key-value mapping', () => {
    const kv = parseCsvKeyValue('any text')
    expect(kv['默认关卡ID']).toBe('1_1')
    expect(kv['another']).toBe('value')
    expect(Object.keys(kv)).not.toContain('')
  })
})

