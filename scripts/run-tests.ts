import os from 'node:os'
import installPrismaVersions from '../test.global-setup.mjs'

const teardown = installPrismaVersions()

const workers = process.platform === 'win32' ? 1 : Math.min(4, os.cpus().length)
const run = Bun.spawnSync(
    [
        process.execPath,
        'test',
        `--parallel=${workers}`,
        '--timeout=120000',
        '__tests__',
        ...process.argv.slice(2),
    ],
    { stdio: ['inherit', 'inherit', 'inherit'] }
)

teardown()
process.exit(run.exitCode ?? 1)
