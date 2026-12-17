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

/**
 * The launcher of an installed `@keonik/eel` package, if the project has one.
 * The package ships `bin/eel.js`, which runs (and on first use downloads) the
 * native binary, so it is run through node.
 */
const installedLauncher = (): string | undefined => {
    try {
        const pkg = createRequire(path.join(process.cwd(), 'noop.js')).resolve(
            '@keonik/eel/package.json'
        )
        const launcher = path.join(path.dirname(pkg), 'bin', 'eel.js')
        if (fs.existsSync(launcher)) return launcher
    } catch {}
}

/** eelPath option, EEL_PATH, an installed @keonik/eel, then `eel` on PATH */
export const resolveBinary = (ctx: RenderContext): string =>
    ctx.config.eelPath || process.env.EEL_PATH || installedLauncher() || 'eel'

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

    const binary = resolveBinary(ctx)
    const result = binary.endsWith('eel.js')
        ? spawnSync(process.execPath, [binary, ...args], { encoding: 'utf8' })
        : spawnSync(binary, args, { encoding: 'utf8' })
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
