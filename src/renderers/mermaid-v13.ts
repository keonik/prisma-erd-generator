import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import type { RenderContext } from '@/types/renderer'
import { flattenSvg } from './flatten-svg'

interface MermaidV13 {
    initialize(config: Record<string, unknown>): void
    render(id: string, text: string): Promise<{ svg: string }>
    renderSync?: unknown
}

interface ResvgModule {
    Resvg: new (
        svg: string,
        options: Record<string, unknown>
    ) => { render(): { asPng(): Buffer } }
}

export interface MermaidV13Deps {
    loadMermaid(): Promise<MermaidV13>
    loadResvg(): Promise<ResvgModule>
}

const missingMermaidMessage = `
prisma-erd-generator: the mermaid-v13 renderer needs mermaid 13 or newer.

    npm i -D mermaid@v13-beta --save-exact

It is optional, so it is not installed for everyone. It needs no browser.
`

const wrongMermaidVersionMessage = `
prisma-erd-generator: the mermaid-v13 renderer found a "mermaid" package older than 13.

Mermaid 12 and earlier need a browser DOM to render. Install v13 where this
generator can resolve it:

    npm i -D mermaid@v13-beta --save-exact
    npm ls mermaid

If @mermaid-js/mermaid-cli hoisted its own copy of mermaid, the version at the
top of \`npm ls mermaid\` is the one that is used.
`

const missingResvgMessage = `
prisma-erd-generator: PNG output from the mermaid-v13 renderer needs @resvg/resvg-js.

    npm i -D @resvg/resvg-js

It is a prebuilt native module of about 3 MB and pulls in no browser. SVG output does not need it.
`

const MERMAID_PACKAGE = 'mermaid'
const RESVG_PACKAGE = '@resvg/resvg-js'

const defaultDeps: MermaidV13Deps = {
    async loadMermaid() {
        let loaded: { default?: MermaidV13 } & Partial<MermaidV13>
        try {
            loaded = await import(MERMAID_PACKAGE)
        } catch {
            throw new Error(missingMermaidMessage)
        }
        return (loaded.default ?? loaded) as MermaidV13
    },
    async loadResvg() {
        try {
            return (await import(RESVG_PACKAGE)) as ResvgModule
        } catch {
            throw new Error(missingResvgMessage)
        }
    },
}

const MAX_PNG_PIXELS = 50_000_000
const PNG_SCALE = 2

export function pngZoom(area: number): number {
    if (!(area > 0)) return PNG_SCALE
    return Math.min(PNG_SCALE, Math.sqrt(MAX_PNG_PIXELS / area))
}

function fontFiles(): string[] {
    const files = ['Arimo.ttf', 'NotoEmoji.ttf']
    let directory = __dirname
    for (let depth = 0; depth < 5; depth++) {
        const candidate = path.join(directory, 'fonts')
        if (files.every((file) => fs.existsSync(path.join(candidate, file)))) {
            return files.map((file) => path.join(candidate, file))
        }
        directory = path.dirname(directory)
    }
    throw new Error(
        'prisma-erd-generator: could not find its bundled fonts directory'
    )
}

export function withLayoutDirection(
    source: string,
    config: Record<string, unknown>
): string {
    const direction = (config.er as { layoutDirection?: unknown } | undefined)
        ?.layoutDirection
    if (typeof direction !== 'string' || !/^(TB|BT|LR|RL)$/.test(direction)) {
        return source
    }
    if (/^\s*direction\s/m.test(source)) return source
    return source.replace(
        /^(\s*erDiagram[^\n]*\n)/,
        `$1  direction ${direction}\n`
    )
}

async function loadMermaidConfig(ctx: RenderContext) {
    const defaults: Record<string, unknown> = {
        deterministicIds: true,
        maxTextSize: 90000,
        er: { useMaxWidth: true },
        htmlLabels: false,
        theme: ctx.theme,
    }
    if (!ctx.config?.mermaidConfig) return defaults

    const configPath = path.resolve(ctx.config.mermaidConfig)
    const imported = await import(pathToFileURL(configPath).href)
    const userConfig = imported.default ?? imported
    if (ctx.debug) console.log('imported mermaid config: ', userConfig)
    return { ...defaults, ...userConfig }
}

export async function writeMermaidV13(
    mermaid: string,
    ctx: RenderContext,
    deps: MermaidV13Deps = defaultDeps
): Promise<void> {
    const { output } = ctx

    if (output.endsWith('.md')) {
        return fs.writeFileSync(output, `\`\`\`mermaid\n${mermaid}\`\`\`\n`)
    }
    if (output.endsWith('.mmd')) return fs.writeFileSync(output, mermaid)

    const engine = await deps.loadMermaid()
    if (typeof engine.renderSync !== 'function') {
        throw new Error(wrongMermaidVersionMessage)
    }
    const config = await loadMermaidConfig(ctx)
    engine.initialize(config)

    let rendered: { svg: string }
    try {
        rendered = await engine.render(
            'prisma-erd',
            withLayoutDirection(mermaid, config)
        )
    } catch (error) {
        throw new Error(
            `Issue generating ER Diagram with mermaid v13: ${
                error instanceof Error ? error.message : String(error)
            }`
        )
    }

    const { svg, background } = flattenSvg(rendered.svg)

    if (output.endsWith('.svg')) return fs.writeFileSync(output, svg)

    const { Resvg } = await deps.loadResvg()
    const viewBox = svg.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/)
    const area = viewBox ? Number(viewBox[1]) * Number(viewBox[2]) : 0
    const zoom = pngZoom(area)

    const png = new Resvg(svg, {
        background,
        fitTo: { mode: 'zoom', value: zoom },
        font: {
            fontFiles: fontFiles(),
            loadSystemFonts: false,
            defaultFontFamily: 'Arimo',
        },
    })
        .render()
        .asPng()
    fs.writeFileSync(output, png)
}
