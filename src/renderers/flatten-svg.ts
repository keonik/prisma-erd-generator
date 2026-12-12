/**
 * Makes a Mermaid v13 SVG readable by anything that is not a browser.
 *
 * v13 styles its SVG with CSS custom properties declared on the root element
 * (`--_mb`, `--_l`, ...) and derives text colours with relative-colour syntax
 * (`color(from ... srgb-linear ...)`, `hsl(from ...)`). Browsers resolve all of
 * that; resvg, librsvg, Inkscape and ImageMagick resolve none of it, and draw
 * missing edges and solid black labels instead.
 *
 * This resolves every `var()` against the root declarations and evaluates every
 * relative colour to a hex value, so the output is plain presentation
 * attributes. It is only ever fed v13's own output, not arbitrary SVG.
 */

type Rgb = [number, number, number]

/** v13's output is machine-written, so a missing piece is a bug, not input */
function must<T>(value: T | undefined, what: string): T {
    if (value === undefined) throw new Error(`malformed colour: ${what}`)
    return value
}

/** `;` inside an entity (`&quot;`) is not a declaration separator */
const ENTITY_TAIL = /&#?\w+$/

function splitTop(source: string, separator: string): string[] {
    const parts: string[] = []
    let depth = 0
    let current = ''
    for (const character of source) {
        if (character === '(') depth++
        if (character === ')') depth--
        const endsEntity = character === ';' && ENTITY_TAIL.test(current)
        if (character === separator && depth === 0 && !endsEntity) {
            parts.push(current)
            current = ''
        } else {
            current += character
        }
    }
    if (current.trim()) parts.push(current)
    return parts
}

function splitWhitespace(source: string): string[] {
    const parts: string[] = []
    let depth = 0
    let current = ''
    for (const character of source.trim()) {
        if (character === '(') depth++
        if (character === ')') depth--
        if (/\s/.test(character) && depth === 0) {
            if (current) parts.push(current)
            current = ''
        } else {
            current += character
        }
    }
    if (current) parts.push(current)
    return parts
}

/** index of the `)` that closes the `(` at `open` */
function matchParen(source: string, open: number): number {
    let depth = 0
    for (let index = open; index < source.length; index++) {
        if (source[index] === '(') depth++
        else if (source[index] === ')' && --depth === 0) return index
    }
    return -1
}

const toLinear = (channel: number) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
const toSrgb = (channel: number) =>
    channel <= 0.0031308
        ? channel * 12.92
        : 1.055 * channel ** (1 / 2.4) - 0.055

const toHex = (rgb: Rgb) =>
    '#' +
    rgb
        .map((channel) =>
            Math.round(Math.min(1, Math.max(0, channel)) * 255)
                .toString(16)
                .padStart(2, '0')
        )
        .join('')

function parseHex(value: string): Rgb {
    let hex = value.replace('#', '')
    if (hex.length === 3) hex = [...hex].map((c) => c + c).join('')
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb
}

type Channels = Record<string, number>

const ALLOWED_IDENTIFIERS = new Set([
    'r',
    'g',
    'b',
    'h',
    's',
    'l',
    'alpha',
    '__clamp',
    'e',
])

/**
 * Evaluates one channel expression such as `clamp(0, l + 75, 100)` or
 * `calc(1 + -0.87*r)`. The input is whitelisted to numbers, operators and the
 * channel keywords before it reaches `Function`.
 */
