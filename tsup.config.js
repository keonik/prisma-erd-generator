import { defineConfig } from 'tsup'

export default defineConfig({
    entry: ['src/index.ts'],
    splitting: false,
    clean: true,
    dts: true,
    // `__dirname` locates the bundled fonts; shims define it in the esm build
    shims: true,
    format: ['cjs', 'esm', 'iife'],
    outExtension({ format }) {
        return {
            js: format === 'cjs' ? '.cjs' : '.js',
        }
    },
    minify: true,
})
