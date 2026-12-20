import { describe, expect, it } from 'bun:test'
import { flattenSvg } from '../src/renderers/flatten-svg'

const svg = (rootStyle: string, body = '') =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" style="${rootStyle}">${body}</svg>`

describe('flattenSvg', () => {
    it('resolves a var() against the root declarations', () => {
        const { svg: out } = flattenSvg(
            svg('--_l:#1f2240', '<path stroke="var(--_l)"/>')
        )

        expect(out).toContain('stroke="#1f2240"')
        expect(out).not.toContain('var(')
    })

    it('follows chained references and falls back when a property is unset', () => {
        const { svg: out } = flattenSvg(
            svg(
                '--_a:var(--theme-a,#112233);--_b:var(--_a)',
                '<rect fill="var(--_b)"/><rect fill="var(--_missing,#445566)"/>'
            )
        )

        expect(out).toContain('fill="#112233"')
        expect(out).toContain('fill="#445566"')
    })

    it('rejects a reference cycle instead of looping', () => {
        expect(() =>
            flattenSvg(
                svg('--_a:var(--_b);--_b:var(--_a)', '<g fill="var(--_a)"/>')
            )
        ).toThrow(/cycle/)
    })

    const contrast = (base: string) =>
        `color(from color(from ${base} srgb-linear clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.217316)*1e9,1) 0 0 / 1) srgb calc(1 + -0.878431*r) calc(1 + -0.866667*r) calc(1 + -0.74902*r))`

    it('evaluates a contrast colour on a light and a dark background', () => {
        const light = flattenSvg(
            svg('', `<text fill="${contrast('#ffffff')}"/>`)
        )
        const dark = flattenSvg(
            svg('', `<text fill="${contrast('#000000')}"/>`)
        )

        expect(light.svg).toContain('fill="#1f2240"')
        expect(dark.svg).toContain('fill="#ffffff"')
    })

    it('evaluates hsl(from ...) lightness shifts', () => {
        const { svg: out } = flattenSvg(
            svg(
                '',
                '<rect fill="hsl(from #336699 h s clamp(0, l + 75, 100) / alpha)"/>'
            )
        )

        expect(out).toContain('fill="#ffffff"')
    })

    it('evaluates a colour nested inside a var()', () => {
        const { svg: out } = flattenSvg(
            svg(
                `--_bg:#ffffff;--_t:${contrast('var(--_bg)')}`,
                '<text fill="var(--_t)"/>'
            )
        )

        expect(out).toContain('fill="#1f2240"')
        expect(out).not.toContain('color(from')
    })

    it('handles more distinct and repeated colour expressions than any fixed cap', () => {
        const body = Array.from(
            { length: 400 },
            (_, i) =>
                `<rect fill="hsl(from #cde498 h s clamp(0, l + ${i % 20}, 100) / alpha)"/>`
        ).join('')
        const { svg: out } = flattenSvg(svg('', body))

        expect(out).not.toContain('hsl(from')
        expect(out.match(/fill="#[0-9a-f]{6}"/g)).toHaveLength(400)
    })

    it('keeps a font stack with &quot; intact and drops only the custom properties', () => {
        const { svg: out } = flattenSvg(
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" style="max-width:10px;--_ff:var(--x,Arimo, &quot;Liberation Sans&quot;, sans-serif)" font-family="var(--_ff)"></svg>`
        )

        expect(out).toContain(
            'font-family="Arimo, &quot;Liberation Sans&quot;, sans-serif"'
        )
        expect(out).toContain('style="max-width:10px"')
    })

    it('reports the diagram background, defaulting to white', () => {
        expect(
            flattenSvg(svg('--_bg:var(--mermaid-background,#13141f)'))
                .background
        ).toBe('#13141f')
        expect(flattenSvg(svg('')).background).toBe('#ffffff')
    })

    it('removes CSS drop-shadow filters, which resvg cannot draw', () => {
        const { svg: out } = flattenSvg(
            svg('', '<g filter="drop-shadow(4px 4px 0 rgb(0 0 0 / 0.06))"/>')
        )

        expect(out).not.toContain('drop-shadow')
    })

    it('refuses a colour expression it does not understand rather than guessing', () => {
        expect(() =>
            flattenSvg(
                svg('', '<rect fill="color(from #ffffff srgb alert(1) 0 0)"/>')
            )
        ).toThrow(/unsupported colour expression/)
    })
})
