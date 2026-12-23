// Refresh the two self-contained exhibits from the author's local Git checkouts.
// No checkout (or network access) is required for normal builds.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { build } from 'esbuild'

const [early = homedir() + '/Gitee/find100', recent = '../game-wechat-find100'] =
  process.argv.slice(2)
const first = '6e315a4'
const latest = '8381c02ef263c4026bc1585f63113036c9b763b6'
const read = (repo, rev, path) => execFileSync('git', ['-C', repo, 'show', rev + ':' + path])
const old = 'public/exhibits/2021'
const modern = 'public/exhibits/2026'
mkdirSync(old + '/static/img', { recursive: true })
for (let i = 1; i <= 6; i++) {
  const file = 'static/img/like' + i + '.png'
  writeFileSync(old + '/' + file, read(early, first, file))
}
writeFileSync(old + '/original.css', read(early, first, 'css/index.css'))
const markup = read(early, first, 'index.html').toString().split('<body>')[1].split('</body>')[0]
writeFileSync(
  old + '/index.html',
  `<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>从1找到100 · 2021</title>
<link rel="stylesheet" href="original.css">
<link rel="stylesheet" href="embed.css">
<body>${markup.trimEnd()}
<script src="game.js"></script>
</body></html>`,
)
await build({
  stdin: {
    contents: "import jQuery from 'jquery'; const $=jQuery;\n" + read(early, first, 'js/index.js'),
    resolveDir: process.cwd(),
  },
  banner: { js: '/*! find100 · 6e315a4 · 2021-08-13 */' },
  bundle: true,
  minify: true,
  outfile: old + '/game.js',
})
// Bundle only the dependency graph of game.js. No server or private IDE files.
await build({
  entryPoints: ['./game.js'],
  bundle: true,
  minify: true,
  outfile: modern + '/game.js',
  banner: { js: '/*! game-wechat-find100 · ' + latest + ' */' },
  plugins: [
    {
      name: 'git-snapshot',
      setup(builder) {
        builder.onResolve({ filter: /^\./ }, ({ path, importer }) => {
          const file = new URL(path, 'file:///' + importer).pathname.slice(1)
          return { path: file.endsWith('.js') ? file : file + '.js', namespace: 'snapshot' }
        })
        builder.onLoad({ filter: /.*/, namespace: 'snapshot' }, ({ path }) => ({
          contents: read(recent, latest, path),
        }))
      },
    },
  ],
})
