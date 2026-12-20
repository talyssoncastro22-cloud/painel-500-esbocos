// Junta Leona (contatos e vendas) e Meta (gasto). Só leitura. Não guarda nome nem telefone.
import {entrar,chamar} from './leona.mjs';
const dia=d=>new Date(d).toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
async function paginas(nome,chave,args){const o=[];for(let page=1;page<=60;page++){const r=await chamar(nome,{...args,limit:100,page});if(!Array.isArray(r?.[chave]))throw Error(nome+': resposta inesperada');o.push(...r[chave]);if(!r.pagination?.has_more)return o}throw Error(nome+': páginas demais')}
async function meta(base){ // devolve null se a Meta recusar
 const tk=process.env.META_ACCESS_TOKEN;if(!tk)return null;
 const ler=async u=>{const r=await fetch(u,{headers:{authorization:'Bearer '+tk},signal:AbortSignal.timeout(60000)}),j=await r.json();if(j.error)throw Error(j.error.message);return j};
 const tudo=async(c,p)=>{let u='https://graph.facebook.com/v24.0/'+base.conta+'/'+c+'?'+new URLSearchParams({limit:'200',...p}),o=[];while(u){const j=await ler(u);o.push(...j.data);u=j.paging?.next}return o};
 try{const hj=dia(Date.now()),q=(s,u)=>({level:'ad',fields:'ad_id,ad_name,spend,impressions,clicks',time_range:JSON.stringify({since:s,until:u})});
  const t=await tudo('insights',q(base.inicio,hj)),h=await tudo('insights',q(hj,hj)),a=await tudo('ads',{fields:'id,name,effective_status'});return{t,h,a}}
 catch(e){console.log('Meta indisponível:',e.message);return null}}
export async function coletar(base,ant){ // ant = última publicação; evita consultar a Meta toda hora
 await entrar();
 const pessoas=(await paginas('list_customers','customers',{compact:false})).filter(c=>!base.ignorar.includes(c.id)&&dia(c.created_at)>=base.inicio);
 const vendas=(await paginas('list_sales_history','sales',{})).filter(v=>dia(v.sold_at)>=base.inicio);
 const origem=new Map(pessoas.map(p=>[String(p.phone_number).replace(/\D/g,''),p.source_id]));
 const C=new Map(base.criativos.map(c=>[c.id,{...c,contatos:0,vendas:[],hoje:{gasto:0,contatos:0}}]));
 const pega=id=>{if(!C.has(id))C.set(id,{id,nome:'Anúncio final '+id.slice(-6),sobre:'Novo',ativo:true,gasto:0,cliques:null,impressoes:0,contatos:0,vendas:[],hoje:{gasto:0,contatos:0}});return C.get(id)};
 const hj=dia(Date.now());let sem=0,vsem=[];
 for(const p of pessoas){if(!p.source_id||base.outros.includes(p.source_id)){sem++;continue}const c=pega(p.source_id);c.contatos++;if(dia(p.created_at)===hj)c.hoje.contatos++}
 for(const v of vendas){const aj=base.valorReal[v.id],valor=aj??(v.currency==='BRL'?v.amount:v.amount*(base.cambio[v.currency]??NaN));if(!isFinite(valor)){console.log('Venda sem câmbio cadastrado:',v.currency);continue}
  const id=v.source_id||origem.get(String(v.lead_number).replace(/\D/g,''));const x={em:new Date(v.sold_at).toISOString(),valor:Math.round(valor*100)/100};id&&!base.outros.includes(id)?pega(id).vendas.push(x):vsem.push(x)}
 for(const c of C.values())c.vendas.sort((a,b)=>a.em<b.em?-1:1);
 const agora=new Date().toISOString(),recente=ant&&Date.now()-new Date(ant.gastoEm)<14*6e4,m=recente?null:await meta(base);let outros=base.gastoOutros,gastoEm=base.gastoEm;
 if(m){gastoEm=agora;outros=0;const st=new Map(m.a.map(a=>[a.id,a]));for(const c of C.values()){c.gasto=0;c.impressoes=0;c.cliques=0;c.ativo=st.get(c.id)?.effective_status==='ACTIVE'}
  for(const x of m.t){if(base.outros.includes(x.ad_id)){outros+=+x.spend;continue}const c=pega(x.ad_id),n=/CRIATIVO (\d+).*?TESTE (\d+)/i.exec(x.ad_name);if(!base.criativos.some(b=>b.id===x.ad_id)){c.nome=n?`C${n[1]} Teste ${n[2]}`:x.ad_name;c.ativo=st.get(x.ad_id)?.effective_status==='ACTIVE'}c.gasto=+x.spend;c.impressoes=+x.impressions;c.cliques=+x.clicks}
  for(const x of m.h)if(C.has(x.ad_id))C.get(x.ad_id).hoje.gasto=+x.spend}
 else if(ant&&ant.gastoEm>base.gastoEm){gastoEm=ant.gastoEm;outros=ant.gastoOutros;const mesmo=dia(gastoEm)===hj;for(const c of C.values())if(!ant.criativos.some(a=>a.id===c.id))c.ativo=!base.criativos.some(b=>b.id===c.id);
  for(const a of ant.criativos){const c=pega(a.id);Object.assign(c,{nome:a.nome,ativo:a.ativo,gasto:a.gasto,cliques:a.cliques,impressoes:a.impressoes});c.hoje.gasto=mesmo?a.hoje.gasto:null}}
 else for(const c of C.values())if(dia(base.gastoEm)===hj)c.hoje.gasto=base.hoje?.[c.id]??0;else c.hoje.gasto=null;
 return{atualizado:agora,automatico:true,gastoEm,inicio:base.inicio,gastoOutros:outros,contatosSemOrigem:sem,vendasSemOrigem:vsem,criativos:[...C.values()].filter(c=>c.ativo||c.gasto||c.contatos||c.vendas.length)}}
