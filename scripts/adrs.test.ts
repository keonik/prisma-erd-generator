import { afterAll, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { governing, loadAdrs, problems } from './adrs'

const root = mkdtempSync(join(tmpdir(), 'adrs-'))
afterAll(() => rmSync(root, { recursive: true }))

const write = (path: string, text: string) => {
    mkdirSync(join(root, path, '..'), { recursive: true })
    writeFileSync(join(root, path), text)
}
const adr = (front: string) => `---\n${front}\n---\n\n# Title\n`

write('server/src/lib/dnc/gate.ts', '')
write('server/src/lib/sms.ts', '')
write(
    'docs/adr/0001-dnc.md',
    adr(
        'status: accepted\nsummary: DNC gate.\ngoverns:\n  - "server/src/lib/dnc/**"'
    )
)
write(
    'docs/adr/0002-sms.md',
    adr(
        'status: accepted\nsummary: SMS.\ngoverns:\n  - "server/src/lib/sms.ts"'
    )
)
write(
    'docs/adr/superseded/0003-old.md',
    adr('status: superseded by 0001\ngoverns:\n  - "server/src/lib/sms.ts"')
)
write('docs/adr/README.md', 'not an ADR')

test('a path lists only the live ADRs that govern it, never one in superseded/, a folder those governing anything inside', () => {
    const adrs = loadAdrs(root)
    const files = (paths: string[]) =>
        governing(root, adrs, paths).map((a) => a.file)
    expect(files(['server/src/lib/sms.ts'])).toEqual(['docs/adr/0002-sms.md'])
    expect(files(['server/src/lib/'])).toEqual([
        'docs/adr/0001-dnc.md',
        'docs/adr/0002-sms.md',
    ])
    expect(files(['client/src/main.tsx'])).toEqual([])
    expect(adrs.map((a) => a.file)).toEqual([
        'docs/adr/0001-dnc.md',
        'docs/adr/0002-sms.md',
    ])
})

test('the check passes a sound set and names a glob that matches nothing, a missing field, a retired ADR left in the folder or a reused number', () => {
    expect(problems(root, loadAdrs(root))).toEqual([])
    write(
        'docs/adr/0004-moved.md',
        adr('status: accepted\ngoverns:\n  - "server/src/gone.ts"')
    )
    write('docs/adr/0005-vague.md', adr('status: proposed'))
    write('docs/adr/0006-broken.md', adr('status: [accepted'))
    write('docs/adr/0007-stray.md', adr('status: superseded by 0002'))
    write('docs/adr/0009-gone.md', adr('status: retired'))
    write('docs/adr/0003-reused.md', adr('status: accepted'))
    write(
        'docs/adr/0008-scalar.md',
        adr('status: accepted\nsummary: S.\ngoverns: server/src/lib/sms.ts')
    )
    write(
        'docs/adr/NNNN-crlf.md',
        adr(
            'status: accepted\nsummary: S.\ngoverns:\n  - "server/src/lib/sms.ts"'
        ).replaceAll('\n', '\r\n')
    )
    expect(problems(root, loadAdrs(root))).toEqual([
        'docs/adr/0003-reused.md: number 0003 is already used in docs/adr/superseded/, and numbers are never reused',
        'docs/adr/0003-reused.md: no summary',
        'docs/adr/0003-reused.md: governs lists no files',
        'docs/adr/0004-moved.md: no summary',
        'docs/adr/0004-moved.md: governs "server/src/gone.ts" matches no file',
        'docs/adr/0005-vague.md: status must be accepted, retired or "superseded by NNNN"',
        expect.stringMatching(
            /^docs\/adr\/0006-broken\.md: invalid frontmatter: /
        ),
        'docs/adr/0007-stray.md: status is superseded by 0002, so it belongs in docs/adr/superseded/',
        'docs/adr/0008-scalar.md: invalid frontmatter: governs must be a list of strings',
        'docs/adr/0009-gone.md: status is retired, so it belongs in docs/adr/superseded/',
    ])
})
