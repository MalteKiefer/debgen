import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { generateRepositoryArtifacts, generateUpgradeCommands } from './generate'

const config = { release: 'trixie', architecture: 'amd64', productIds: ['brave-browser', 'docker-engine'] } as const

describe('release upgrade commands', () => {
  it('disables and re-enables the installed source files without changing them otherwise', () => {
    const directory = mkdtempSync(join(tmpdir(), 'debgen-upgrade-'))
    const files = generateRepositoryArtifacts(config).filter(file => file.filename.endsWith('.sources'))
    for (const file of files) writeFileSync(join(directory, file.filename), file.content)
    const run = (command: string) => execFileSync('bash', ['-c', command.split('\n')[0]!.replace('sudo ', '').replaceAll('/etc/apt/sources.list.d', directory)])
    const read = (name: string) => readFileSync(join(directory, name), 'utf8')
    const commands = generateUpgradeCommands(config)

    run(commands.disable)
    run(commands.disable)
    for (const file of files) expect(read(file.filename).match(/^Enabled: no$/gmu)).toHaveLength(1)
    run(commands.enable)
    for (const file of files) expect(read(file.filename)).toBe(file.content)
    rmSync(directory, { recursive: true })
  })

  it('removes every source and only keys that nothing else uses', () => {
    const { remove } = generateUpgradeCommands(config)
    for (const file of generateRepositoryArtifacts(config)) expect(remove).toContain(`/${file.filename}`)
    const keyLines = remove.split('\n').filter(line => line.startsWith('grep '))
    expect(keyLines.length).toBeGreaterThan(0)
    for (const line of keyLines) expect(line).toMatch(/^grep -rqF (\S+) \/etc\/apt\/sources\.list\* \|\| sudo rm -f \1$/u)
  })
})
