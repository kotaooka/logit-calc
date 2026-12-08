const fs = require('fs');
const path = require('path');
const { JA } = require('./make-en');

const ROOT = path.resolve(__dirname, '..');
const FILES = ['js/app.js', 'js/logit.js', 'js/table.js', 'js/xlsx.js'];
const LIT = /\/(?![*/])(?:\\.|\[(?:\\.|[^\]\n])*\]|[^/\\\n[])+\/[gimsuy]*(?=\s*[.,;)\]}])|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;

function scan(files = FILES) {
  const strings = [];
  const templates = [];
  for (const f of files) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const m of src.matchAll(LIT)) {
      const lit = m[0];
      if (lit[0] === '/') continue;
      if (lit[0] === '`') {
        const outside = lit.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, '');
        if (JA.test(outside)) templates.push({ file: f, text: lit });
        for (const inner of lit.matchAll(/'(?:\\.|[^'\\\n])*'/g)) strings.push({ file: f, text: Function('return ' + inner[0])() });
        continue;
      }
      strings.push({ file: f, text: Function('return ' + lit)() });
    }
  }
  return { strings, templates };
}

if (require.main === module) {
  const { strings, templates } = scan();
  const ja = [...new Set(strings.filter(s => JA.test(s.text)).map(s => s.text))];
  console.log(JSON.stringify(ja, null, 1));
  if (templates.length) console.log('TEMPLATES WITH JA:', templates.map(t => t.file + ': ' + t.text.slice(0, 80)));
}

module.exports = { scan, FILES };
