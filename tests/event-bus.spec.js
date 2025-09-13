import { on, off, emit } from '../src/core/event-bus.js'

describe('core/event-bus', () => {
  it('calls handler on emit and can unsubscribe', () => {
    const payloads = []
    const handler = p => payloads.push(p)
    const dispose = on('TEST/EVENT', handler)

    emit('TEST/EVENT', { a: 1 })
    emit('TEST/EVENT', { b: 2 })
    expect(payloads).toEqual([{ a: 1 }, { b: 2 }])

    dispose()
    emit('TEST/EVENT', { c: 3 })
    expect(payloads).toEqual([{ a: 1 }, { b: 2 }])
  })

  it('modifying subscriptions during emit does not break iteration', () => {
    const seen = []
    const h1 = () => {
      seen.push('h1')
      // subscribe another during emit
      on('X', () => seen.push('h3'))
    }
    const h2 = () => seen.push('h2')
    on('X', h1)
    on('X', h2)

    emit('X')
    // New handler should not be called for the current emit cycle
    expect(seen).toEqual(['h1', 'h2'])

    seen.length = 0
    emit('X')
    expect(seen).toEqual(['h1', 'h2', 'h3'])
  })
})

