import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';import {join,dirname} from 'node:path';import {fileURLToPath} from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const files=['index.html','README.md','backend/README.md',...readdirSync(join(root,'docs')).filter(f=>f.endsWith('.md')).map(f=>'docs/'+f)];
for(const f of files)test('style no dash ellipsis arrow '+f,()=>{const s=readFileSync(join(root,f),'utf8');assert.doesNotMatch(s,/[—–…→]/);});
test('style banned words',()=>{const s=files.map(f=>readFileSync(join(root,f),'utf8')).join('\n').toLowerCase();for(const w of ['seamless','robust','leverage','empower','delve','game-changer','unlock','elevate'])assert.ok(!s.includes(w),w);});
test('style no hashtag badge or cost badge in app',()=>{const s=readFileSync(join(root,'index.html'),'utf8');assert.doesNotMatch(s,/#daily-life|Running cost/);});
