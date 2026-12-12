import fs from 'node:fs'
import path from 'node:path'
import type { GeneratorOptions } from '@prisma/generator-helper'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import generate from '../src/generate'
import {
    pngZoom,
    withLayoutDirection,
    writeMermaidV13,
    type MermaidV13Deps,
} from '../src/renderers/mermaid-v13'
import type { RenderContext } from '../types/renderer'

const tmpDir = path.join(__dirname, 'tmp-mermaid-v13')

const diagram = `erDiagram
  "users" {
    Int id PK "🗝️"
    String email
  }
  "Post" {
    Int id PK "🗝️"
    Int authorId
  }
  "Post" }o--|| "users" : "author"
`

// mermaid v13 under an alias: the repo's own `mermaid` is v12, kept for types
const realDeps: MermaidV13Deps = {
    loadMermaid: async () => (await import('mermaid-v13')).default as never,
    loadResvg: async () => (await import('@resvg/resvg-js')) as never,
}

const context = (output: string, theme = 'forest'): RenderContext => ({
    output,
    config: {},
    tmpDir,
    debug: false,
    theme,
})

const PNG_SIGNATURE = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
])

describe('mermaid-v13 renderer', () => {
    beforeEach(() => {
        fs.rmSync(tmpDir, { recursive: true, force: true })
        fs.mkdirSync(tmpDir, { recursive: true })
    })
    afterEach(() => {
        fs.rmSync(tmpDir, { recursive: true, force: true })
    })

    it('writes a self-contained SVG with no CSS variables', async () => {
        const output = path.join(tmpDir, 'erd.svg')
        await writeMermaidV13(diagram, context(output), realDeps)

        const svg = fs.readFileSync(output, 'utf8')
        expect(svg).toContain('<svg')
        expect(svg).toContain('users')
        // plain <text>, as the mermaid renderer promises (#245)
        expect(svg).not.toContain('foreignObject')
        // what makes v13's raw SVG unreadable outside a browser
        expect(svg).not.toContain('var(')
        expect(svg).not.toContain('color(from')
        expect(svg).not.toContain('hsl(from')
    })

    it('writes a PNG whose size follows the diagram', async () => {
        const output = path.join(tmpDir, 'erd.png')
        await writeMermaidV13(diagram, context(output), realDeps)

        const png = fs.readFileSync(output)
        expect(png.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true)
        const width = png.readUInt32BE(16)
        const height = png.readUInt32BE(20)
        expect(width).toBeGreaterThan(100)
        expect(height).toBeGreaterThan(100)
    })

    it('renders each named theme', async () => {
        for (const theme of ['forest', 'default', 'dark', 'neutral']) {
            const output = path.join(tmpDir, `${theme}.png`)
            await writeMermaidV13(diagram, context(output, theme), realDeps)
            expect(fs.statSync(output).size).toBeGreaterThan(1000)
        }
    })

    it('does not touch the engine for .md and .mmd output', async () => {
        const explode: MermaidV13Deps = {
            loadMermaid: async () => {
                throw new Error('engine must not load')
            },
            loadResvg: async () => {
                throw new Error('resvg must not load')
            },
        }
        const md = path.join(tmpDir, 'erd.md')
        const mmd = path.join(tmpDir, 'erd.mmd')
        await writeMermaidV13(diagram, context(md), explode)
        await writeMermaidV13(diagram, context(mmd), explode)

        expect(
            fs.readFileSync(md, 'utf8').startsWith('```mermaid\nerDiagram')
        ).toBe(true)
        expect(fs.readFileSync(mmd, 'utf8')).toBe(diagram)
    })

    it('does not need resvg for SVG output', async () => {
        const output = path.join(tmpDir, 'erd.svg')
        await writeMermaidV13(diagram, context(output), {
            ...realDeps,
            loadResvg: async () => {
                throw new Error('resvg must not load')
            },
        })

        expect(fs.existsSync(output)).toBe(true)
    })

    it('explains how to fix an older mermaid', async () => {
        const v12Like: MermaidV13Deps = {
            ...realDeps,
            loadMermaid: async () =>
                ({
                    initialize() {},
                    render: async () => ({ svg: '' }),
                }) as never,
        }

        await expect(
            writeMermaidV13(
                diagram,
                context(path.join(tmpDir, 'erd.svg')),
                v12Like
            )
        ).rejects.toThrow(/older than 13[\s\S]*mermaid@v13-beta/)
    })

    it('finds the older mermaid that this repo itself installs', async () => {
        // no injected deps: `import("mermaid")` resolves to the dev dependency, v12
        await expect(
            writeMermaidV13(diagram, context(path.join(tmpDir, 'erd.svg')))
        ).rejects.toThrow(/older than 13/)
    })

    it('wraps a parse failure with the engine that produced it', async () => {
        await expect(
            writeMermaidV13(
                'erDiagram\n  this is not valid ((',
                context(path.join(tmpDir, 'erd.svg')),
                realDeps
            )
        ).rejects.toThrow(/mermaid v13/)
    })

    it('applies a user mermaidConfig on top of the defaults', async () => {
        const configPath = path.join(tmpDir, 'mermaid.config.cjs')
        fs.writeFileSync(configPath, 'module.exports = { theme: "dark" }')
        const output = path.join(tmpDir, 'erd.svg')
        await writeMermaidV13(
            diagram,
            {
                ...context(output, 'forest'),
                config: { mermaidConfig: configPath },
            },
            realDeps
        )

        // dark theme paints the diagram's own background; forest would be white
        const svg = fs.readFileSync(output, 'utf8')
        expect(svg).toContain('#13141f')
    })
})

