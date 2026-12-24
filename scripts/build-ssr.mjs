import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {execSync} from 'node:child_process';
let commit='local'; try{commit=execSync('git rev-parse --short HEAD').toString().trim()}catch{commit=(process.env.AWS_COMMIT_ID||'local').slice(0,7)}
const html=readFileSync('index.html','utf8').replace('id="build-commit">local<',`id="build-commit">${commit}<`);
mkdirSync('dist',{recursive:true});
writeFileSync('dist/server.mjs',`import {createServer} from 'node:http';\nconst html=Buffer.from(${JSON.stringify(Buffer.from(html).toString('base64'))},'base64');\ncreateServer((req,res)=>{const p=new URL(req.url,'http://x').pathname;if(p!=='/'&&p!=='/index.html'){res.writeHead(404,{'cache-control':'no-cache, s-maxage=0'});return res.end('Not found')}res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-cache, s-maxage=0','x-content-type-options':'nosniff'});res.end(req.method==='HEAD'?undefined:html)}).listen(Number(process.env.PORT??3000),process.env.HOST??'127.0.0.1');\n`);
console.log('built dist/server.mjs',html.length,commit);
