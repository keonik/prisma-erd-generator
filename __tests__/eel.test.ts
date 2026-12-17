import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resolveBinary, writeEel } from '../src/renderers/eel'
import type { RenderContext } from '../types/renderer'

const tmpDir = path.join(__dirname, 'tmp-eel')

const diagram = `erDiagram
  "users" {
    Int id PK "🗝️"
  }
  "Post" {
    Int id PK "🗝️"
  }
  "Post" }o--|| "users" : "author"
`

const ctx = (output: string, config = {}, theme = 'forest'): RenderContext => ({
    output,
    config: config as RenderContext['config'],
    tmpDir,
    debug: false,
    theme,
})

describe('eel renderer', () => {
    beforeEach(() => {
        fs.rmSync(tmpDir, { recursive: true, force: true })
        fs.mkdirSync(tmpDir, { recursive: true })
    })
    afterEach(() => {
        fs.rmSync(tmpDir, { recursive: true, force: true })
        delete process.env.EEL_PATH
        vi.restoreAllMocks()
    })

    it('writes mermaid text without running the binary', () => {
        const md = path.join(tmpDir, 'erd.md')
        writeEel(diagram, ctx(md, { eelPath: '/nonexistent' }))
        expect(fs.readFileSync(md, 'utf8')).toBe(
            `\`\`\`mermaid\n${diagram}\`\`\`\n`
        )
    })

    it('prefers eelPath, then EEL_PATH, then PATH', () => {
        expect(resolveBinary(ctx('x.svg', { eelPath: '/a' }))).toBe('/a')
        process.env.EEL_PATH = '/b'
        expect(resolveBinary(ctx('x.svg'))).toBe('/b')
        delete process.env.EEL_PATH
        expect(resolveBinary(ctx('x.svg'))).toBe('eel')
    })

    it('finds an installed @keonik/eel after eelPath and EEL_PATH, before PATH', () => {
        const pkgDir = path.join(tmpDir, 'node_modules', '@keonik', 'eel')
        const launcher = path.join(pkgDir, 'bin', 'eel.js')
        fs.mkdirSync(path.dirname(launcher), { recursive: true })
        fs.writeFileSync(
            path.join(pkgDir, 'package.json'),
            JSON.stringify({ name: '@keonik/eel', version: '0.0.0' })
        )
        fs.writeFileSync(launcher, '')
        vi.spyOn(process, 'cwd').mockReturnValue(tmpDir)
        expect(fs.realpathSync(resolveBinary(ctx('x.svg')))).toBe(
            fs.realpathSync(launcher)
        )
        process.env.EEL_PATH = '/b'
        expect(resolveBinary(ctx('x.svg'))).toBe('/b')
        expect(resolveBinary(ctx('x.svg', { eelPath: '/a' }))).toBe('/a')
    })

    it.skipIf(process.platform === 'win32')(
        'runs the installed package launcher through node',
        () => {
            const pkgDir = path.join(tmpDir, 'node_modules', '@keonik', 'eel')
            fs.mkdirSync(path.join(pkgDir, 'bin'), { recursive: true })
            fs.writeFileSync(
                path.join(pkgDir, 'package.json'),
                JSON.stringify({ name: '@keonik/eel', version: '0.0.0' })
            )
            fs.writeFileSync(
                path.join(pkgDir, 'bin', 'eel.js'),
                `require('node:fs').copyFileSync(process.argv[2], process.argv[4])`
            )
            vi.spyOn(process, 'cwd').mockReturnValue(tmpDir)
            const output = path.join(tmpDir, 'erd.svg')
            writeEel(diagram, ctx(output))
            expect(fs.readFileSync(output, 'utf8')).toBe(diagram)
        }
    )

    it('explains how to install the binary when it is missing', () => {
        expect(() =>
            writeEel(
                diagram,
                ctx(path.join(tmpDir, 'erd.svg'), {
                    eelPath: path.join(tmpDir, 'nope'),
                })
            )
        ).toThrow(/npm i -D @keonik\/eel/)
    })

    it.skipIf(process.platform === 'win32')(
        'passes the diagram, output, theme and fast flag to the binary',
        () => {
            const stub = path.join(tmpDir, 'stub.sh')
            const log = path.join(tmpDir, 'args.txt')
            fs.writeFileSync(
                stub,
                `#!/bin/sh\necho "$@" > "${log}"\ncp "$1" "$3"\n`,
                { mode: 0o755 }
            )
            const output = path.join(tmpDir, 'erd.svg')
            writeEel(
                diagram,
                ctx(output, { eelPath: stub, eelFast: 'true' }, 'dark')
            )
            const args = fs.readFileSync(log, 'utf8')
            expect(args).toContain('-o ' + output)
            expect(args).toContain('--theme dark')
            expect(args).toContain('--fast')
            expect(fs.readFileSync(output, 'utf8')).toBe(diagram)
        }
    )

    it.skipIf(process.platform === 'win32')(
        "surfaces the binary's own error text",
        () => {
            const stub = path.join(tmpDir, 'fail.sh')
            fs.writeFileSync(
                stub,
                `#!/bin/sh\necho "bad input" >&2\nexit 1\n`,
                {
                    mode: 0o755,
                }
            )
            expect(() =>
                writeEel(
                    diagram,
                    ctx(path.join(tmpDir, 'erd.svg'), { eelPath: stub })
                )
            ).toThrow(/with eel: bad input/)
        }
    )

    // end to end, only when a real binary is available
    const real = process.env.EEL_PATH_FOR_TESTS
    it.skipIf(!real)('draws an SVG and a PNG with the real binary', () => {
        for (const ext of ['svg', 'png']) {
            const output = path.join(tmpDir, `erd.${ext}`)
            writeEel(diagram, ctx(output, { eelPath: real }))
            expect(fs.statSync(output).size).toBeGreaterThan(500)
        }
        expect(fs.readFileSync(path.join(tmpDir, 'erd.svg'), 'utf8')).toContain(
            '<svg'
        )
    })
})
