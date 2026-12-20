// Gera site/ com os dados protegidos por senha. Usado no computador e no GitHub.
import fs from 'node:fs';import {coletar} from './coletor.mjs';import {cifra,decifra} from './cifra.mjs';
const s=process.env.PAINEL_SENHA;if(!s)throw Error('Falta PAINEL_SENHA');if(!process.env.LEONA_MCP_TOKEN)throw Error('Falta LEONA_MCP_TOKEN');
let ant=null;if(process.env.PAINEL_URL)try{const r=await fetch(process.env.PAINEL_URL+'/dados.json?'+Date.now(),{signal:AbortSignal.timeout(20000)});if(r.ok)ant=decifra(await r.json(),s)}catch{console.log('Sem publicação anterior utilizável')}
const d=await coletar(decifra(JSON.parse(fs.readFileSync('base.cifrada.json')),s),ant);
fs.mkdirSync('site',{recursive:true});fs.copyFileSync('index.html','site/index.html');fs.writeFileSync('site/dados.json',JSON.stringify(cifra(d,s)));
console.log('Atualizado:',d.criativos.length,'criativos. Gasto','de '+d.gastoEm);process.exit(0)
