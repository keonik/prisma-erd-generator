import os from 'node:os'
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
    test: {
        exclude: [...configDefaults.exclude, 'scripts/**'],
        setupFiles: ['./vitest.setup.mjs'],
        globalSetup: ['./vitest.global-setup.mjs'],
        coverage: {
            reporter: ['json', 'text', 'lcov'],
            exclude: ['/node_modules'],
        },
        testTimeout: 120000,
        fileParallelism: process.platform !== 'win32',
        maxWorkers:
            process.platform === 'win32' ? 1 : Math.min(4, os.cpus().length),
    },
})
