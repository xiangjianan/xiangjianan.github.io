// Build the author's offline edition in a temporary checkout, never in the
// working tree. The museum is a guest host, not the Desk PWA's origin.
import { execFileSync as run } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const source = resolve(process.argv[2] || '../todolist')
const revision = 'a6a005aaef7a11786bfa311f469e2149852f3035'
const temp = mkdtempSync(join(tmpdir(), 'desk-exhibit-'))
const destination = resolve('public/exhibits/minidesk')
try {
  run('git', [
    '-C',
    source,
    'archive',
    '--output',
    join(temp, 'source.tar'),
    revision,
    'src',
    'static',
    'public',
    'index.html',
    'favicon.png',
    'package.json',
    'tsconfig.json',
    'tsconfig.node.json',
    'vite.config.ts',
  ])
  run('tar', ['xf', 'source.tar'], { cwd: temp })
  symlinkSync(join(source, 'node_modules'), join(temp, 'node_modules'), 'dir')
  const main = join(temp, 'src/main.ts')
  writeFileSync(main, readFileSync(main, 'utf8').replace('void registerServiceWorker();', ''))
  const html = join(temp, 'index.html')
  writeFileSync(html, readFileSync(html, 'utf8').replace(/<link rel="manifest"[^>]*>/, ''))
  run(join(temp, 'node_modules/.bin/vite'), ['build'], {
    cwd: temp,
    stdio: 'inherit',
    env: { ...process.env, VITE_BASE: './', VITE_MINI_DESK_OFFLINE: '1' },
  })
  // Only copy the app bundle. Exclude the standalone site's headers and worker.
  rmSync(join(destination, 'assets'), { recursive: true, force: true })
  for (const entry of ['assets', 'index.html', 'theme-boot.js'])
    cpSync(join(temp, 'dist', entry), join(destination, entry), { recursive: true })
} finally {
  rmSync(temp, { recursive: true, force: true })
}
