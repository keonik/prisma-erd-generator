import * as child_process from 'node:child_process'
import { test, expect } from 'bun:test'

test('composite-pk.prisma', async () => {
    const fileName = 'CompositePk.svg'
    const folderName = '__tests__'
    child_process.execSync(`rm -f ${folderName}/${fileName}`)
    child_process.execSync(
        'prisma generate --schema ./prisma/composite-pk.prisma'
    )
    const listFile = child_process.execSync(`ls -la ${folderName}/${fileName}`)
    expect(listFile.toString()).toContain(fileName)

    const svgAsString = child_process
        .execSync(`cat ${folderName}/${fileName}`)
        .toString()

    const pks = svgAsString.match(/🗝️/g)

    expect(svgAsString).toContain('<svg')
    expect(svgAsString).toContain('Booking')
    expect(pks).toHaveLength(2)
})
