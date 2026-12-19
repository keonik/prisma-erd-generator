import { expect, test } from 'bun:test'
import { isDirective } from './no-comments.js'

test('tool directives and shebangs are not counted as comments', () => {
    for (const value of [
        ' oxlint-disable-next-line no-console -- reason',
        ' eslint-disable-line',
        ' @ts-expect-error',
        '/ <reference types="vite/client" />',
        '#__PURE__',
        ' @vite-ignore ',
        ' @ts-check',
        ' biome-ignore lint/style: reason',
    ]) {
        expect(isDirective({ type: 'Line', value })).toBe(true)
    }
    expect(isDirective({ type: 'Shebang', value: '/usr/bin/env bun' })).toBe(
        true
    )
    for (const value of [
        ' TODO: fix the oxlint config',
        ' eslint-config quirk',
    ]) {
        expect(isDirective({ type: 'Line', value })).toBe(false)
    }
})
