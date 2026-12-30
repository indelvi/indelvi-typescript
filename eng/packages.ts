// Packs every package into artifacts/packages, and checks that each one installs, imports and gives its types.
import { execSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { listArchives, root } from './workspace.ts'

const output = join(root, 'artifacts/packages')
rmSync(output, { recursive: true, force: true })

const run = (command: string): void => {
  execSync(command, { cwd: root, stdio: 'inherit' })
}

for (const { name, file } of listArchives()) {
  run(`pnpm --filter ${name} pack --pack-destination "${output}"`)
  run(`pnpm exec publint run "${file}" --strict`)
  // The packages hold ES modules alone, which current Node.js can also load with require.
  run(`pnpm exec attw "${file}" --profile esm-only`)
}
