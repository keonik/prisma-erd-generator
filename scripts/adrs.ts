import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

export type Adr = {
    file: string
    title: string
    status?: string
    invalid?: string
    summary?: string
    governs: string[]
}

const ADR_DIR = 'docs/adr'
const SUPERSEDED_DIR = `${ADR_DIR}/superseded`
const NUMBERED = /^(\d{4}|NNNN)-.+\.md$/

export function readAdr(root: string, file: string): Adr {
    const text = readFileSync(join(root, file), 'utf8')
    const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)
    const title = text.match(/^# (.+)$/m)?.[1] ?? file
    let meta: Partial<Adr>
    try {
        meta = (front ? Bun.YAML.parse(front[1]) : {}) as Partial<Adr>
    } catch (error) {
        return { file, title, governs: [], invalid: (error as Error).message }
    }
    const governs = meta.governs ?? []
    if (
        !Array.isArray(governs) ||
        governs.some((glob) => typeof glob !== 'string')
    )
        return {
            file,
            title,
            governs: [],
            invalid: 'governs must be a list of strings',
        }
    return { file, title, status: meta.status, summary: meta.summary, governs }
}

export function loadAdrs(root: string): Adr[] {
    return readdirSync(join(root, ADR_DIR))
        .filter((name) => NUMBERED.test(name))
        .toSorted()
        .map((name) => readAdr(root, `${ADR_DIR}/${name}`))
}

const STATUS = /^(accepted|retired|superseded by \d{4})$/

function supersededNumbers(root: string): Set<string> {
    try {
        return new Set(
            readdirSync(join(root, SUPERSEDED_DIR))
                .filter((name) => NUMBERED.test(name))
                .map((name) => name.slice(0, 4))
        )
    } catch {
        return new Set()
    }
}

const active = (adr: Adr) => adr.status === 'accepted'

export function governedFiles(root: string, adr: Adr): string[] {
    return adr.governs.flatMap((glob) => [
        ...new Bun.Glob(glob).scanSync({ cwd: root, onlyFiles: true }),
    ])
}

export function problems(root: string, adrs: Adr[]): string[] {
    const found: string[] = []
    const retiredNumbers = supersededNumbers(root)
    for (const adr of adrs) {
        const number = adr.file.match(/\/(\d{4})-/)?.[1]
        if (number && retiredNumbers.has(number))
            found.push(
                `${adr.file}: number ${number} is already used in ${SUPERSEDED_DIR}/, and numbers are never reused`
            )
        if (adr.invalid) {
            found.push(`${adr.file}: invalid frontmatter: ${adr.invalid}`)
            continue
        }
        if (!adr.status || !STATUS.test(adr.status)) {
            found.push(
                `${adr.file}: status must be accepted, retired or "superseded by NNNN"`
            )
            continue
        }
        if (!active(adr)) {
            found.push(
                `${adr.file}: status is ${adr.status}, so it belongs in ${SUPERSEDED_DIR}/`
            )
            continue
        }
        if (!adr.summary) found.push(`${adr.file}: no summary`)
        if (adr.governs.length === 0)
            found.push(`${adr.file}: governs lists no files`)
        for (const glob of adr.governs) {
            if (
                new Bun.Glob(glob)
                    .scanSync({ cwd: root, onlyFiles: true })
                    .next().done
            )
                found.push(`${adr.file}: governs "${glob}" matches no file`)
        }
    }
    return found
}

export function governing(root: string, adrs: Adr[], paths: string[]): Adr[] {
    return adrs.filter(
        (adr) =>
            active(adr) &&
            governedFiles(root, adr).some((file) =>
                paths.some(
                    (path) =>
                        file === path ||
                        file.startsWith(`${path.replace(/\/$/, '')}/`)
                )
            )
    )
}

function changedFiles(root: string): string[] {
    const git = (...args: string[]) => {
        const run = Bun.spawnSync(['git', ...args], { cwd: root })
        return run.success
            ? run.stdout.toString().split('\n').filter(Boolean)
            : []
    }
    const base =
        git('merge-base', 'origin/main', 'HEAD')[0] ??
        git('merge-base', 'main', 'HEAD')[0]
    if (!base) {
        console.error(
            'No merge-base with origin/main or main. Run `git fetch origin main`.'
        )
        process.exit(2)
    }
    return [
        ...new Set([
            ...git('diff', '--name-only', base),
            ...git('ls-files', '--others', '--exclude-standard'),
        ]),
    ]
}

if (import.meta.main) {
    const root = resolve(import.meta.dir, '..')
    const args = process.argv.slice(2)
    const adrs = loadAdrs(root)

    if (args[0] === '--check') {
        const found = problems(root, adrs)
        for (const line of found) console.error(line)
        if (found.length > 0) {
            console.error(
                `\n${found.length} ADR problem(s). See docs/adr/README.md for the frontmatter.`
            )
            process.exit(1)
        }
        process.exit(0)
    }

    const paths =
        args[0] === '--changed'
            ? changedFiles(root)
            : args.map((path) => relative(root, resolve(process.cwd(), path)))
    const outside = paths.filter((path) => path.startsWith('..'))
    if (outside.length > 0) {
        console.error(`Outside the repo: ${outside.join(', ')}`)
        process.exit(2)
    }
    if (paths.length === 0) {
        console.error('usage: bun run adrs <path…> | --changed | --check')
        process.exit(2)
    }
    const width = Math.max(0, ...adrs.map((adr) => adr.file.length))
    const found = governing(root, adrs, paths)
    if (found.length === 0)
        console.log(`No ADR governs ${paths.length} path(s).`)
    for (const adr of found) {
        console.log(`${adr.file.padEnd(width)}  ${adr.summary ?? adr.title}`)
    }
}