function evaluateChannel(expression: string, channels: Channels): number {
    const source = expression
        .trim()
        .replace(/\bcalc\(/g, '(')
        .replace(/\bclamp\(/g, '__clamp(')
    const identifiers = source.match(/[a-z_]+/gi) ?? []
    if (
        identifiers.some((name) => !ALLOWED_IDENTIFIERS.has(name)) ||
        /[^\w\s.+\-*/(),]/.test(source)
    ) {
        throw new Error(`unsupported colour expression: ${expression}`)
    }
    const evaluate = new Function(
        'r',
        'g',
        'b',
        'h',
        's',
        'l',
        'alpha',
        '__clamp',
        `return (${source});`
    )
    return evaluate(
        channels.r,
        channels.g,
        channels.b,
        channels.h,
        channels.s,
        channels.l,
        channels.alpha ?? 1,
        (low: number, value: number, high: number) =>
            Math.min(high, Math.max(low, value))
    ) as number
}

function rgbToHsl([r, g, b]: Rgb): Rgb {
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const lightness = (max + min) / 2
    const delta = max - min
    let hue = 0
    let saturation = 0
    if (delta) {
        saturation = delta / (1 - Math.abs(2 * lightness - 1))
        hue =
            max === r
                ? ((g - b) / delta) % 6
                : max === g
                  ? (b - r) / delta + 2
                  : (r - g) / delta + 4
        hue = (hue * 60 + 360) % 360
    }
    return [hue, saturation * 100, lightness * 100]
}

function hslToRgb(hue: number, saturation: number, lightness: number): Rgb {
    const h = ((hue % 360) + 360) % 360
    const s = Math.min(1, Math.max(0, saturation / 100))
    const l = Math.min(1, Math.max(0, lightness / 100))
    const channel = (n: number) => {
        const k = (n + h / 30) % 12
        return (
            l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
        )
    }
    return [channel(0), channel(8), channel(4)]
}

function parseColor(value: string): Rgb {
    const color = value.trim()
    if (color.startsWith('#')) return parseHex(color)

    const rgb = color.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/)
    if (rgb) return [rgb[1], rgb[2], rgb[3]].map((x) => Number(x) / 255) as Rgb

    if (color.startsWith('color(from')) {
        const inner = color.slice(
            color.indexOf('(') + 1,
            color.lastIndexOf(')')
        )
        const parts = splitWhitespace(inner) // from BASE space c1 c2 c3 [/ a]
        const base = parseColor(must(parts[1], value))
        const space = must(parts[2], value)
        const slash = parts.indexOf('/')
        const components = parts.slice(3, slash === -1 ? undefined : slash)
        const source = space === 'srgb-linear' ? base.map(toLinear) : base
        const channels = {
            r: must(source[0], value),
            g: must(source[1], value),
            b: must(source[2], value),
        }
        const result = components
            .slice(0, 3)
            .map((component) => evaluateChannel(component, channels)) as Rgb
        return space === 'srgb-linear' ? (result.map(toSrgb) as Rgb) : result
    }

    if (color.startsWith('hsl(from')) {
        const inner = color.slice(
            color.indexOf('(') + 1,
            color.lastIndexOf(')')
        )
        const parts = splitWhitespace(inner)
        const [h, s, l] = rgbToHsl(parseColor(must(parts[1], value)))
        const slash = parts.indexOf('/')
        const components = parts.slice(2, slash === -1 ? undefined : slash)
        const [hue, saturation, lightness] = components
            .slice(0, 3)
            .map((component) =>
                evaluateChannel(component, { h, s, l, alpha: 1 })
            ) as Rgb
        return hslToRgb(hue, saturation, lightness)
    }

    if (color === 'white') return [1, 1, 1]
    if (color === 'black') return [0, 0, 0]
    throw new Error(`unsupported colour: ${value}`)
}

export interface FlattenedSvg {
    svg: string
    /** the diagram's own background colour, so a raster can match it */
    background: string
}

export function flattenSvg(svg: string): FlattenedSvg {
    // 1. custom properties declared on the root <svg>
    const rootStart = svg.indexOf('<svg')
    const rootEnd = svg.indexOf('>', rootStart)
    const rootStyle = svg.slice(rootStart, rootEnd).match(/\sstyle="([^"]*)"/)
    const properties: Record<string, string> = {}
    if (rootStyle?.[1]) {
        for (const declaration of splitTop(rootStyle[1], ';')) {
            const colon = declaration.indexOf(':')
            const name = declaration.slice(0, colon).trim()
            if (colon > 0 && name.startsWith('--')) {
                properties[name] = declaration.slice(colon + 1).trim()
            }
        }
    }

    // 2. var(--x, fallback), nested and chained
    const resolveVars = (value: string, depth = 0): string => {
        if (depth > 20) throw new Error('var() reference cycle in SVG')
        let result = value
        let index: number
        while ((index = result.indexOf('var(')) !== -1) {
            const end = matchParen(result, index + 3)
            const [rawName = '', ...fallback] = splitTop(
                result.slice(index + 4, end),
                ','
            )
            const name = rawName.trim()
            const resolved = properties[name] ?? fallback.join(',')
            result =
                result.slice(0, index) +
                resolveVars(resolved.trim(), depth + 1) +
                result.slice(end + 1)
        }
        return result
    }
    let out = svg.replace(
        /="([^"]*var\([^"]*)"/g,
        (_match, value: string) => `="${resolveVars(value)}"`
    )

    // 3. relative colours, each distinct expression evaluated once
    const cache = new Map<string, string>()
    for (let guard = 0; guard < 10_000; guard++) {
        const start = out.search(/(?:color|hsl)\(from/)
        if (start === -1) break
        const end = matchParen(out, out.indexOf('(', start))
        const expression = out.slice(start, end + 1)
        if (!cache.has(expression)) {
            cache.set(expression, toHex(parseColor(expression)))
        }
        out = out.split(expression).join(cache.get(expression) as string)
    }

    // 4. the custom properties are spent, and resvg has no CSS drop-shadow
    out = out.replace(
        /(<svg[^>]*?\sstyle=")([^"]*)(")/,
        (_match, open: string, style: string, close: string) =>
            open +
            splitTop(style, ';')
                .filter((declaration) => !declaration.trim().startsWith('--'))
                .join(';') +
            close
    )
    out = out.replace(/\sfilter="drop-shadow\([^"]*\)"/g, '')

    const background = resolveVars(properties['--_bg'] ?? '#ffffff')
    return {
        svg: out,
        background: background.startsWith('#') ? background : '#ffffff',
    }
}
