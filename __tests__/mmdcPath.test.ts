import * as child_process from 'node:child_process'
import { test, expect } from 'bun:test'

test('setting mmdcPath works', async () => {
    const fileName = 'mmdcPath.svg'
    const folderName = '__tests__'
    child_process.execSync(`rm -f ${folderName}/${fileName}`)
    child_process.execSync('prisma generate --schema ./prisma/mmdcPath.prisma')
    const svgContent = child_process
        .execSync(`cat ${folderName}/${fileName}`)
        .toString()
    expect(svgContent).toContain('users')

    expect(svgContent).toMatch(/<tspan[^>]*>id<\/tspan>/)
})
