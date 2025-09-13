import { parseCsv, parseCsvKeyValue } from '../src/core/csv.js'

describe('core/csv error cases', () => {
  it('throws when XLSX global is missing', () => {
    const bak = globalThis.XLSX
    delete globalThis.XLSX
    expect(() => parseCsv('a,b')).toThrow('XLSX global not found')
    expect(() => parseCsvKeyValue('a,b')).toThrow('XLSX global not found')
    globalThis.XLSX = bak
  })
})

