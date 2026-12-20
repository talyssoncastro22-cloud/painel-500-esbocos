// Cliente mínimo do MCP do Leona. O token vem do ambiente e nunca é impresso.
const ENDERECO='https://apiaws.leonasolutions.io/mcp';let sessao,n=0;
async function le(r,id){ // a resposta pode ser JSON ou um fluxo que fica aberto
 if(!/event-stream/.test(r.headers.get('content-type')||''))return JSON.parse(await r.text());
 const d=new TextDecoder();let b='';for await(const p of r.body){b+=d.decode(p,{stream:true});const ev=b.split(/\r?\n\r?\n/);b=ev.pop();
  for(const e of ev){const s=e.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trimStart()).join('\n');if(!s)continue;const j=JSON.parse(s);if(j.id===id)return j}}
 throw Error('Leona fechou sem responder')}
async function rpc(method,params,aviso){const h={'content-type':'application/json',accept:'application/json, text/event-stream',authorization:'Bearer '+process.env.LEONA_MCP_TOKEN};if(sessao)h['mcp-session-id']=sessao;
 const c=new AbortController(),t=setTimeout(()=>c.abort(Error('Leona não respondeu a tempo: '+method)),60000),id=aviso?undefined:++n;
 try{const r=await fetch(ENDERECO,{method:'POST',headers:h,body:JSON.stringify({jsonrpc:'2.0',method,params,id}),signal:c.signal});sessao=r.headers.get('mcp-session-id')||sessao;
  if(aviso)return;if(!r.ok)throw Error('Leona '+r.status+' '+(await r.text()).slice(0,200));const j=await le(r,id);if(j.error)throw Error('Leona: '+j.error.message);return j.result}
 finally{clearTimeout(t);if(!aviso)c.abort()}}
export async function entrar(){const r=await rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'painel',version:'1'}});await rpc('notifications/initialized',{},true);return r}
export const ferramentas=()=>rpc('tools/list',{});
export async function chamar(name,args={}){const r=await rpc('tools/call',{name,arguments:args});const t=(r.content||[]).map(c=>c.text||'').join('');if(r.isError)throw Error(name+': '+t.slice(0,200));try{return r.structuredContent??JSON.parse(t)}catch{return t}}
