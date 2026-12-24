// Pasa de web/ a salida/ lo que se publica: saca el código de las páginas, lo compacta y le quita los comentarios.
// Así la política de contenido puede prohibir cualquier código que no sea nuestro, y copiarlo cuesta más (no lo impide).
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { minify } from 'terser';
const R = path.dirname(new URL(import.meta.url).pathname) + '/..', W = R + '/web', S = R + '/salida', AVISO = '/* (c) 2026 Run Your Words. Todos los derechos reservados. */';
fs.rmSync(S, { recursive: true, force: true }); fs.cpSync(W, S, { recursive: true }); fs.rmSync(S + '/lector.json', { force: true });
const compacta = async t => (await minify(t, { compress: { passes: 2 }, mangle: true, format: { preamble: AVISO, comments: false } })).code;
const js = fs.readdirSync(S).filter(f => f.endsWith('.js')); for (const f of js) fs.writeFileSync(`${S}/${f}`, await compacta(fs.readFileSync(`${S}/${f}`, 'utf8')));
const v = createHash('sha256').update(js.map(f => fs.readFileSync(`${S}/${f}`)).join('')).digest('hex').slice(0, 8);
for (const f of ['index.html', 'cris/index.html', 'guia.html']) {
  let t = fs.readFileSync(`${S}/${f}`, 'utf8'), n = 0; const L = [...t.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  for (const [todo, cod] of L) { const c = await compacta(cod), k = `app-${createHash('sha256').update(c).digest('hex').slice(0, 10)}.js`; fs.writeFileSync(`${S}/${k}`, c); t = t.replace(todo, () => `<script src="${k}"></script>`); n++; }
  t = t.replace(/<script src="(motor|guia|ciudades)\.js">/g, `<script src="$1.js?v=${v}">`).replace(/<!--(?!\[)[\s\S]*?-->/g, '');
  if (!n || /<script>|\son[a-z]+="/.test(t) || !t.includes('Content-Security-Policy')) throw Error('página sin proteger: ' + f); fs.writeFileSync(`${S}/${f}`, t);
}
console.log('salida lista', js.length, 'archivos de código');
