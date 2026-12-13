import { describe, expect, it } from 'vitest'
import { Shell } from './index.ts'

const node = (code: string) => ['-e', code]
const forever = node('setInterval(() => {}, 1000)')

describe('ShellProcess', () => {
  it('exposes the child on every runner and resolves as before', async () => {
    const running = [Shell.run, Shell.sh, Shell.sho, Shell.ok, Shell.io].map((r) => r('node', node('')))
    for (const p of running) expect(p.pid).toBeTypeOf('number')
    const [run, sh, sho, ok, io] = await Promise.all(running)
    expect([run, sh, sho, ok, io]).toMatchObject([{ code: 0 }, { code: 0 }, '', true, { code: 0 }])
  })

  it('streams stdout while still capturing it', async () => {
    const p = Shell.sho('node', node("process.stdout.write('hi')"))
    let live = ''
    p.stdout?.on('data', (chunk) => (live += chunk))
    expect(await p).toBe('hi')
    expect(live).toBe('hi')
  })

  it('can be killed through a derived runner', async () => {
    const p = Shell.sh('node', forever)
    expect(p.kill()).toBe(true)
    await expect(p).rejects.toThrow('killed by SIGTERM')
  })

  it('rejects when the child cannot be started', async () => {
    await expect(Shell.run('definitely-not-a-command')).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(Shell.ok('definitely-not-a-command')).resolves.toBe(false)
  })

  it('survives a child that exits without reading its input', async () => {
    await expect(Shell.ok('node', node(''), { input: 'x'.repeat(10_000_000) })).resolves.toBe(true)
  })
})
