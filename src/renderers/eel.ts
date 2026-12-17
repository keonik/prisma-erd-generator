import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import type { RenderContext } from '@/types/renderer'

/**
 * eel renderer: Mermaid syntax in, a standalone ~3 MB binary draws it.
 * No Node engine, no Puppeteer, no Chromium. https://github.com/keonik/eel
 */

const missingMessage = `prisma-erd-generator: the eel renderer could not find the \`eel\` binary.
Install it with \`npm i -D @keonik/eel\`, \`cargo install eel\`, or a release binary from
https://github.com/keonik/eel/releases (on your PATH), or point at it with \`eelPath = "/path/to/eel"\` in the generator block
(the EEL_PATH environment variable works too).`

const exe = process.platform === 'win32' ? 'eel.cmd' : 'eel'

/** The eel an installed `@keonik/eel` package provides, if any */
const installedBinary = (): string | undefined => {
    const roots = [process.cwd()]
    try {
        const pkg = createRequire(path.join(process.cwd(), 'noop.js')).resolve(
            '@keonik/eel/package.json'
        )
        // <root>/node_modules/@keonik/eel/package.json -> <root>/node_modules/.bin
        roots.unshift(path.resolve(path.dirname(pkg), '..', '..', '..'))
    } catch {}
    for (const root of roots) {
        const bin = path.join(root, 'node_modules', '.bin', exe)
        if (fs.existsSync(bin)) return bin
    }
}

/** eelPath option, EEL_PATH, an installed @keonik/eel, then `eel` on PATH */
export const resolveBinary = (ctx: RenderContext): string =>
    ctx.config.eelPath || process.env.EEL_PATH || installedBinary() || 'eel'

/** eel's theme names match mermaid's four built-ins */
const themeArgs = (theme: string): string[] =>
    ['default', 'forest', 'dark', 'neutral'].includes(theme)
        ? ['--theme', theme]
        : []

export function writeEel(mermaid: string, ctx: RenderContext): void {
    const { output } = ctx

    // Text output needs no engine at all.
    if (output.endsWith('.md')) {
        return fs.writeFileSync(output, `\`\`\`mermaid\n${mermaid}\`\`\`\n`)
    }
    if (output.endsWith('.mmd')) return fs.writeFileSync(output, mermaid)

    const input = path.join(ctx.tmpDir, 'eel-input.mmd')
    fs.writeFileSync(input, mermaid)

    const args = [input, '-o', output, ...themeArgs(ctx.theme)]
    if (ctx.config.eelFast === 'true') args.push('--fast')

    const result = spawnSync(resolveBinary(ctx), args, { encoding: 'utf8' })
    if (
        (result.error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT'
    ) {
        throw new Error(missingMessage)
    }
    if (result.error) {
        throw new Error(
            `Issue generating ER Diagram with eel: ${result.error.message}`
        )
    }
    if (result.status !== 0) {
        throw new Error(
            `Issue generating ER Diagram with eel: ${(
                result.stderr || result.stdout
            ).trim()}`
        )
    }
    if (ctx.debug && result.stdout) console.log(result.stdout.trim())
}