describe('withLayoutDirection', () => {
    beforeEach(() => {
        fs.rmSync(tmpDir, { recursive: true, force: true })
        fs.mkdirSync(tmpDir, { recursive: true })
    })
    afterEach(() => {
        fs.rmSync(tmpDir, { recursive: true, force: true })
    })

    it('turns v12 er.layoutDirection into a direction statement', () => {
        const out = withLayoutDirection('erDiagram\n  A ||--o{ B : x\n', {
            er: { layoutDirection: 'LR' },
        })

        expect(out).toBe('erDiagram\n  direction LR\n  A ||--o{ B : x\n')
    })

    it('leaves the diagram alone without a usable setting or with its own direction', () => {
        const source = 'erDiagram\n  direction BT\n  A ||--o{ B : x\n'

        expect(
            withLayoutDirection(source, { er: { layoutDirection: 'LR' } })
        ).toBe(source)
        expect(withLayoutDirection(source, {})).toBe(source)
        expect(
            withLayoutDirection('erDiagram\n', {
                er: { layoutDirection: 'sideways' },
            })
        ).toBe('erDiagram\n')
    })

    it('changes the layout v13 draws', async () => {
        const dimensions = async (layoutDirection: string) => {
            const configPath = path.join(tmpDir, `dir-${layoutDirection}.cjs`)
            fs.writeFileSync(
                configPath,
                `module.exports = { er: { layoutDirection: "${layoutDirection}" } }`
            )
            const output = path.join(tmpDir, `dir-${layoutDirection}.svg`)
            await writeMermaidV13(
                'erDiagram\n  A ||--o{ B : x\n  B ||--o{ C : y\n',
                { ...context(output), config: { mermaidConfig: configPath } },
                realDeps
            )
            const box = fs
                .readFileSync(output, 'utf8')
                .match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/)
            return { width: Number(box?.[1]), height: Number(box?.[2]) }
        }
        const lr = await dimensions('LR')
        const tb = await dimensions('TB')

        expect(lr.width).toBeGreaterThan(lr.height)
        expect(tb.height).toBeGreaterThan(tb.width)
    })
})

describe('pngZoom', () => {
    it('renders at 2x when the diagram is small', () => {
        expect(pngZoom(800 * 600)).toBe(2)
    })

    it('scales a huge diagram down to the pixel budget', () => {
        // 40k x 16k user units, like a 100-model schema
        const zoom = pngZoom(40_000 * 16_000)
        expect(zoom).toBeLessThan(0.3)
        expect(40_000 * zoom * 16_000 * zoom).toBeLessThanOrEqual(
            50_000_000 * 1.001
        )
    })

    it('falls back to 2x when the size is unknown', () => {
        expect(pngZoom(0)).toBe(2)
        expect(pngZoom(Number.NaN)).toBe(2)
    })
})

describe('mermaid-v13 through generate()', () => {
    const datamodel = `model User {\n  id Int @id\n}\n`
    const dmmf = {
        enums: [],
        types: [],
        models: [
            {
                name: 'User',
                dbName: null,
                fields: [
                    {
                        name: 'id',
                        hasDefaultValue: false,
                        isGenerated: false,
                        isId: true,
                        isList: false,
                        isReadOnly: false,
                        isRequired: true,
                        isUnique: false,
                        isUpdatedAt: false,
                        kind: 'scalar',
                        type: 'Int',
                    },
                ],
                primaryKey: null,
                uniqueFields: [],
                uniqueIndexes: [],
            },
        ],
    }

    const run = (output: string) =>
        generate({
            generator: {
                name: 'erd',
                provider: { fromEnvVar: null, value: 'prisma-erd-generator' },
                output: { fromEnvVar: null, value: output },
                config: { renderer: 'mermaid-v13' },
                binaryTargets: [],
                previewFeatures: [],
                sourceFilePath: 'schema.prisma',
            },
            otherGenerators: [],
            schemaPath: 'schema.prisma',
            dmmf: { datamodel: JSON.parse(JSON.stringify(dmmf)) },
            datasources: [],
            datamodel,
            version: 'test',
        } as unknown as GeneratorOptions)

    beforeEach(() => {
        fs.rmSync(tmpDir, { recursive: true, force: true })
        fs.mkdirSync(tmpDir, { recursive: true })
    })
    afterEach(() => {
        fs.rmSync(tmpDir, { recursive: true, force: true })
    })

    it('is a registered renderer that writes mermaid text without any engine', async () => {
        const output = path.join(tmpDir, 'erd.mmd')
        await run(output)

        expect(fs.readFileSync(output, 'utf8')).toContain('"User" {')
    })

    it('rejects PDF, which it cannot produce', async () => {
        await expect(run(path.join(tmpDir, 'erd.pdf'))).rejects.toThrow(
            /mermaid-v13 renderer cannot write "\.pdf"/
        )
    })
})
