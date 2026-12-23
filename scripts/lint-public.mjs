import {readFileSync, existsSync} from 'node:fs';
const files = process.argv.slice(2).length ? process.argv.slice(2) : ['README.md','article.md','docs/facts.md','docs/workorder-status.md','docs/b-stage-console-steps.md','docs/test-procedure.md'];
const forbidden = [
  [/—/, 'em dash'], [/→|➜|➔/, 'arrow'], [/[“”‘’]/, 'curly quote'],
  [/\bnot just\b/i, 'not just'],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, 'email address'],
];
let bad=0;
for (const f of files) {
  if (!existsSync(f)) continue;
  const lines = readFileSync(f,'utf8').split('\n');
  lines.forEach((line,i)=>{
    for (const [re,name] of forbidden) if (re.test(line)) { console.error(`${f}:${i+1} forbidden ${name}: ${line.slice(0,120)}`); bad++; }
  });
}
if (bad) { console.error(`lint-public: ${bad} violation(s)`); process.exit(1); }
console.log('lint-public: clean');
