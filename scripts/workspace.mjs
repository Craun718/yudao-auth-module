import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDirectory = fileURLToPath(new URL('../', import.meta.url))
const [task, target] = process.argv.slice(2)
const tasks = new Set(['build', 'check', 'test', 'typecheck', 'lint', 'lint:package'])
const packageNames = ['core', 'react', 'vue']

if (!tasks.has(task) || (target && !packageNames.includes(target))) {
  console.error('Usage: node scripts/workspace.mjs <build|check|test|typecheck|lint|lint:package> [core|react|vue]')
  process.exit(1)
}

function run(directory, command) {
  const pathKey = Object.keys(process.env).find((key) => key.toLowerCase() === 'path') ?? 'PATH'
  const result = spawnSync(command, {
    cwd: directory,
    shell: true,
    stdio: 'inherit',
    env: {
      ...process.env,
      [pathKey]: [join(directory, 'node_modules', '.bin'), process.env[pathKey] ?? ''].join(delimiter)
    }
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

function runPackage(name, script) {
  const directory = join(rootDirectory, 'packages', name)
  const manifest = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'))
  console.log(`\n${manifest.name}: ${script}`)
  run(directory, manifest.scripts[script])
}

const selected = target ? (target === 'core' ? ['core'] : ['core', target]) : packageNames

// Adapter tests and type checks resolve the core through its built package exports.
if (['test', 'typecheck'].includes(task) && selected.length > 1) {
  runPackage('core', 'build')
}

if (['check', 'lint'].includes(task)) {
  run(rootDirectory, 'oxlint scripts')
}

for (const name of selected) runPackage(name, task)
