import { realpathSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const path = new URL('../comment-baseline.json', import.meta.url)
const seed = process.argv.includes('--seed')
const old: Record<string, number> = seed ? {} : await Bun.file(path).json()
const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)))

const lint = Bun.spawnSync(
    [process.execPath, 'lint', '--no-script', '--format', 'json'],
    {
        cwd: root,
        env: { ...process.env, COMMENT_BASELINE: 'off' },
    }
)
const report = JSON.parse(lint.stdout.toString()) as
    | { filePath: string; messages: { ruleId: string | null }[] }[]
    | { diagnostics: { code: string; filename: string }[] }

const hits: string[] = Array.isArray(report)
    ? report.flatMap(({ filePath, messages }) =>
          messages
              .filter((m) => /^local[/(]no-comments/.test(m.ruleId ?? ''))
              .map(() => filePath)
      )
    : report.diagnostics
          .filter((d) => d.code === 'local(no-comments)')
          .map((d) => d.filename)

const counts: Record<string, number> = {}
for (const hit of hits) {
    const file = relative(root, resolve(root, hit))
    counts[file] = (counts[file] ?? 0) + 1
}

if (!seed && Object.keys(counts).length === 0)
    throw new Error(
        'bun lint listed no comments; refusing to empty the baseline'
    )

const next: Record<string, number> = {}
for (const file of Object.keys(seed ? counts : old).toSorted()) {
    const count = seed ? counts[file] : Math.min(old[file], counts[file] ?? 0)
    if (count > 0) next[file] = count
}

await Bun.write(path, JSON.stringify(next, null, 2) + '\n')
const total = (b: Record<string, number>) =>
    Object.values(b).reduce((a, n) => a + n, 0)
console.log(
    `comment baseline: ${total(old)} -> ${total(next)} in ${Object.keys(next).length} files`
)
