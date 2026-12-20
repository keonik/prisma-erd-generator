import * as child_process from 'node:child_process'
import { test, expect } from 'bun:test'

test('Support unique names. Starting issue https://github.com/keonik/prisma-erd-generator/issues/127', async () => {
    const fileName = 'unique-names.svg'
    const folderName = '__tests__'
    child_process.execSync(`rm -f ${folderName}/${fileName}`)
    child_process.execSync(
        'prisma generate --schema ./prisma/unique-names.prisma'
    )
    const svgContent = child_process
        .execSync(`cat ${folderName}/${fileName}`)
        .toString()
    expect(svgContent).toContain('[Production$My Table]')

    expect(svgContent).toMatch(/<tspan[^>]*>id<\/tspan>/)
})
