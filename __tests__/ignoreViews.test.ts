import * as child_process from 'node:child_process'
import { test, expect } from 'bun:test'

test('ignore-views.prisma', async () => {
    const fileName = 'ignoreViews.svg'
    const folderName = '__tests__'
    child_process.execSync(`rm -f ${folderName}/${fileName}`)
    child_process.execSync(
        'prisma generate --schema ./prisma/ignore-views.prisma'
    )
    const listFile = child_process.execSync(`ls -la ${folderName}/${fileName}`)
    expect(listFile.toString()).toContain(fileName)

    const svgAsString = child_process
        .execSync(`cat ${folderName}/${fileName}`)
        .toString()

    expect(svgAsString).toContain('<svg')
    expect(svgAsString).toContain('Booking')
    expect(svgAsString).toContain('Event')
    expect(svgAsString).toContain('name')
    expect(svgAsString).toContain('startDate')
    expect(svgAsString).toContain('status')
    expect(svgAsString).toContain('inviteeEmail')
    expect(svgAsString).toContain('startDateUTC')
    expect(svgAsString).toContain('cancelCode')
    expect(svgAsString).toContain('Status')
    expect(svgAsString).toContain('PENDING')
    expect(svgAsString).toContain('CONFIRMED')
    expect(svgAsString).toContain('CANCELLED')
    expect(svgAsString).not.toContain('Attendance')
    expect(svgAsString).not.toContain('email')
    expect(svgAsString).not.toContain('eventDate')
    expect(svgAsString).not.toContain('bookingStatus')
})
