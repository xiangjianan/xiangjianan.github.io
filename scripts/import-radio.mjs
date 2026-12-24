// Host the author's actual radio player on the museum origin, so the camera
// can adjust its existing audio element without reloading or restarting it.
import { execFileSync as run } from 'node:child_process'
import { appendFileSync, cpSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const source = resolve(process.argv[2] || '../fm')
const revision = 'a44bd72d004e7a5fedb3ce407bf86b9317ed314c'
const temp = mkdtempSync(join(tmpdir(), 'radio-exhibit-'))
const destination = resolve('public/exhibits/radio')
try {
  run('git', [
    '-C',
    source,
    'archive',
    '--output',
    join(temp, 'source.tar'),
    revision,
    'src',
    'public/fonts',
    'index.html',
    'package.json',
    'tsconfig.json',
  ])
  run('tar', ['xf', 'source.tar'], { cwd: temp })
  symlinkSync(join(source, 'node_modules'), join(temp, 'node_modules'), 'dir')
  writeFileSync(
    join(temp, 'vite.config.ts'),
    `import vue from '@vitejs/plugin-vue'
    export default {base:'./', plugins:[vue()]}`,
  )
  appendFileSync(
    join(temp, 'src/main.ts'),
    `
    import { player } from './composables/player'
    player.audio.hidden = true
    document.body.append(player.audio)
  `,
  )
  run(join(temp, 'node_modules/.bin/vite'), ['build'], { cwd: temp, stdio: 'inherit' })
  rmSync(join(destination, 'assets'), { recursive: true, force: true })
  cpSync(join(temp, 'dist'), destination, { recursive: true })
} finally {
  rmSync(temp, { recursive: true, force: true })
}
