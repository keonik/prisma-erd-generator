import * as child_process from 'node:child_process'
import { test, expect } from 'bun:test'

test('id not override before key name', async () => {
    const fileName = '138.svg'
    const folderName = '__tests__'
    child_process.execSync(`rm -f ${folderName}/${fileName}`)
    child_process.execSync(
        'prisma generate --schema ./prisma/issues/138.prisma'
    )
    const svgContent = child_process
        .execSync(`cat ${folderName}/${fileName}`)
        .toString()
    expect(svgContent).toContain('User')
    expect(svgContent).toContain('UserSetting')

    expect(svgContent).toMatch(/<tspan[^>]*>id<\/tspan>/)

    expect(svgContent).toMatch(/<tspan[^>]*>user_id<\/tspan>/)
    expect(svgContent).toMatch(/<tspan[^>]*>user<\/tspan>/)
})
