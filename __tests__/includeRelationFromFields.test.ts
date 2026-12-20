import * as child_process from 'node:child_process'
import { test, expect } from 'bun:test'

test('include-relation-from-fields.prisma', async () => {
    const fileName = 'includeRelationFromFields.svg'
    const folderName = '__tests__'
    child_process.execSync(`rm -f ${folderName}/${fileName}`)
    child_process.execSync(
        'prisma generate --schema ./prisma/include-relation-from-fields.prisma'
    )
    const listFile = child_process.execSync(`ls -la ${folderName}/${fileName}`)
    expect(listFile.toString()).toContain(fileName)

    const svgAsString = child_process
        .execSync(`cat ${folderName}/${fileName}`)
        .toString()

    expect(svgAsString).toContain('<svg')
    expect(svgAsString).toContain('User')
    expect(svgAsString).toContain('Product')
    expect(svgAsString).toContain('FavoriteProducts')
    expect(svgAsString).toContain('userId')
    expect(svgAsString).toContain('productId')
})
