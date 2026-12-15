import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import type { RenderContext } from '@/types/renderer'

/**
 * eel renderer: Mermaid syntax in, a standalone ~3 MB binary draws it.
 * No Node engine, no Puppeteer, no Chromium. https://github.com/keonik/eel
 */

const missingMessage = `prisma-erd-generator: the eel renderer could not find the \`eel\` binary.
Install it from https://github.com/keonik/eel/releases (or \`cargo install --git https://github.com/keonik/eel\`),
then put it on your PATH, or point at it with \`eelPath = "/path/to/eel"\` in the generator block
(the EEL_PATH environment variable works too).`

/** eelPath option, then EEL_PATH, then `eel` on PATH */
export const resolveBinary = (ctx: RenderContext): string =>
    ctx.config.eelPath || process.env.EEL_PATH || 'eel'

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
