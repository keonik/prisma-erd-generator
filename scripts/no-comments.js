import { readFileSync } from 'node:fs'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const baselinePath = new URL('../comment-baseline.json', import.meta.url)
const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
const ignoreBaseline = process.env.COMMENT_BASELINE === 'off'

const directive =
    /^(\/\s*<reference|\s*((oxlint|eslint)-(disable|enable)|@ts-(expect-error|nocheck|check)|[#@]__PURE__|@vite-ignore|(oxfmt|prettier|biome)-ignore))/

export const isDirective = (comment) =>
    comment.type === 'Shebang' || directive.test(comment.value)

export default {
    meta: { name: 'local' },
    rules: {
        'no-comments': {
            create(context) {
                return {
                    Program(program) {
                        const file = relative(root, context.filename)
                        const comments = context.sourceCode
                            .getAllComments()
                            .filter((c) => !isDirective(c))
                        const allowed = ignoreBaseline
                            ? 0
                            : (baseline[file] ?? 0)
                        if (comments.length > allowed) {
                            for (const comment of comments) {
                                context.report({
                                    node: comment,
                                    message: `No new comments: ${file} has ${comments.length}, baseline allows ${allowed}. Put the reason in a name, a test, an ADR or a wiki decision page.`,
                                })
                            }
                        } else if (comments.length < allowed) {
                            context.report({
                                node: program,
                                message: `Stale comment baseline: ${file} has ${comments.length}, baseline says ${allowed}. Run \`bun run comments:baseline\`.`,
                            })
                        }
                    },
                }
            },
        },
    },
}
