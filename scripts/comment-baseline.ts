const path = new URL('../comment-baseline.json', import.meta.url)
const old: Record<string, number> = await Bun.file(path).json()

const lint = Bun.spawnSync(
    ['oxlint', '-A', 'all', '-D', 'local/no-comments', '-f', 'json'],
    {
        cwd: new URL('..', import.meta.url).pathname,
        env: { ...process.env, COMMENT_BASELINE: 'off' },
    }
)
const { diagnostics } = JSON.parse(lint.stdout.toString()) as {
    diagnostics: { code: string; filename: string }[]
}

if (diagnostics.length === 0)
    throw new Error('oxlint listed no comments; refusing to empty the baseline')

const counts: Record<string, number> = {}
for (const d of diagnostics) {
    if (d.code === 'local(no-comments)')
        counts[d.filename] = (counts[d.filename] ?? 0) + 1
}

const next: Record<string, number> = {}
for (const file of Object.keys(old).toSorted()) {
    const count = Math.min(old[file], counts[file] ?? 0)
    if (count > 0) next[file] = count
}

await Bun.write(path, JSON.stringify(next, null, 2) + '\n')
const total = (b: Record<string, number>) =>
    Object.values(b).reduce((a, n) => a + n, 0)
console.log(
    `comment baseline: ${total(old)} -> ${total(next)} in ${Object.keys(next).length} files`
)
