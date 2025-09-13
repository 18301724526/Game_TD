import { vi } from 'vitest'

describe('app/main entry IIFE', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('invokes bootstrap and does not log error on success', async () => {
    vi.resetModules()
    await vi.doMock('../src/app/bootstrap.js', () => ({ bootstrap: vi.fn(async () => ({})) }))
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    await import('../src/app/main.js')
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it('logs error when bootstrap rejects', async () => {
    vi.resetModules()
    await vi.doMock('../src/app/bootstrap.js', () => ({ bootstrap: vi.fn(async () => { throw new Error('boom') }) }))
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    await import('../src/app/main.js')
    expect(spy).toHaveBeenCalled()
    const args = spy.mock.calls[0]
    expect(String(args[0])).toMatch(/Bootstrap failed/)
    spy.mockRestore()
  })
})
