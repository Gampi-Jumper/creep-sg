import esbuild from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { parse } from './src/balance.js'

// Hand-edited values first, with a message that says what to correct.
try {
  parse(fs.readFileSync('waffen.json', 'utf8'))
} catch (error) {
  console.error('\n' + error.message + '\n')
  process.exit(1)
}

const web = process.argv.includes('--web')
if (web) fs.mkdirSync('dist/assets', { recursive: true })
const destination = web ? 'dist/index.html' : process.argv[2] || 'Nachtfall.html'
const result = await esbuild.build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  outfile: 'game.js',
  write: false,
  target: 'es2021',
  legalComments: 'inline',
})
const read = (p) => fs.readFileSync(p, 'utf8')
const base64 = (p) => fs.readFileSync(p).toString('base64')
const blob = {}
for (const name of fs
  .readdirSync('assets')
  .filter((n) => !['shadow.bin', 'launcher.jpg'].includes(n) && /\.(bin|jpg|png)$/.test(n))
  .sort()) {
  const file = 'assets/' + name
  if (web) {
    if (fs.statSync(file).size > 25 * 1024 ** 2) throw new Error(file + ' exceeds Pages limit')
    fs.copyFileSync(file, 'dist/' + file)
  }
  blob[name.split('.')[0]] = web ? './' + file : base64(file)
}
const font = (name, weight, style = 'normal') => {
  const file =
    'node_modules/@fontsource/' + name + '/files/' + name + '-latin-' + weight + '-' + style + '.woff2'
  return (
    '@font-face{font-family:' +
    name +
    ';font-weight:' +
    weight +
    ';font-style:' +
    style +
    ';src:url(data:font/woff2;base64,' +
    base64(file) +
    ') format("woff2")}'
  )
}
// The title picture belongs to the style sheet, so it appears before the game data.
const picture = 'assets/launcher.jpg'
if (web) fs.copyFileSync(picture, 'dist/' + picture)
const css =
  font('barlow', 500) +
  font('barlow', 700) +
  read('src/ui.css').replaceAll(
    'url(launcher.jpg)',
    () => 'url(' + (web ? './' + picture : 'data:image/jpeg;base64,' + base64(picture)) + ')',
  )
const licenses = ['three/LICENSE', 'three-mesh-bvh/LICENSE', '@fontsource/barlow/LICENSE']
  .map((p) => read('node_modules/' + p))
  .join('\n')
const template = read('src/index.html')
const html =
  template
    .replace('<!--STYLE-->', () => '<style>' + css + '</style>')
    .replace('<!--DATA-->', () => '<script>window.pack=' + JSON.stringify(blob) + '</script>')
    .replace(
      '<!--GAME-->',
      () => '<script>' + result.outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>',
    ) +
  '\n<!--\n' +
  licenses.replaceAll('--', '- -') +
  '\n-->'
fs.mkdirSync(path.dirname(destination), { recursive: true })
fs.writeFileSync(destination, html)
console.log(destination, (html.length / 1e6).toFixed(2) + ' MB')
