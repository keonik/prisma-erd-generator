import * as child_process from 'node:child_process'
import { test, expect } from 'bun:test'

test('issue 219: unnecessary many-to-many relation lines', async () => {
    const fileName = '219.svg'
    const folderName = '__tests__'
    child_process.execSync(`rm -f ${folderName}/${fileName}`)
    child_process.execSync(
        'prisma generate --schema ./prisma/issues/219.prisma'
    )
    const svgContent = child_process
        .execSync(`cat ${folderName}/${fileName}`)
        .toString()

    expect(svgContent).toContain('Schedule')
    expect(svgContent).toContain('DailySchedule')

    const zeroOrMoreStartUsages = (
        svgContent.match(/marker-start="url\(#[^"]*zeroOrMoreStart[^"]*\)"/g) ||
        []
    ).length
    const onlyOneEndUsages = (
        svgContent.match(/marker-end="url\(#[^"]*onlyOneEnd[^"]*\)"/g) || []
    ).length

    expect(zeroOrMoreStartUsages).toBe(1)
    expect(onlyOneEndUsages).toBe(1)

    const relationshipPaths = (
        svgContent.match(/class="[^"]*relationshipLine[^"]*"/g) || []
    ).length
    expect(relationshipPaths).toBe(1)
})
