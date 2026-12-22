import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
const roots = process.argv.slice(2).length ? process.argv.slice(2) : ['README.md','article.md','index.html','docs','backend','scripts'];
const patterns = [
  [/AKIA[0-9A-Z]{16}/,'AWS access key'], [/ghp_[A-Za-z0-9]{30,}/,'GitHub token'],
  [/github_pat_[A-Za-z0-9_]{30,}/,'GitHub token'], [/sk-[A-Za-z0-9]{32,}/,'API key'],
  [/-----BEGIN (RSA |EC )?PRIVATE KEY-----/,'private key'],
  [/Bearer\s+[A-Za-z0-9._~+\/-]{24,}/,'bearer token value'],
  [/[A-Za-z0-9._%+-]+@(gmail|naver|kakao|daum)\.(com|net)/,'personal email'],
];
let bad=0;
function scan(path){
  const st=statSync(path);
  if (st.isDirectory()) { for (const e of readdirSync(path)) if(e!=='node_modules') scan(join(path,e)); return; }
  if (/\.(png|mp4|jpg|jpeg|lock)$/.test(path)) return;
  const lines=readFileSync(path,'utf8').split('\n');
  lines.forEach((line,i)=>{ for(const [re,name] of patterns) if(re.test(line)){console.error(`${path}:${i+1} possible ${name}`);bad++;} });
}
for(const r of roots){ try{scan(r)}catch{} }
if(bad){console.error(`secret-scan: ${bad} hit(s)`);process.exit(1);}
console.log('secret-scan: clean');
