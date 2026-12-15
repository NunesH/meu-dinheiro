
/* ===== utilidades ===== */
const $=s=>document.querySelector(s);
const brl=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const now=new Date(),Y=now.getFullYear(),M=now.getMonth(),T=now.getDate(),DIM=new Date(Y,M+1,0).getDate();
const iso=(y,m,d)=>`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const PFX=iso(Y,M,1).slice(0,7);
const MES=now.toLocaleDateString('pt-BR',{month:'long'});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const pct=n=>n.toFixed(1).replace('.',',')+'%';
const $m=n=>`<span class="sensitive-value">${brl(n)}</span>`;
const sgn=n=>(n>=0?'+':'−')+brl(Math.abs(n));
const addM=(k,n)=>{const d=new Date(+k.slice(0,4),+k.slice(5,7)-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const mfull=k=>{const t=new Date(+k.slice(0,4),+k.slice(5,7)-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});return t[0].toUpperCase()+t.slice(1)};
const dimOf=k=>new Date(+k.slice(0,4),+k.slice(5,7),0).getDate();
const MN=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const mlabel=k=>MN[+k.slice(5,7)-1]+'/'+k.slice(2,4);
const dmy=d=>d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(0,4);
const PAL=['#10b981','#3b82f6','#f59e0b','#8b5cf6','#f43f5e','#06b6d4','#84cc16','#ec4899','#94a3b8'];

/* ===== estado ===== */
let tx=[],fixed=[],invest=[],debts=[],bills=[],goals=[],settings=[],ref=null,chain=Promise.resolve();
let tab='overview',ovK=PFX,selK=PFX,selY=Y,popupDone=false,txF='all',txQ='',flash=null;
const charts={};

const KW={
 out:{'Mercado':['mercado','supermercado','feira','hortifruti','atacadao'],
 'Alimentação':['restaurante','almoco','jantar','lanche','ifood','cafe','pizza','padaria','bar ','sorvete'],
 'Transporte':['uber','99','gasolina','combustivel','onibus','metro','estacionamento','pedagio','taxi'],
 'Moradia':['aluguel','condominio','luz','energia','agua','internet','gas '],
 'Saúde':['farmacia','medico','consulta','remedio','academia','dentista','plano de saude'],
 'Assinaturas':['netflix','spotify','assinatura','youtube','prime','icloud'],
 'Lazer':['cinema','show','viagem','jogo','passeio','festa'],
 'Compras':['roupa','tenis','shopping','amazon','mercado livre','presente'],
 'Educação':['curso','faculdade','livro','escola']},
 in:{'Salário':['salario','pagamento','holerite'],'Freelance':['freela','freelance','site','cliente','projeto']}
};
function categorize(txt,type){
  const s=' '+norm(txt)+' ';
  for(const [c,ws] of Object.entries(KW[type]))if(ws.some(w=>s.includes(w)))return c;
  return type==='in'?'Outras entradas':'Outros';
}
function parseNum(s){
  s=/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)?s.replace(/\./g,'').replace(',','.'):s.replace(',','.');
  return parseFloat(s);
}
const FILL=new Set('gastei paguei comprei recebi ganhei entrou entrada reais real pix de do da no na em com um uma para pra o a por vence vencimento todo fixo'.split(' '));
function parseMsg(raw){
  const s=norm(raw),orig=s.length===raw.length?raw:s,keep=Array(s.length).fill(true);
  const cut=(re,fn)=>{re.lastIndex=0;let m;while((m=re.exec(s))){if(fn)fn(m);for(let i=m.index;i<m.index+m[0].length;i++)keep[i]=false;if(!m[0].length)re.lastIndex++}};
  const blank=()=>{let r='';for(let i=0;i<s.length;i++)r+=keep[i]?s[i]:' ';return r};
  let off=0,day=null,mon=null;
  cut(/\banteontem\b/g,()=>{off=-2});
  cut(/\bontem\b/g,()=>{if(!off)off=-1});
  cut(/\bhoje\b/g);
  cut(/\bdia\s+(\d{1,2})\b/g,m=>{day=+m[1]});
  cut(/\b(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\b/g,m=>{day=+m[1];mon=+m[2]});
  const r=blank(),re=/(r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)(\s*(?:k|mil)\b)?/g;
  let m,pick=null,first=null;
  while((m=re.exec(r))){first=first||m;if(!pick&&(m[1]||/\bpor\s*$/.test(r.slice(0,m.index))))pick=m}
  pick=pick||first;
  if(!pick)return null;
  let amount=parseNum(pick[2]);if(pick[3])amount*=1000;
  if(!(amount>0))return null;
  for(let i=pick.index;i<pick.index+pick[0].length;i++)keep[i]=false;
  const spent=/\b(gastei|paguei|comprei|pago|gasto|debitou|saiu)\b/.test(s);
  const type=!spent&&/\b(recebi|ganhei|entrou|entrada|salario|deposito|depositaram|vendi|caiu|recebimento)\b/.test(s)?'in':'out';
  const cat=categorize(blank(),type);
  let d='';for(let i=0;i<orig.length;i++)if(keep[i])d+=orig[i];
  let desc=d.split(/\s+/).filter(w=>w&&!FILL.has(norm(w).replace(/[.,;!?]/g,''))).join(' ').trim();
  desc=desc?desc[0].toUpperCase()+desc.slice(1):cat;
  const today=new Date(Y,M,T);let dt=today;
  if(mon)dt=new Date(Y,mon-1,Math.min(day||1,31));
  else if(day)dt=new Date(Y,M,Math.min(day,DIM));
  else if(off)dt=new Date(Y,M,T+off);
  let future=false;if(dt>today){dt=today;future=true}
  return {id:uid(),type,amount,cat,desc,date:iso(dt.getFullYear(),dt.getMonth(),dt.getDate()),_f:future,_day:day||0};
}


const num=v=>parseNum(String(v).replace(/[^\d.,]/g,''));

/* ===== persistência: Supabase (nuvem) + cópia local ===== */
const BLOCKS=['tx','fixed','bills','invest','debts','goals','settings'];
const CFG=window.APP_CONFIG||{};
const CLOUD=!!(CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY&&window.supabase);
let lastErr='',sb=null,revs={},saved={},dirty=new Set(),flushing=false,flushAgain=false,syncState='local',syncTimer=null;
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function snapshot(){return {tx:tx.slice(),fixed:fixed.slice(),invest:invest.slice(),debts:debts.slice(),bills:bills.slice(),goals:goals.slice(),settings:settings.slice()}}
const errTxt=e=>e&&typeof e==='object'?[e.code,e.message,e.details,e.hint].filter(Boolean).join(' | '):String(e);
function setSync(s){
  syncState=s;const el=document.getElementById('sync-state');if(!el)return;
  if(s==='err'&&lastErr)el.title=lastErr;const m={local:['Somente neste aparelho','bg-slate-500'],ok:['Sincronizado','bg-emerald-400'],busy:['Salvando…','bg-amber-400'],off:['Offline: salvo no aparelho','bg-amber-400'],err:['Erro ao sincronizar','bg-rose-500'],login:['Entre para sincronizar','bg-slate-500']}[s]||['',''];
  el.innerHTML=`<span class="inline-block w-2 h-2 rounded-full ${m[1]} mr-1.5 align-middle"></span>${m[0]}`;
}
function persist(){
  const s=snapshot();
  for(const b of BLOCKS){
    lsSet('fin.'+b,s[b]);
    if(JSON.stringify(s[b])!==saved[b])dirty.add(b);
  }
  lsSet('fin.dirty',[...dirty]);
  if(CLOUD&&sb)flush();
}
function load(d){
  tx=d.tx||[];fixed=d.fixed||[];invest=d.invest||[];debts=d.debts||[];bills=d.bills||[];goals=d.goals||[];settings=d.settings||[];
  debts.forEach(d=>{
    d.name=d.name||d.who||'Dívida';d.who=d.name;d.creditor=d.creditor||'';d.type=d.type||'Outros';
    d.rate=+d.rate||0;d.installments=+d.installments||0;d.instPaid=+d.instPaid||0;d.monthly=+d.monthly||0;
    if(d.dueDay==null)d.dueDay=d.due?+d.due.slice(8)||0:0;
  });
}
function readLocal(){const o={};BLOCKS.forEach(k=>o[k]=lsGet('fin.'+k,[]));return o}
async function pullRemote(){
  const {data,error}=await sb.from('ledger_blocks').select('name,data,rev');
  if(error)throw error;
  const out={};(data||[]).forEach(r=>out[r.name]=r);return out;
}
async function pushBlock(b){
  const data=snapshot()[b],rev=revs[b]||0;
  let r;
  if(!rev)r=await sb.from('ledger_blocks').insert({name:b,data,rev:1}).select('rev');
  else r=await sb.from('ledger_blocks').update({data,rev:rev+1,updated_at:new Date().toISOString()}).eq('name',b).eq('rev',rev).select('rev');
  if(r.error){if(r.error.code==='23505')return 'conflict';throw r.error}
  if(!r.data||!r.data.length)return 'conflict';
  revs[b]=r.data[0].rev;saved[b]=JSON.stringify(data);dirty.delete(b);return 'ok';
}
async function flush(){
  if(flushing){flushAgain=true;return}
  flushing=true;
  try{
    do{
      flushAgain=false;
      if(!dirty.size)break;
      if(!navigator.onLine){setSync('off');break}
      setSync('busy');
      for(const b of [...dirty]){
        const res=await pushBlock(b);
        if(res==='conflict'){
          // outro aparelho alterou o bloco: junta o que é novo aqui com o que está no servidor
          const mine=snapshot()[b],oldIds=new Set(JSON.parse(saved[b]||'[]').map(x=>x&&x.id));
          const added=mine.filter(x=>x&&x.id&&!oldIds.has(x.id));
          lsSet('fin.conflict.'+b+'.'+Date.now(),mine);
          dirty.delete(b);await syncFromRemote(true);
          const cur=snapshot(),have=new Set(cur[b].map(x=>x&&x.id)),add=added.filter(x=>!have.has(x.id));
          if(add.length){cur[b]=cur[b].concat(add);load(cur);dirty.add(b);flushAgain=true;render()}
          toast('Outro aparelho alterou "'+BNAME[b]+'". Juntei as duas versões; a sua ficou guardada em Backup.','info');
        }
      }
      lsSet('fin.dirty',[...dirty]);lsSet('fin.rev',revs);
    }while(flushAgain);
    setSync(dirty.size?'err':'ok');
  }catch(e){lastErr=errTxt(e);setSync(navigator.onLine?'err':'off')}
  flushing=false;
}
async function syncFromRemote(quiet){
  const rem=await pullRemote(),cur=snapshot(),next={};
  for(const b of BLOCKS){
    if(rem[b]){revs[b]=rem[b].rev;saved[b]=JSON.stringify(rem[b].data);next[b]=rem[b].data}
    else{revs[b]=0;next[b]=cur[b];if(cur[b].length){dirty.add(b)}saved[b]=saved[b]||'[]'}
  }
  load(next);lsSet('fin.rev',revs);BLOCKS.forEach(b=>lsSet('fin.'+b,snapshot()[b]));
  if(!quiet)render();
}
async function init(){
  load(readLocal());render();
  if(!CLOUD){setSync('local');startup();return}
  sb=window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
  const {data}=await sb.auth.getSession();
  if(!data.session){showLogin();setSync('login');return}
  await afterLogin();
}
async function afterLogin(){
  hideLogin();setSync('busy');
  dirty=new Set(lsGet('fin.dirty',[]));revs=lsGet('fin.rev',{});
  try{
    const rem=await pullRemote(),loc=readLocal();
    const next={};
    for(const b of BLOCKS){
      const r=rem[b];
      if(r&&!(dirty.has(b)&&revs[b]===r.rev)){ // servidor manda, exceto edição offline sobre a mesma versão
        if(dirty.has(b)&&revs[b]!==r.rev){lsSet('fin.conflict.'+b+'.'+Date.now(),loc[b]);toast('Houve alterações em outro aparelho em "'+b+'"; mantive o servidor e guardei a sua cópia local.','err')}
        dirty.delete(b);revs[b]=r.rev;saved[b]=JSON.stringify(r.data);next[b]=r.data;
      }else if(r){revs[b]=r.rev;saved[b]=JSON.stringify(r.data);next[b]=loc[b]} // edição offline: será enviada
      else{revs[b]=0;saved[b]='[]';next[b]=loc[b];if(loc[b].length)dirty.add(b)}
    }
    load(next);BLOCKS.forEach(b=>lsSet('fin.'+b,snapshot()[b]));lsSet('fin.rev',revs);lsSet('fin.dirty',[...dirty]);
    render();await flush();if(!dirty.size)setSync('ok');
  }catch(e){lastErr=errTxt(e);setSync(navigator.onLine?'err':'off')}
  startup();
}
function startup(){salaryReady=true;if(applySalary())render();if(!popupDone){popupDone=true;if(alertItems().length)openDue()}}
function refreshIfIdle(){
  if(!CLOUD||!sb||document.hidden)return;
  if(dirty.size)return flush();
  syncFromRemote().then(()=>setSync('ok')).catch(()=>setSync(navigator.onLine?'err':'off'));
}
document.addEventListener('visibilitychange',refreshIfIdle);
addEventListener('online',refreshIfIdle);
addEventListener('offline',()=>{if(CLOUD)setSync('off')});

/* ===== login ===== */
function showLogin(){$('#login').classList.remove('hidden');$('#login').classList.add('flex')}
function hideLogin(){$('#login').classList.add('hidden');$('#login').classList.remove('flex')}
$('#login-form').addEventListener('submit',async e=>{
  e.preventDefault();const msg=$('#login-msg');msg.textContent='Entrando…';
  const {error}=await sb.auth.signInWithPassword({email:$('#login-email').value.trim(),password:$('#login-pass').value});
  if(error){msg.textContent='E-mail ou senha incorretos.';return}
  $('#login-pass').value='';msg.textContent='';await afterLogin();
});
async function logout(){
  if(sb){await sb.auth.signOut()}
  closeM('backup-modal');
  ['tx','fixed','bills','invest','debts','goals'].forEach(b=>{try{localStorage.removeItem('fin.'+b)}catch(e){}});
  try{localStorage.removeItem('fin.dirty');localStorage.removeItem('fin.rev')}catch(e){}
  load({});render();showLogin();setSync('login');
}

/* ===== backup: exportar, importar, histórico ===== */
const stamp=()=>new Date().toISOString().slice(0,16).replace('T','-').replace(':','h');
async function exportBackup(){
  const payload={app:'meu-dinheiro',version:1,exportedAt:new Date().toISOString(),data:snapshot()};
  const name='meu-dinheiro-backup-'+stamp()+'.json',blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
  try{
    const f=new File([blob],name,{type:'application/json'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Backup Meu dinheiro'});toast('Backup compartilhado.');return}
  }catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Backup baixado.');
}
function importBackup(file){
  if(!file)return;
  const rd=new FileReader();
  rd.onload=()=>{
    try{
      const j=JSON.parse(rd.result),d=j.data||j;
      if(!BLOCKS.some(b=>Array.isArray(d[b])))throw 0;
      const n=BLOCKS.reduce((a,b)=>a+(Array.isArray(d[b])?d[b].length:0),0);
      if(!confirm(`Restaurar ${n} registros deste arquivo? Os dados atuais serão substituídos (a versão atual fica no histórico do servidor).`))return;
      const o={};BLOCKS.forEach(b=>o[b]=Array.isArray(d[b])?d[b]:[]);
      load(o);persist();render();closeM('backup-modal');toast('Backup restaurado.');
    }catch(e){toast('Arquivo inválido. Use um .json exportado pelo próprio app.','err')}
  };
  rd.readAsText(file);
}
const BNAME={tx:'Lançamentos',fixed:'Gastos fixos',bills:'Contas avulsas e parcelas',invest:'Investimentos',debts:'Dívidas',goals:'Metas',settings:'Configurações (salário)'};
async function openBackup(){
  openM('backup-modal');
  document.querySelector('[data-onclick="logout()"]').parentElement.classList.toggle('hidden',!CLOUD);
  $('#bk-err').textContent=lastErr?'Último erro de sincronização: '+lastErr:'';
  $('#bk-mode').textContent=CLOUD?'Seus dados ficam no servidor (Supabase) e uma cópia fica neste aparelho. Cada alteração gera uma versão no histórico.':'Modo local: os dados ficam só neste aparelho. Configure o Supabase para sincronizar e ter histórico.';
  const L=$('#bk-hist');
  if(!CLOUD||!sb){L.innerHTML='<p class="text-xs text-slate-500">O histórico de versões aparece quando o Supabase estiver configurado.</p>';return}
  L.innerHTML='<p class="text-xs text-slate-500">Carregando…</p>';
  const {data,error}=await sb.from('ledger_history').select('id,name,rev,saved_at,data').order('saved_at',{ascending:false}).limit(120);
  if(error){L.innerHTML='<p class="text-xs text-rose-600">Não foi possível carregar o histórico.</p>';return}
  window._hist=data;
  L.innerHTML=BLOCKS.map(b=>{
    const rows=data.filter(r=>r.name===b).slice(0,8);
    return `<details class="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3"><summary class="cursor-pointer text-sm font-medium">${esc(BNAME[b])} <span class="text-xs text-slate-500">· ${rows.length} versões recentes</span></summary><div class="mt-2 space-y-1.5">${rows.map(r=>`<div class="flex items-center justify-between gap-2 text-xs"><span>${new Date(r.saved_at).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} · ${Array.isArray(r.data)?r.data.length:0} registros</span><button type="button" data-act="hist-restore" data-id="${r.id}" class="btn2 !py-1 !px-2.5 !text-xs">Restaurar</button></div>`).join('')||'<span class="text-xs text-slate-500">Sem versões ainda.</span>'}</div></details>`;
  }).join('');
}
function restoreHistory(id){
  const r=(window._hist||[]).find(x=>String(x.id)===String(id));if(!r)return;
  if(!confirm(`Restaurar "${BNAME[r.name]}" para a versão de ${new Date(r.saved_at).toLocaleString('pt-BR')}? A versão atual continua no histórico.`))return;
  const cur=snapshot();cur[r.name]=r.data;load(cur);persist();render();closeM('backup-modal');toast('Versão restaurada.');
}
$('#bk-file').addEventListener('change',e=>{importBackup(e.target.files[0]);e.target.value=''});

/* ===== PWA ===== */
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

/* ===== cálculos ===== */
function stats(k){
  k=k||PFX;
  const m=tx.filter(t=>t.date.startsWith(k));
  const inc=m.filter(t=>t.type==='in').reduce((a,t)=>a+t.amount,0);
  const out=m.filter(t=>t.type==='out').reduce((a,t)=>a+t.amount,0);
  const cur=k===PFX,dim=dimOf(k),days=cur?T:dim;
  return {m,inc,out,bal:inc-out,cur,dim,days,proj:cur?inc-(out/T)*dim:inc-out};
}
const month=()=>stats(PFX).m;
function fromOf(f){
  if(f.from)return f.from;
  const t=parseInt(String(f.id).slice(0,-3),36),d=new Date(t);
  return (isNaN(d)||t<1e12)?PFX:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
}
function billsFor(k){
  const r=[];
  fixed.forEach(f=>r.push({src:f,kind:'fixo',name:f.name,amount:f.amount,day:f.day||0,cat:f.cat,legacy:fromOf(f)>k}));
  bills.forEach(b=>{if(b.month===k)r.push({src:b,kind:'avulso',name:b.name,amount:b.amount,day:b.day||0,cat:b.cat})});
  return r.sort((a,b)=>(a.day||99)-(b.day||99));
}
function isPaidK(src,k){const id=src.paid&&src.paid[k];return !!id&&tx.some(t=>t.id===id)}
function payDate(k,day){
  if(k===PFX||k===addM(PFX,-1))return iso(Y,M,T);
  return k+'-'+String(Math.min(day||1,dimOf(k))).padStart(2,'0');
}
function togglePaid(it,k){
  const s=it.src;s.paid=s.paid||{};
  if(isPaidK(s,k)){tx=tx.filter(t=>t.id!==s.paid[k]);delete s.paid[k];toast('Pagamento desmarcado: '+it.name,'info')}
  else{const t={id:uid(),type:'out',amount:it.amount,cat:it.cat,desc:it.name,date:payDate(k,it.day)};tx.push(t);s.paid[k]=t.id;toast('Pago: '+it.name+' ('+brl(it.amount)+')')}
  persist();render();
}
function statusOf(it,k){
  const paid=isPaidK(it.src,k);
  if(it.legacy&&!paid)return ['Sem cobrança','slate'];
  const late=!paid&&(k<PFX||(k===PFX&&it.day&&it.day<T));
  if(paid)return ['Pago','emerald'];
  if(late)return ['Atrasado','rose'];
  if(k>PFX)return ['Previsto','blue'];
  return it.day?['A vencer','amber']:['Pendente','slate'];
}
function overdueItems(){
  const r=[];let start=PFX;
  fixed.forEach(f=>{const q=fromOf(f);if(q<start)start=q});
  bills.forEach(b=>{if(b.month<start)start=b.month});
  const lim=addM(PFX,-36);if(start<lim)start=lim;
  for(let k=start;k<=PFX;k=addM(k,1))billsFor(k).forEach(it=>{if(!it.legacy&&!isPaidK(it.src,k)&&(k<PFX||(it.day&&it.day<T)))r.push({it,k})});
  return r;
}
function alertItems(){
  const pk=addM(PFX,-1),r=[];
  billsFor(pk).forEach(it=>{if(!isPaidK(it.src,pk))r.push({it,k:pk})});
  if(T===DIM)billsFor(PFX).forEach(it=>{if(!isPaidK(it.src,PFX))r.push({it,k:PFX})});
  return r;
}
function delTx(id){
  const t=tx.find(x=>x.id===id);if(!t)return;
  if(t.debt){const d=debts.find(z=>z.id===t.debt);if(d){d.paid=Math.max(0,d.paid-t.amount);if(t.inst)d.instPaid=Math.max(0,(d.instPaid||0)-1)}}
  tx=tx.filter(x=>x.id!==id);persist();render();
}
function addFixed(name,amount,day){
  fixed.push({id:uid(),name,amount,day:day||0,cat:categorize(name,'out'),from:PFX});
  persist();render();
}

/* ===== chat: atalhos, assistente guiado e comandos livres ===== */
let pend=null,curCat=null,chipActs=[];
const undoStack=[];
const KINDS=['Renda fixa','Ações','FIIs','Cripto','Previdência privada','Consórcio','Outros'];
const STOP=new Set('conta contas divida dividas meta metas parcela parcelas de da do dos das no na nos nas em para pra por com um uma o a os as que paguei pago pagar quitei aporte aportei investi apliquei guardei guardar valor atual vale reais real pix investimento'.split(' '));
const cleanN=s=>norm(String(s)).replace(/[^a-z0-9 ]/g,' ');
const toks=s=>cleanN(s).split(/\s+/).filter(w=>w.length>=3&&!STOP.has(w)&&!/^\d+$/.test(w));
function findBy(list,text,names){
  const nt=cleanN(text),words=nt.split(/\s+/),scored=[];
  for(const it of list){
    let best=0;
    for(const nm of names(it)){
      const full=cleanN(nm).trim().replace(/\s+/g,' ');
      if(!full)continue;
      if((' '+nt.replace(/\s+/g,' ')+' ').includes(' '+full+' '))best=Math.max(best,100+full.length);
      else{const tk=toks(nm).filter(w=>words.some(x=>x===w||(x.length>=4&&w.length>=4&&(x.startsWith(w)||w.startsWith(x)))));if(tk.length)best=Math.max(best,tk.reduce((a,w)=>a+w.length,0))}
    }
    if(best)scored.push([best,it]);
  }
  scored.sort((a,b)=>b[0]-a[0]);
  if(!scored.length)return [];
  return scored.filter(x=>x[0]===scored[0][0]).map(x=>x[1]);
}
const money=v=>{const t=parseMsg(String(v));return t&&t.amount>0?t.amount:undefined};
const money0=v=>/^\s*0+([.,]0+)?\s*$/.test(v)?0:money(v);
const intp=v=>{const m=norm(String(v)).match(/\d+/);return m?+m[0]:undefined};
const yesno=v=>{const s=norm(String(v)).trim();return /^(s|sim|y|yes|claro|isso|negativad)/.test(s)?true:/^(n|nao|no)\b/.test(s)?false:undefined};
const textp=v=>String(v).trim()||undefined;
function kindOf(t){
  const s=norm(t);
  if(/\bfiis?\b|fundo imob/.test(s))return 'FIIs';
  if(/\bacao\b|\bacoes\b|bolsa|\betf\b/.test(s))return 'Ações';
  if(/cripto|bitcoin|\bbtc\b|\beth\b/.test(s))return 'Cripto';
  if(/previd|pgbl|vgbl/.test(s))return 'Previdência privada';
  if(/consorc/.test(s))return 'Consórcio';
  if(/tesouro|\bcdb\b|\blci\b|\blca\b|selic|renda fixa|poupanca|\bcdi\b/.test(s))return 'Renda fixa';
  return 'Outros';
}

/* ---- ações compartilhadas ---- */
function addAporte(x,k,v){const ex=entries(x).find(q=>q.k===k),h=x.hist[k],o={ap:(ex?ex.ap:0)+v};if(h&&h.r!=null)o.r=h.r;x.hist[k]=o;sync(x)}
function setCurrentVal(x,v){const ent=entries(x),ex=ent.find(q=>q.k===PFX),last=ent[ent.length-1],cumP=ex?ex.a:(last?last.a:x.invested);x.hist[PFX]={ap:ex?ex.ap:0,r:v-cumP};sync(x)}
function addBills(name,v,k,day,n){for(let i=0;i<n;i++)bills.push({id:uid(),name:n>1?`${name} (${i+1}/${n})`:name,amount:v,month:addM(k,i),day,cat:categorize(name,'out'),paid:{}})}
function calcDebt(o){
  let total=o.total||0,n=o.n||0,parcela=o.parcela||0;const pn=Math.min(o.paidN||0,n);
  if(n>0){
    if(!(parcela>0)&&total>0)parcela=Math.round(total/n*100)/100;
    if(parcela>0)total=Math.round(parcela*n*100)/100;
  }
  const paid=n>0&&parcela>0?Math.round(parcela*pn*100)/100:0;
  return {total,n,paidN:pn,parcela,paid,rest:Math.max(0,Math.round((total-paid)*100)/100)};
}
function makeDebt(o){
  const c=calcDebt(o);if(!(c.total>0))return null;
  const d={id:uid(),name:o.name,who:o.name,creditor:o.creditor||'',type:o.neg?'Serasa':'Terceiros',rate:0,dueDay:0,total:c.total,paid:c.paid,installments:c.n,instPaid:c.paidN,monthly:c.parcela,negativada:!!o.neg};
  debts.push(d);return {d,c};
}
function newInvestObj(name,kind,a,cv){return {id:uid(),name,kind,invested:a,current:cv,hist:{[PFX]:{ap:a,r:cv-a}}}}

/* ---- interface do chat ---- */
function say(t,who){
  const d=document.createElement('div');d.className='m '+who;d.textContent=t;
  $('#log').appendChild(d);$('#log').scrollTop=1e9;
}
function setChips(list){
  chipActs=list;
  $('#chips').innerHTML=list.map((c,i)=>`<button type="button" class="chip" data-act="chat-chip" data-id="${i}">${esc(c.label)}</button>`).join('');
}
const F=t=>({label:t.replace(/__/g,'…'),fill:t}),S=(l,t)=>({label:l,send:t||l});
function idleChips(){return [F('gastei __ no mercado'),F('recebi __ de salário'),S('Resumo','resumo'),S('Contas a pagar','contas a pagar')]}
const CANCEL=[S('Cancelar','cancelar')];
const CATS=[['gasto','Gasto'],['entrada','Entrada'],['fixo','Conta fixa'],['parcela','Parcelada'],['pagar','Pagar conta'],['aporte','Investimento'],['divida','Dívida'],['meta','Meta'],['consulta','Consultas']];
function renderCmenu(){
  $('#cmenu').innerHTML=CATS.map(([id,l])=>`<button type="button" class="chip shrink-0 ${curCat===id?'chip-on':''}" data-act="chat-cat" data-id="${id}">${l}</button>`).join('');
}
function catItems(id){
  switch(id){
    case 'gasto':return ['gastei __ no mercado','paguei __ de uber','gastei __ em restaurante','gastei __ na farmácia','gastei __ de gasolina','gastei __ no ifood ontem'].map(F);
    case 'entrada':return ['recebi __ de salário','recebi __ de freela','recebi __ de venda','entrou __ de pix'].map(F);
    case 'fixo':return ['fixo __ aluguel dia 5','fixo __ internet dia 10','fixo __ luz dia 20','fixo __ plano de saúde dia 15'].map(F);
    case 'parcela':return ['parcelado __ notebook em 3x dia 10','parcelado 6x de __ celular','parcelado __ cartão em 12x'].map(F);
    case 'pagar':{
      const o=openBills();
      return o.length?o.slice(0,12).map(x=>({label:'Pagar '+x.it.name+(x.k!==PFX?' ('+mlabel(x.k)+')':''),run:()=>{say('Pagar '+x.it.name,'me');payBill(x.it,x.k)}})):[S('Contas a pagar','contas a pagar')];
    }
    case 'aporte':return invest.slice(0,6).map(x=>F('aporte __ '+x.name)).concat(invest.slice(0,4).map(x=>F(x.name+' vale __')),[S('Novo investimento','novo investimento')]);
    case 'divida':{
      const o=debts.filter(d=>d.total-d.paid>0).slice(0,6);
      return o.filter(d=>d.monthly>0).map(d=>S('Parcela: '+d.name,'pagar parcela '+d.name)).concat(o.map(d=>F('amortizar __ '+d.name)),[S('Nova dívida','nova dívida')]);
    }
    case 'meta':return goals.slice(0,6).map(g=>F('guardar __ na meta '+g.title)).concat([S('Nova meta','nova meta')]);
    case 'consulta':return [S('Resumo','resumo'),S('Contas a pagar','contas a pagar'),S('Meus investimentos','meus investimentos'),S('Minhas dívidas','minhas dívidas'),S('Minhas metas','minhas metas'),F('quanto gastei com __')];
  }
  return idleChips();
}
function chatCat(id){curCat=curCat===id?null:id;renderCmenu();setChips(curCat?catItems(curCat):idleChips())}
function chatChip(i){
  const c=chipActs[i];if(!c)return;
  if(c.run){c.run();return}
  if(c.send!=null){handle(c.send);return}
  const q=$('#q');q.value=c.fill;q.focus();
  const p=c.fill.indexOf('__');
  try{if(p>=0)q.setSelectionRange(p,p+2);else q.setSelectionRange(q.value.length,q.value.length)}catch(e){}
}
function ok(msg){curCat=null;renderCmenu();say(msg,'bot');setChips([S('↩ Desfazer','desfazer')].concat(idleChips().slice(0,3)))}
function idle(){curCat=null;renderCmenu();setChips(idleChips())}
function act(label,fn){
  const before=JSON.stringify(snapshot());
  fn();persist();render();
  undoStack.push({label,before,after:JSON.stringify(snapshot())});if(undoStack.length>20)undoStack.shift();
}
function undo(){
  const top=undoStack[undoStack.length-1];
  if(top&&JSON.stringify(snapshot())===top.after){
    undoStack.pop();load(JSON.parse(top.before));persist();render();
    return say('Desfiz: '+top.label+'.','bot');
  }
  const last=tx.slice().sort((a,b)=>a.id<b.id?1:-1)[0];
  if(!last)return say('Não há nada para desfazer.','bot');
  delTx(last.id);
  say(`Removi o último lançamento: ${last.desc} (${brl(last.amount)}).`,'bot');
}

/* ---- fluxos guiados ---- */
function wiz(def){pend={def,i:-1,d:{}};wizNext()}
function wizNext(){
  const p=pend;
  do{p.i++}while(p.def.steps[p.i]&&p.def.steps[p.i].skip&&p.def.steps[p.i].skip(p.d));
  const st=p.def.steps[p.i];
  if(!st){pend=null;p.def.done(p.d);return}
  say(st.ask(p.d),'bot');
  setChips((st.chips||[]).map(c=>S(c)).concat(CANCEL));
}
function wizAnswer(raw){
  const p=pend,st=p.def.steps[p.i],v=st.parse(raw,p.d);
  if(v===undefined){say(st.err||'Não entendi. Tente de novo ou escreva “cancelar”.','bot');return}
  p.d[st.key]=v;wizNext();
}
function askAmount(q,cb){wiz({steps:[{key:'v',ask:()=>q,parse:money,err:'Informe um valor, por exemplo 250 ou 1.200,50.'}],done:d=>cb(d.v)})}
function pickOne(items,label,cb){
  if(items.length===1)return cb(items[0].v);
  say('Qual '+label+'?','bot');
  pend={pick:items,cb:x=>cb(x)};
  setChips(items.slice(0,12).map(x=>S(x.label)).concat(CANCEL));
}
function answer(raw){
  const p=pend;
  if(p.pick){
    const hit=findBy(p.pick,raw,x=>[x.label])[0];
    if(!hit){say('Não entendi qual. Toque numa opção ou escreva “cancelar”.','bot');return}
    pend=null;return p.cb(hit.v);
  }
  wizAnswer(raw);
}
function wizDebt(){
  wiz({steps:[
    {key:'name',ask:()=>'Qual o nome da dívida? (ex.: Empréstimo do carro)',parse:textp},
    {key:'creditor',ask:()=>'Com quem você deve (credor)?',chips:['Pular'],parse:v=>/^pular$/i.test(v.trim())?'':textp(v)},
    {key:'n',ask:()=>'Quantas parcelas tem? (0 se não for parcelada)',chips:['0','6','12','24'],parse:intp},
    {key:'paidN',ask:d=>`Quantas das ${d.n} parcelas já foram pagas?`,chips:['0'],parse:intp,skip:d=>!(d.n>0)},
    {key:'parcela',ask:()=>'Qual o valor de cada parcela?',parse:money,skip:d=>!(d.n>0)},
    {key:'total',ask:()=>'Qual o valor total da dívida?',parse:money,skip:d=>d.n>0},
    {key:'neg',ask:()=>'É uma dívida do Serasa (negativada)?',chips:['Sim','Não'],parse:yesno}
  ],done:d=>{
    let r;act('dívida '+d.name,()=>{r=makeDebt({name:d.name,creditor:d.creditor,total:d.total,n:d.n,paidN:d.paidN,parcela:d.parcela,neg:d.neg})});
    if(!r)return say('Não consegui calcular o valor da dívida. Tente de novo com “nova dívida”.','bot');
    ok(`Dívida cadastrada: ${r.d.name}${r.d.creditor?' ('+r.d.creditor+')':''}.\nTotal ${brl(r.c.total)}${r.c.n?` em ${r.c.n}x de ${brl(r.c.parcela)}`:''}. Já pago ${brl(r.c.paid)}. Saldo devedor: ${brl(r.c.rest)}.`);
  }});
}
function wizInvest(pre){
  pre=pre||{};
  wiz({steps:[
    {key:'name',ask:()=>'Qual o nome do investimento? (ex.: Tesouro Selic)',parse:textp,skip:()=>!!pre.name},
    {key:'kind',ask:()=>'Qual o tipo?',chips:KINDS,parse:v=>{const s=norm(v),h=KINDS.find(k=>norm(k)===s.trim());return h||kindOf(v)},skip:()=>!!pre.kind},
    {key:'a',ask:()=>'Quanto você já tem investido nele (R$)?',parse:money,skip:()=>!!pre.a},
    {key:'cv',ask:()=>'Quanto ele vale hoje? (se for igual ao investido, toque no botão)',chips:['Igual ao investido'],parse:v=>/^(igual|pular|mesmo)/i.test(v.trim())?null:money0(v)}
  ],done:d=>{
    const name=pre.name||d.name,kind=pre.kind||d.kind,a=pre.a||d.a,cv=d.cv==null?a:d.cv;
    act('investimento '+name,()=>invest.push(newInvestObj(name,kind,a,cv)));
    ok(`Investimento cadastrado: ${name} (${kind}), ${brl(a)} aplicados, valor atual ${brl(cv)}.`);
  }});
}
function wizGoal(pre){
  pre=pre||{};
  wiz({steps:[
    {key:'title',ask:()=>'Qual o nome da meta? (ex.: Reserva de emergência)',parse:textp,skip:()=>!!pre.title},
    {key:'target',ask:()=>'Qual o valor da meta (R$)?',parse:money,skip:()=>!!pre.target},
    {key:'cur',ask:()=>'Quanto você já guardou?',chips:['0'],parse:money0}
  ],done:d=>{
    const title=pre.title||d.title,target=pre.target||d.target;
    act('meta '+title,()=>goals.push({id:uid(),title,target,current:d.cur||0}));
    ok(`Meta criada: ${title}, ${brl(d.cur||0)} de ${brl(target)}.`);
  }});
}

/* ---- ações por voz/texto ---- */
function openBills(){
  const seen=new Set(),r=[];
  const push=(it,k)=>{const id=it.kind+it.src.id+k;if(!seen.has(id)&&!isPaidK(it.src,k)){seen.add(id);r.push({it,k})}};
  overdueItems().forEach(x=>push(x.it,x.k));billsFor(PFX).forEach(it=>push(it,PFX));
  return r;
}
function payBill(it,k){
  if(isPaidK(it.src,k)){say('Essa conta já está paga.','bot');return}
  act('pagamento de '+it.name,()=>togglePaid(it,k));
  const left=openBills().length;
  ok(`Marquei como paga: ${it.name}${k!==PFX?' ('+mlabel(k)+')':''}, ${brl(it.amount)}.${left?` Ainda há ${left} conta${left>1?'s':''} a pagar.`:' Não há mais contas pendentes.'}`);
}
function doAporte(x,v,k){
  act('aporte em '+x.name,()=>addAporte(x,k,v));
  ok(`Aporte de ${brl(v)} registrado em ${x.name} (${mlabel(k)}). Total aplicado: ${brl(x.invested)}.`);
}
function doCurrent(x,v){
  act('valor atual de '+x.name,()=>setCurrentVal(x,v));
  const g=x.current-x.invested;
  ok(`${x.name} agora vale ${brl(v)} (${g>=0?'+':'−'}${brl(Math.abs(g))} sobre ${brl(x.invested)} aplicados).`);
}
function doDebtPay(d,v,inst){
  let done=false;
  act('pagamento em '+d.name,()=>{done=payDebt(d,v,inst)});
  if(!done){undoStack.pop();return say('Essa dívida já está quitada.','bot')}
  const r=d.total-d.paid;
  ok(`Pago ${brl(Math.min(v,d.total))} em ${d.name}${inst&&d.installments?` (parcela ${d.instPaid}/${d.installments})`:''}. ${r>0?'Saldo devedor: '+brl(r)+'.':'Dívida quitada!'}`);
}
function doGoal(g,v){
  act('valor guardado em '+g.title,()=>{g.current+=v});
  const pc=g.target?Math.min(100,Math.round(g.current/g.target*100)):0;
  ok(`Guardei ${brl(v)} em “${g.title}”: ${brl(g.current)} de ${brl(g.target)} (${pc}%).`);
}
function amt(raw){const t=parseMsg(raw);return t&&t.amount>0?t:null}

function newFixed(raw){
  const t=parseMsg(raw.replace(/^\s*fixo\s*/i,''));
  if(!t){say('Para cadastrar uma conta fixa, escreva: “fixo 1500 aluguel dia 5”.','bot');return true}
  act('conta fixa '+t.desc,()=>addFixed(t.desc,t.amount,t._day||0));
  ok(`Conta fixa cadastrada: ${t.desc}, ${brl(t.amount)} todo mês${t._day?' (dia '+t._day+')':''}. Ela aparece em Pagamentos a partir deste mês.`);
  return true;
}
function newInstallments(raw){
  let r=raw.replace(/^\s*(conta\s+)?(parcelado|parcelada|parcelei)\s*/i,'');
  let n=0,per=false,m;
  if((m=r.match(/(\d{1,2})\s*x\s*de\s*/i))){n=+m[1];per=true;r=r.replace(m[0],' ')}
  else if((m=r.match(/(?:em\s+)?(\d{1,2})\s*(?:x\b|vezes|parcelas)/i))){n=+m[1];r=r.replace(m[0],' ')}
  const next=/(prox(imo)?\s*mes|mes\s*que\s*vem)/i.test(r);r=r.replace(/(a\s+partir\s+do\s+)?(prox(imo)?\s*mes|mes\s*que\s*vem)/ig,' ');
  const t=parseMsg(r);
  if(!t||!(n>=2)){say('Para parcelar, escreva por exemplo: “parcelado 1200 celular em 6x” (total dividido) ou “parcelado 6x de 200 celular”.','bot');return true}
  const v=per?t.amount:Math.round(t.amount/n*100)/100,day=t._day||0;
  const start=next||(day&&day<T)?addM(PFX,1):PFX;
  act('conta parcelada '+t.desc,()=>addBills(t.desc,v,start,day,n));
  ok(`Conta parcelada criada: ${t.desc}, ${n}x de ${brl(v)} (total ${brl(v*n)}), a partir de ${mlabel(start)}${day?', dia '+day:''}.`);
  return true;
}
function newInvest(raw){
  const r=raw.replace(/^\s*(novo|criar|cadastrar|cadastra|adicionar|adiciona)\s+(investimento|aplicacao|aplicação)\s*(de|em|no|na)?\s*/i,'');
  const t=r.trim()?parseMsg(r):null;
  if(t&&t.amount>0&&t.desc&&t.desc!==t.cat){wizInvest({name:t.desc,kind:kindOf(raw),a:t.amount})}
  else wizInvest();
  return true;
}
function newGoal(raw){
  const r=raw.replace(/^\s*(nova|criar|cadastrar|cadastra|adicionar|adiciona)\s+meta\s*(de|para|da)?\s*/i,'');
  const t=r.trim()?parseMsg(r):null;
  if(t&&t.amount>0&&t.desc&&t.desc!==t.cat)wizGoal({title:t.desc,target:t.amount});else wizGoal();
  return true;
}
function help(){
  say('Posso lançar quase tudo por aqui:\n• Gasto: “gastei 45 no mercado”\n• Entrada: “recebi 3000 de salário”\n• Conta fixa: “fixo 1500 aluguel dia 5”\n• Parcelada: “parcelado 1200 celular em 6x” ou “parcelado 6x de 200 celular”\n• Pagar conta: “paguei a luz”\n• Aporte: “aporte 500 tesouro”\n• Valor atual: “tesouro vale 5200”\n• Novo investimento: “novo investimento CDB 1000”\n• Dívida: “pagar parcela carro”, “amortizar 300 carro”, “nova dívida”\n• Meta: “guardar 200 na meta viagem”, “nova meta viagem 5000”\n• Consultas: “resumo”, “contas a pagar”, “meus investimentos”, “minhas dívidas”, “minhas metas”\n• “desfazer” desfaz a última ação.','bot');
  idle();return true;
}
function summary(){
  const s=stats();
  if(!s.m.length)return `Ainda não há lançamentos em ${MES}. Me conte um gasto ou uma entrada para começar.`;
  return `Em ${MES}: entrou ${brl(s.inc)}, saiu ${brl(s.out)}. Saldo de ${brl(s.bal)}.\n`+
    (s.proj>=0?`No ritmo atual, você fecha o mês com ${brl(s.proj)} sobrando.`:`No ritmo atual, faltam ${brl(-s.proj)} para fechar o mês.`);
}
function consult(s){
  if(/\b(resumo|saldo|como estou|como estao|situacao|projecao)\b/.test(s)){say(summary(),'bot');idle();return true}
  if(/(contas?\s+(a\s+pagar|pendentes?|em\s+atraso|abertas?)|o\s+que\s+(falta|tenho)\s+(pra\s+|para\s+)?pagar|pendencias?|vencendo)/.test(s)){
    const o=openBills();
    if(!o.length)say('Nenhuma conta pendente agora.','bot');
    else{const tot=o.reduce((a,x)=>a+x.it.amount,0);
      say(o.slice(0,12).map(x=>`• ${x.it.name}${x.it.day?' (dia '+x.it.day+')':''}${x.k!==PFX?' · '+mlabel(x.k):''}: ${brl(x.it.amount)}${statusOf(x.it,x.k)[0]==='Atrasado'?' — atrasada':''}`).join('\n')+`\nTotal pendente: ${brl(tot)}.`,'bot')}
    idle();return true;
  }
  if(/(investimentos|quanto\s+(eu\s+)?tenho\s+investido|patrimonio|carteira)/.test(s)){
    if(!invest.length)say('Você ainda não cadastrou investimentos. Escreva “novo investimento”.','bot');
    else{invest.forEach(fixInv);const cur=invest.reduce((a,x)=>a+x.current,0),ap=invest.reduce((a,x)=>a+x.invested,0);
      say(invest.map(x=>`• ${x.name} (${x.kind}): ${brl(x.current)}`).join('\n')+`\nTotal: ${brl(cur)} (aplicado ${brl(ap)}).`,'bot')}
    idle();return true;
  }
  if(/(dividas|quanto\s+(eu\s+)?devo|o\s+que\s+devo)/.test(s)){
    const o=debts.filter(d=>d.total-d.paid>0);
    if(!o.length)say('Nenhuma dívida em aberto.','bot');
    else say(o.map(d=>`• ${d.name}${d.creditor?' ('+d.creditor+')':''}: ${brl(d.total-d.paid)}${d.installments?` · ${d.instPaid}/${d.installments} parcelas`:''}`).join('\n')+`\nTotal devido: ${brl(o.reduce((a,d)=>a+d.total-d.paid,0))}.`,'bot');
    idle();return true;
  }
  if(/\bmetas?\b/.test(s)){
    if(!goals.length)say('Você ainda não tem metas. Escreva “nova meta”.','bot');
    else say(goals.map(g=>`• ${g.title}: ${brl(g.current)} de ${brl(g.target)} (${g.target?Math.min(100,Math.round(g.current/g.target*100)):0}%)`).join('\n'),'bot');
    idle();return true;
  }
  return false;
}
function intents(raw,s){
  const digit=/\d/.test(s),t=amt(raw);
  if(/^(novo|nova|criar|cadastrar|cadastra|adicionar|adiciona)\s+(investimento|aplicacao)/.test(s))return newInvest(raw);
  if(/^(nova|novo|criar|cadastrar|cadastra|adicionar|adiciona)\s+(divida|emprestimo|financiamento)/.test(s)){wizDebt();return true}
  if(/^(nova|criar|cadastrar|cadastra|adicionar|adiciona)\s+meta/.test(s))return newGoal(raw);
  if(/^fixo\b/.test(s))return newFixed(raw);
  if(/^(parcelado|parcelada|parcelei|conta parcelada)\b/.test(s))return newInstallments(raw);
  if(/^(ajuda|help|menu|comandos|exemplos|o que voce faz)\b/.test(s))return help();

  const payV=/\b(paguei|pago|pagar|quitei|quitar|liquidei|amortizei|amortizar|abati|abater|baixei|marcar|marca)\b/.test(s);
  const wantsDebt=/\b(parcela|divida|amortiz\w*|quitei|quitar|liquidei|abat\w*)\b/.test(s);
  // dívidas
  const openD=debts.filter(d=>d.total-d.paid>0);
  if(openD.length&&(payV||wantsDebt)){
    const hit=findBy(openD,raw,d=>[d.name,d.creditor]);
    if(hit.length||/\bdivida\b/.test(s)||/\bamortiz/.test(s)){
      const go=d=>{
        const rest=d.total-d.paid,wantsInst=/\bparcela\b/.test(s);
        let v=t?t.amount:0,inst=false;
        if(wantsInst&&(!v||Math.abs(v-d.monthly)<.01)&&d.monthly>0){v=d.monthly;inst=true}
        else if(!v&&/\b(quitei|quitar|liquidei|tudo|total)\b/.test(s))v=rest;
        else if(!v&&d.monthly>0&&!/\bamortiz/.test(s)){v=d.monthly;inst=true}
        if(!(v>0))return askAmount(`Quanto você pagou em ${d.name}? (saldo devedor ${brl(rest)})`,x=>doDebtPay(d,x,false));
        doDebtPay(d,v,inst);
      };
      pickOne((hit.length?hit:openD).map(d=>({label:d.name+(d.creditor?' ('+d.creditor+')':''),v:d})),'dívida',go);
      return true;
    }
  }
  // aportes e valor atual
  const invV=/\b(aporte|aportei|aportar|investi|investir|apliquei|aplicar|depositei)\b/.test(s);
  const curV=/\b(vale|valendo|valor atual|atualizar|atualiza|atualizei|esta com|ta com)\b/.test(s);
  const ihit=invest.length?findBy(invest,raw,x=>[x.name,x.kind]):[];
  if(invV||(curV&&digit&&ihit.length)){
    if(!invest.length){say('Você ainda não tem investimentos cadastrados. Quer criar um?','bot');setChips([S('Novo investimento','novo investimento')].concat(CANCEL));return true}
    const go=x=>{
      if(curV&&!invV){if(t)doCurrent(x,t.amount);else askAmount(`Quanto ${x.name} vale hoje?`,v=>doCurrent(x,v));return}
      const k=t?t.date.slice(0,7):PFX;
      if(t)doAporte(x,t.amount,k);else askAmount(`Quanto você aportou em ${x.name}?`,v=>doAporte(x,v,PFX));
    };
    pickOne((ihit.length?ihit:invest).map(x=>({label:x.name,v:x})),'investimento',go);
    return true;
  }
  // metas
  const gV=/\b(guardei|guardar|guarde|juntei|juntar|poupei|poupar|reservei|reservar|separei|separar)\b/.test(s);
  if(gV){
    const ghit=goals.length?findBy(goals,raw,g=>[g.title]):[],meta=/\bmeta\b/.test(s);
    if(!goals.length&&meta){say('Você ainda não tem metas. Quer criar uma?','bot');setChips([S('Nova meta','nova meta')].concat(CANCEL));return true}
    if(goals.length&&(ghit.length||meta)){
      pickOne((ghit.length?ghit:goals).map(g=>({label:g.title,v:g})),'meta',g=>{if(t)doGoal(g,t.amount);else askAmount(`Quanto você guardou em “${g.title}”?`,v=>doGoal(g,v))});
      return true;
    }
  }
  // pagar conta (marcar como paga)
  if(payV){
    const ob=openBills(),hit=findBy(ob,raw,x=>[x.it.name.replace(/\(\d+\/\d+\)/,'')]).filter(x=>!t||Math.abs(t.amount-x.it.amount)<.01);
    if(hit.length){
      const same=hit.every(x=>x.it.name===hit[0].it.name);
      const list=same?[hit.slice().sort((a,b)=>a.k<b.k?-1:1)[0]]:hit;
      pickOne(list.map(x=>({label:x.it.name+(x.k!==PFX?' ('+mlabel(x.k)+')':''),v:x})),'conta',x=>payBill(x.it,x.k));
      return true;
    }
  }
  if(!digit&&consult(s))return true;
  return false;
}
function handle(raw){
  raw=String(raw).trim();const s=norm(raw);
  if(!s)return;
  say(raw,'me');
  if(/^(cancelar|cancela|esquece|deixa pra la)\b/.test(s)){say(pend?'Tudo bem, cancelei.':'Nada em andamento.','bot');pend=null;return idle()}
  if(/^(desfazer|desfaz|apagar ultimo|remover ultimo)/.test(s)){pend=null;undo();return idle()}
  if(pend)return answer(raw);
  if(intents(raw,s))return;
  const q=s.match(/quanto.*(?:gastei|gasto|gastamos).*(?:com|em|de)\s+(.+)$/);
  if(q){
    const k=q[1].replace(/[?!.]/g,'').trim();
    const hit=month().filter(t=>t.type==='out'&&(norm(t.cat).includes(k)||norm(t.desc).includes(k)));
    const tot=hit.reduce((a,t)=>a+t.amount,0);
    say(hit.length?`Com “${k}” você gastou ${brl(tot)} em ${MES} (${hit.length} lançamento${hit.length>1?'s':''}).`:`Não achei gastos com “${k}” em ${MES}.`,'bot');
    return idle();
  }
  const t=parseMsg(raw);
  if(!t){say('Não encontrei um valor nessa mensagem. Toque num atalho abaixo ou escreva, por exemplo: “gastei 45 no mercado”. Escreva “ajuda” para ver tudo que sei fazer.','bot');return idle()}
  const fut=t._f;delete t._f;delete t._day;
  act((t.type==='in'?'entrada ':'gasto ')+t.desc,()=>{tx.push(t)});
  const quando=t.date===iso(Y,M,T)?'hoje':t.date.slice(8)+'/'+t.date.slice(5,7);
  ok(`Anotado: ${t.type==='in'?'entrada':'saída'} de ${brl(t.amount)} em ${t.cat} (${quando}).${fut?'\nO dia informado ainda não chegou, então lancei em hoje. Contas futuras ficam em Conta fixa ou Parcelada.':''}\nSaldo de ${MES}: ${brl(stats().bal)}.`);
}
function toggleChat(open){
  $('#chat').classList.toggle('hidden',!open);$('#chat').classList.toggle('flex',open);
  $('#chat-fab').classList.toggle('hidden',open);
  try{localStorage.setItem('fin.min',open?'0':'1')}catch(e){}
  if(open)setTimeout(()=>{try{$('#q').focus()}catch(e){}},50);
}

function toast(msg,kind){
  const el=document.createElement('div');
  el.className='pointer-events-auto text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg text-white '+(kind==='err'?'bg-rose-600':kind==='info'?'bg-slate-700':'bg-emerald-600');
  el.textContent=msg;$('#toast-container').appendChild(el);
  setTimeout(()=>el.remove(),3200);
}
function openM(id){const e=document.getElementById(id);e.classList.remove('hidden');e.classList.add('flex')}
function closeM(id){const e=document.getElementById(id);e.classList.add('hidden');e.classList.remove('flex')}
const isOpen=id=>!document.getElementById(id).classList.contains('hidden');
function toggleSidebar(){
  const s=$('#sidebar'),open=s.classList.contains('-translate-x-full');
  s.classList.toggle('-translate-x-full',!open);$('#sidebar-backdrop').classList.toggle('hidden',!open);
}
function togglePrivacy(){
  const on=document.body.classList.toggle('priv');
  $('#privacy-btn').innerHTML=`<i data-lucide="${on?'eye-off':'eye'}" class="w-4 h-4"></i>`;icons();
}
function toggleTheme(){
  const h=document.documentElement,dark=h.classList.contains('light');
  h.classList.remove(dark?'light':'dark');h.classList.add(dark?'dark':'light');
  try{localStorage.setItem('fin.theme',dark?'dark':'light')}catch(e){}
  themeIcon();render();
}
function themeIcon(){
  const dark=document.documentElement.classList.contains('dark');
  $('#theme-btn').innerHTML=`<i data-lucide="${dark?'sun':'moon'}" class="w-4 h-4"></i>`;icons();
}
function icons(){try{window.lucide&&lucide.createIcons()}catch(e){}}
const TITLES={overview:'Visão Geral',payments:'Pagamentos',investments:'Investimentos',debts:'Dívidas',goals:'Metas'};
function switchTab(t){
  tab=t;
  Object.keys(TITLES).forEach(k=>{
    $('#tab-'+k).classList.toggle('hidden',k!==t);
    $('#nav-'+k).className='nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all '+(k===t?'bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20':'text-slate-400 hover:text-white hover:bg-slate-800/60');
  });
  $('#page-title').textContent=TITLES[t];
  $('#period-wrap').classList.toggle('md:block',t==='overview');
  if(!$('#sidebar').classList.contains('-translate-x-full')&&innerWidth<1024)toggleSidebar();
  render();try{window.scrollTo(0,0)}catch(e){}
}
function changePeriod(v){ovK=v;render()}
function mk(id,cfg){
  if(!window.Chart)return;
  const c=document.getElementById(id);if(!c)return;
  if(charts[id])charts[id].destroy();
  cfg.options=Object.assign({responsive:true,maintainAspectRatio:false,animation:false},cfg.options||{});
  try{charts[id]=new Chart(c,cfg)}catch(e){}
}
const dark=()=>document.documentElement.classList.contains('dark');
const tc=()=>dark()?{tick:'#94a3b8',grid:'#1e293b',ring:'#0B1120'}:{tick:'#64748b',grid:'#e2e8f0',ring:'#ffffff'};
const tip={callbacks:{label:c=>' '+(c.dataset.label?c.dataset.label+': ':'')+brl(c.parsed.y!==undefined&&c.parsed.y!==null&&c.chart.config.type!=='doughnut'?c.parsed.y:c.parsed)}};
function doughnut(id,legendId,sl,tot){
  mk(id,{type:'doughnut',data:{labels:sl.map(a=>a[0]),datasets:[{data:sl.map(a=>a[1]),backgroundColor:sl.map((a,i)=>PAL[i%PAL.length]),borderWidth:2,borderColor:tc().ring}]},options:{cutout:'68%',plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>' '+c.label+': '+brl(c.parsed)}}}}});
  $(legendId).innerHTML=sl.length?sl.map((a,i)=>`<div class="flex items-center justify-between gap-2"><span class="flex items-center gap-2 min-w-0"><span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${PAL[i%PAL.length]}"></span><span class="truncate text-slate-600 dark:text-slate-300">${esc(a[0])}</span></span><span class="font-semibold text-slate-800 dark:text-slate-100 shrink-0">${Math.round(a[1]/tot*100)}%</span></div>`).join(''):'<p class="text-slate-400">Sem dados ainda.</p>';
}
const badge=(t,c)=>{
  const m={emerald:'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',rose:'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400',amber:'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',blue:'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',slate:'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'};
  return `<span class="inline-flex text-[11px] font-semibold px-2 py-0.5 rounded-full ${m[c]||m.slate}">${esc(t)}</span>`;
};
const empty=t=>`<p class="text-sm text-slate-400 py-4 text-center">${t}</p>`;
const delBtn=(act,id,extra)=>`<button type="button" data-act="${act}" data-id="${esc(id)}" ${extra||''} class="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10" aria-label="Excluir"><i data-lucide="trash-2" class="w-4 h-4 pointer-events-none"></i></button>`;
function txRow(t,del){
  const inn=t.type==='in';
  return `<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"><td class="td"><div class="flex items-center gap-3 min-w-0"><div class="w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${inn?'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400':'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400'}"><i data-lucide="${inn?'arrow-down-left':'arrow-up-right'}" class="w-4 h-4"></i></div><div class="min-w-0"><div class="font-medium text-slate-900 dark:text-white truncate">${esc(t.desc)}</div><div class="text-xs text-slate-500 sm:hidden">${esc(t.cat)}</div></div></div></td><td class="td hide-sm">${badge(t.cat,'slate')}</td><td class="td text-slate-500 dark:text-slate-400 whitespace-nowrap">${dmy(t.date)}</td><td class="td text-right font-semibold whitespace-nowrap ${inn?'text-emerald-600 dark:text-emerald-400':'text-slate-900 dark:text-white'}">${$m(t.amount).replace('>','>'+(inn?'+ ':'− '))}</td>${del?`<td class="td text-center">${delBtn('tx-del',t.id)}</td>`:''}</tr>`;
}
function billCheck(it,k,compact){
  const paid=isPaidK(it.src,k),[st,c]=statusOf(it,k);
  return `<label class="flex items-center gap-3 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 ${paid?'opacity-70':''} cursor-pointer">
<input type="checkbox" class="ck" data-pay="${it.kind}|${esc(it.src.id)}|${k}" ${paid?'checked':''} aria-label="${paid?'Desmarcar':'Confirmar'} pagamento de ${esc(it.name)}">
<span class="flex-1 min-w-0"><span class="block text-sm font-medium text-slate-900 dark:text-white truncate ${paid?'line-through':''}">${esc(it.name)}</span><span class="block text-xs text-slate-500 dark:text-slate-400">${it.day?'dia '+it.day+' · ':''}${esc(it.cat)}${k!==PFX?' · '+mlabel(k):''}</span></span>
<span class="text-right shrink-0"><span class="block text-sm font-semibold text-slate-900 dark:text-white">${$m(it.amount)}</span>${badge(st,c)}</span></label>`;
}

/* ===== render principal ===== */

/* ===== salário automático ===== */
let salaryReady=false;
const salCfg=()=>settings.find(s=>s.id==='salary');
function applySalary(){
  const c=salCfg();if(!c||!c.active||!(c.amount>0))return;
  let k=c.from||PFX;const lim=addM(PFX,-36);if(k<lim)k=lim;let changed=false;
  for(;k<=PFX;k=addM(k,1)){
    const d=Math.min(c.day||30,dimOf(k));
    if(k===PFX&&T<d)continue;
    const id='sal-'+k;
    if(tx.some(t=>t.id===id||t.sal===k))continue;
    tx.push({id,type:'in',amount:c.amount,cat:'Salário',desc:'Salário',date:k+'-'+String(d).padStart(2,'0'),sal:k});changed=true;
  }
  if(changed)persist();
  return changed;
}
function openSalaryModal(){
  const c=salCfg()||{};
  $('#sal-amount').value=c.amount?String(c.amount).replace('.',','):'';
  $('#sal-day').value=c.day||30;$('#sal-active').checked=c.active!==false;
  openM('salary-modal');
}
function renderSalaryNote(){
  const c=salCfg(),el=$('#sal-note');if(!el)return;
  el.innerHTML=c&&c.active&&c.amount>0?`Salário automático: ${$m(c.amount)} no dia ${c.day||30}`:'Salário automático desligado';
}

function render(){
  if(salaryReady)applySalary();
  renderSide();renderAlerts();
  if(tab==='overview')renderOverview();
  if(tab==='payments'){renderPayments();renderMen();renderFixed();renderHistory()}
  if(tab==='investments')renderInv();
  if(tab==='debts')renderDebts();
  if(tab==='goals')renderGoals();
  if(isOpen('due-modal'))fillDue();
  icons();
}
function renderSide(){
  $('#current-date-label').textContent=now.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const s=stats(PFX),rate=s.inc>0?s.bal/s.inc*100:null;
  const b=$('#health-badge'),bar=$('#health-bar');
  let lab='—',cls='bg-slate-700 text-slate-300',txt='Lance entradas e saídas para ver como você está.';
  if(rate!==null){
    if(rate>=20){lab='Ótima';cls='bg-emerald-500/20 text-emerald-400';txt=`Você está poupando ${rate.toFixed(0)}% do que entra este mês.`}
    else if(rate>=5){lab='Boa';cls='bg-emerald-500/20 text-emerald-400';txt=`Sobram ${rate.toFixed(0)}% das entradas. Dá para poupar mais.`}
    else if(rate>=0){lab='Apertada';cls='bg-amber-500/20 text-amber-400';txt='Quase tudo que entra está saindo este mês.'}
    else{lab='Atenção';cls='bg-rose-500/20 text-rose-400';txt='As saídas passaram das entradas este mês.'}
  }else if(s.out>0){lab='Atenção';cls='bg-rose-500/20 text-rose-400';txt='Há saídas e nenhuma entrada lançada neste mês.'}
  b.textContent=lab;b.className='text-xs font-bold px-2 py-0.5 rounded-full '+cls;
  $('#health-text').textContent=txt;
  bar.style.width=Math.max(4,Math.min(100,rate===null?0:(rate/30)*100))+'%';
}
function renderAlerts(){
  const od=overdueItems().length,nb=$('#nav-badge'),ab=$('#abar');
  nb.textContent=od;nb.classList.toggle('hidden',!od);
  ab.classList.toggle('hidden',!od);ab.classList.toggle('flex',!!od);
  $('#atxt').textContent=od?`${od} pagamento${od===1?'':'s'} pendente${od===1?'':'s'} ou em atraso. Marque como pago quando quitar.`:'';
}
function openDue(){
  if(alertItems().length){fillDue();openM('due-modal')}
  else{const o=overdueItems();selK=o.length?o[0].k:PFX;selY=+selK.slice(0,4);switchTab('payments')}
}
function fillDue(){
  const a=alertItems(),L=$('#due-list');
  if(!a.length){closeM('due-modal');return}
  $('#due-title-t').textContent=a.length===1?'Pagamento pendente':a.length+' pagamentos pendentes';
  L.innerHTML=a.map(x=>billCheck(x.it,x.k)).join('');
}
function goDue(){
  const a=alertItems();closeM('due-modal');
  selK=a.length?a[0].k:PFX;selY=+selK.slice(0,4);switchTab('payments');
}

/* ===== Visão geral ===== */
function renderOverview(){
  // seletor de período
  let first=PFX;tx.forEach(t=>{const k=t.date.slice(0,7);if(k<first)first=k});
  const lim=addM(PFX,-24);if(first<lim)first=lim;
  const ops=[];for(let k=PFX;k>=first||ops.length<12;k=addM(k,-1))ops.push(k);
  if(!ops.includes(ovK))ops.push(ovK);
  const sel=$('#period-selector');sel.innerHTML=ops.map(k=>`<option value="${k}">${mfull(k)}</option>`).join('');sel.value=ovK;

  const s=stats(ovK),p=stats(addM(ovK,-1));
  const delta=(a,b,good)=>{
    if(!b)return `<span class="text-slate-400">Sem base no mês anterior</span>`;
    const d=(a-b)/b*100,up=d>=0,ok=good?up:!up;
    return `<span class="inline-flex font-semibold px-2 py-0.5 rounded-md mr-1 ${ok?'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400':'text-rose-600 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-400'}">${up?'▲':'▼'} ${Math.abs(d).toFixed(0)}%</span><span class="text-slate-500 dark:text-slate-400">vs mês anterior</span>`;
  };
  renderSalaryNote();
  $('#kpi-income').textContent=brl(s.inc);$('#kpi-income-delta').innerHTML=delta(s.inc,p.inc,true);
  $('#kpi-expense').textContent=brl(s.out);$('#kpi-expense-delta').innerHTML=delta(s.out,p.out,false);
  const C=tc();

  // categorias
  const by={};s.m.filter(t=>t.type==='out').forEach(t=>by[t.cat]=(by[t.cat]||0)+t.amount);
  doughnut('categoryChart','#category-legend',Object.entries(by).sort((a,b)=>b[1]-a[1]),s.out);

  // fluxo 6 meses
  const ms=[];for(let i=5;i>=0;i--)ms.push(addM(ovK,-i));
  const st6=ms.map(k=>stats(k));
  mk('cashflowChart',{type:'bar',data:{labels:ms.map(mlabel),datasets:[{label:'Entradas',data:st6.map(x=>x.inc),backgroundColor:'#10b981',borderRadius:6,maxBarThickness:28},{label:'Saídas',data:st6.map(x=>x.out),backgroundColor:'#f43f5e',borderRadius:6,maxBarThickness:28}]},
    options:{plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>' '+c.dataset.label+': '+brl(c.parsed.y)}}},scales:{x:{grid:{display:false},ticks:{color:C.tick}},y:{grid:{color:C.grid},ticks:{color:C.tick,callback:v=>'R$ '+v.toLocaleString('pt-BR')}}}}});

  // contas a pagar
  const bl=billsFor(ovK),pend=bl.filter(i=>!isPaidK(i.src,ovK));
  $('#bills-list').innerHTML=bl.length?bl.map(i=>billCheck(i,ovK)).join(''):empty('Nenhuma conta neste mês. Cadastre gastos fixos em Pagamentos.');
  const pb=$('#pending-bills-badge');
  pb.textContent=!bl.length?'—':pend.length?pend.length+' pendente'+(pend.length>1?'s':''):'Em dia';
  pb.className='text-xs font-semibold px-2.5 py-1 rounded-full '+(pend.length?'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400':'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400');

  // resumo investimentos / dívidas
  invest.forEach(fixInv);
  const totInv=invest.reduce((a,x)=>a+x.current,0);
  $('#investments-summary-list').innerHTML=invest.length?invest.map(x=>{const g=x.current-x.invested,pc=x.invested?g/x.invested*100:0;
    return `<div><div class="flex items-center justify-between text-sm"><span class="font-medium text-slate-900 dark:text-white truncate">${esc(x.name)} <span class="text-xs font-normal text-slate-500">${esc(x.kind)}</span></span><span class="font-semibold shrink-0">${$m(x.current)}</span></div><div class="flex items-center gap-3 mt-1.5"><div class="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"><div class="h-full bg-emerald-500 rounded-full" style="width:${totInv?Math.round(x.current/totInv*100):0}%"></div></div><span class="text-xs font-semibold ${g>=0?'text-emerald-600 dark:text-emerald-400':'text-rose-600 dark:text-rose-400'}">${g>=0?'+':'−'}${Math.abs(pc).toFixed(1).replace('.',',')}%</span></div></div>`}).join(''):empty('Nenhum investimento ainda.');
  $('#debts-summary-list').innerHTML=debts.length?debts.map(d=>{const rest=d.total-d.paid,pc=d.total?Math.min(100,d.paid/d.total*100):0;
    return `<div><div class="flex items-center justify-between text-sm"><span class="font-medium text-slate-900 dark:text-white truncate">${esc(d.name)}</span><span class="font-semibold shrink-0 ${rest>0?'text-rose-600 dark:text-rose-400':'text-emerald-600 dark:text-emerald-400'}">${rest>0?$m(rest):'Quitada'}</span></div><div class="flex items-center gap-3 mt-1.5"><div class="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"><div class="h-full bg-emerald-500 rounded-full" style="width:${pc}%"></div></div><span class="text-xs text-slate-500">${Math.round(pc)}% pago</span></div></div>`}).join(''):empty('Nenhuma dívida cadastrada.');

  const rec=tx.slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:a.id<b.id?1:-1).slice(0,6);
  $('#recent-tbody').innerHTML=rec.length?rec.map(t=>txRow(t,false)).join(''):`<tr><td class="td">${empty('Nenhum lançamento ainda.')}</td></tr>`;
}

/* ===== Pagamentos ===== */
function setSel(k){selK=k;selY=+k.slice(0,4);$('#bM').value=k;render()}
function renderPayments(){
  $('#pkt').textContent=mfull(selK);
  const all=billsFor(selK),bl=all.filter(i=>!i.legacy||isPaidK(i.src,selK)),paid=bl.filter(i=>isPaidK(i.src,selK));
  const tot=bl.reduce((a,i)=>a+i.amount,0),pd=paid.reduce((a,i)=>a+i.amount,0);
  $('#pagsum').textContent=all.length?`${paid.length} de ${bl.length} contas pagas · pago ${brl(pd)} · falta ${brl(tot-pd)}`:'Nenhuma conta neste mês. Cadastre gastos fixos ou uma conta avulsa abaixo.';
  $('#pagbar').style.width=(tot?pd/tot*100:0)+'%';
  $('#pay-tbody').innerHTML=all.length?all.map(it=>{
    const [st,c]=statusOf(it,selK),p=isPaidK(it.src,selK);
    return `<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"><td class="td"><input type="checkbox" class="ck" data-pay="${it.kind}|${esc(it.src.id)}|${selK}" ${p?'checked':''} aria-label="${p?'Desmarcar':'Confirmar'} pagamento de ${esc(it.name)}"></td><td class="td"><div class="font-medium text-slate-900 dark:text-white ${p?'line-through opacity-70':''}">${esc(it.name)}</div><div class="text-xs text-slate-500 dark:text-slate-400">${esc(it.cat)} · ${it.kind}</div></td><td class="td hide-sm text-slate-500 dark:text-slate-400">${it.day?'dia '+it.day:'—'}</td><td class="td">${badge(st,c)}</td><td class="td text-right font-semibold whitespace-nowrap">${$m(it.amount)}</td><td class="td">${it.kind==='avulso'?delBtn('bill-del',it.src.id):delBtn('fixed-del',it.src.id)}</td></tr>`;
  }).join(''):`<tr><td colspan="6" class="td">${empty('Nada a pagar neste mês.')}</td></tr>`;
}
function renderMen(){
  $('#ylab').textContent=selY;
  let ti=0,to=0,tp=0,np=0,rows='';
  for(let m=0;m<12;m++){
    const k=selY+'-'+String(m+1).padStart(2,'0'),s=stats(k);
    const pend=billsFor(k).filter(i=>!i.legacy&&!isPaidK(i.src,k)),ap=pend.reduce((a,i)=>a+i.amount,0);
    ti+=s.inc;to+=s.out;tp+=ap;np+=pend.length;
    const cls=k===PFX?'cur':k>PFX?'fut':'',z=n=>n?$m(n):'—';
    const prev=s.inc-s.out-ap;
    rows+=`<tr class="${cls} cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40" data-act="goto-month" data-id="${k}"><td class="td font-medium ${k===PFX?'text-emerald-600 dark:text-emerald-400':''}">${mfull(k).split(' ')[0]}${k===PFX?' · atual':''}</td><td class="td text-right">${z(s.inc)}</td><td class="td text-right">${z(s.out)}</td><td class="td text-right">${ap?$m(ap)+` <span class="text-xs text-slate-400">(${pend.length})</span>`:'—'}</td><td class="td text-right font-semibold ${s.inc||s.out||ap?(prev<0?'text-rose-600 dark:text-rose-400':''):''}">${s.inc||s.out||ap?$m(prev):'—'}</td></tr>`;
  }
  $('#mtb').innerHTML=rows;
  $('#mtf').innerHTML=`<tr><td class="td">Total ${selY}</td><td class="td text-right">${$m(ti)}</td><td class="td text-right">${$m(to)}</td><td class="td text-right">${$m(tp)}</td><td class="td text-right">${$m(ti-to-tp)}</td></tr>`;
  const od=overdueItems().length;
  $('#mensum').textContent=`Em ${selY}: entrou ${brl(ti)}, saiu ${brl(to)} e ainda há ${brl(tp)} a pagar em ${np} conta${np===1?'':'s'}.`+(od?` ${od} em atraso.`:'');
}
function renderFixed(){
  const tot=fixed.reduce((a,f)=>a+f.amount,0);
  $('#ft').textContent=brl(tot);
  $('#fb').innerHTML=fixed.length?fixed.slice().sort((a,b)=>(a.day||99)-(b.day||99)).map(f=>`<tr><td class="py-2.5 font-medium text-slate-900 dark:text-white">${esc(f.name)}</td><td class="py-2.5 hide-sm">${badge(f.cat,'slate')}</td><td class="py-2.5 text-slate-500">${f.day?'dia '+f.day:'—'}</td><td class="py-2.5 text-right font-semibold">${$m(f.amount)}</td><td class="py-2.5 text-right">${delBtn('fixed-del',f.id)}</td></tr>`).join(''):`<tr><td colspan="5">${empty('Nenhum gasto fixo cadastrado. Ex.: Aluguel, internet, plano de saúde.')}</td></tr>`;
  const sl=fixed.filter(f=>f.amount>0).map(f=>[f.name,f.amount]).sort((a,b)=>b[1]-a[1]);
  doughnut('fixedChart','#fixed-legend',sl,tot);
}
function renderHistory(){
  const q=norm(txQ);
  $('.tx-filter-btn')&&document.querySelectorAll('.tx-filter-btn').forEach(b=>{const on=b.dataset.filter===txF;b.className='tx-filter-btn px-3 py-1 rounded-lg '+(on?'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white':'text-slate-500 dark:text-slate-400')});
  const L=tx.filter(t=>(txF==='all'||t.type===txF)&&(!q||norm(t.desc+' '+t.cat).includes(q))).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:a.id<b.id?1:-1).slice(0,150);
  $('#transactions-tbody').innerHTML=L.length?L.map(t=>txRow(t,true)).join(''):`<tr><td colspan="5" class="td">${empty('Nenhum lançamento encontrado.')}</td></tr>`;
}
function filterTx(f){txF=f;renderHistory();icons()}
function searchTx(v){txQ=v;renderHistory();icons()}

/* ===== Investimentos ===== */
function fixInv(x){
  if(!x.hist||!Object.keys(x.hist).length)x.hist={[PFX]:{ap:x.invested,r:x.current-x.invested}};
  migrate(x);sync(x);
}
function migrate(x){
  const h=x.hist||{};let cum=0;
  Object.keys(h).sort().forEach(k=>{
    let e=h[k];if(typeof e!=='object')e=h[k]={a:x.invested,v:e};
    const c=e.a!=null?e.a:cum+(e.ap||0);
    if(e.v!=null){e.r=e.v-c;delete e.v}
    cum=c;
  });
}
function entries(x){
  const h=x.hist||{},out=[];let cum=0,r=0;
  Object.keys(h).sort().forEach(k=>{
    const e=h[k],prev=cum;
    cum=e.a!=null?e.a:cum+(e.ap||0);
    if(e.r!=null)r=e.r;
    out.push({k,ap:cum-prev,a:cum,v:cum+r});
  });
  return out;
}
function sync(x){const e=entries(x),l=e[e.length-1];if(l){x.invested=l.a;x.current=l.v}}
function series(x){
  const e=entries(x);if(!e.length)return [];
  const by={};e.forEach(q=>by[q.k]=q);
  const ms=[];let yy=+e[0].k.slice(0,4),mm=+e[0].k.slice(5,7);
  for(;;){const k=yy+'-'+String(mm).padStart(2,'0');ms.push(k);if(k>=PFX)break;mm++;if(mm>12){mm=1;yy++}}
  let pa=e[0].a,pv=e[0].v;
  return ms.map(k=>{const q=by[k];if(q){pa=q.a;pv=q.v}return {k,a:pa,v:pv,real:!!q}}).slice(-24);
}
function lineChart(x,W){
  const pts=series(x);
  if(pts.length<2)return '';
  const pl=14,pr=14,PH=80,n=pts.length,top1=22,top2=top1+PH+36,H=top2+PH+24;
  const X=i=>pl+i/(n-1)*(W-pl-pr);
  const b0=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
  const rng=(arr,z)=>{let lo=Math.min(...arr),hi=Math.max(...arr);if(z){lo=Math.min(lo,0);hi=Math.max(hi,0)}if(hi===lo){const d=Math.max(1,Math.abs(hi)*.1);hi+=d;lo-=d}const m=(hi-lo)*.3;return [lo-m,hi+m]};
  const T_=(xx,y,an,c,t,w)=>`<text x="${xx.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${an}" font-size="11" ${w?'font-weight="600" ':''}fill="${c}">${t}</text>`;
  const panel=(vals,top,title,color,zero)=>{
    const [lo,hi]=rng(vals,zero),Yy=v=>top+(hi-v)/(hi-lo)*PH;
    const line=vals.map((v,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Yy(v).toFixed(1)).join(' ');
    const dots=vals.map((v,i)=>pts[i].real?`<circle cx="${X(i).toFixed(1)}" cy="${Yy(v).toFixed(1)}" r="3.5" fill="${color}"/>`:'').join('');
    return `<line x1="${pl}" x2="${W-pr}" y1="${top+PH}" y2="${top+PH}" stroke="var(--line)"/>`
      +(zero?`<line x1="${pl}" x2="${W-pr}" y1="${Yy(0).toFixed(1)}" y2="${Yy(0).toFixed(1)}" stroke="var(--line)" stroke-dasharray="3 4"/>`:'')
      +T_(pl,top-9,'start','var(--mute)',title)
      +`<path d="${line}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round"/>${dots}`
      +T_(X(0),Yy(vals[0])-9,'start','var(--ink)',b0(vals[0]),1)+T_(X(n-1),Yy(vals[n-1])-9,'end','var(--ink)',b0(vals[n-1]),1);
  };
  const A=pts.map(q=>q.a),R=pts.map(q=>q.v-q.a),rc=R[n-1]>=0?'var(--in)':'var(--out)';
  let lab='';const step=Math.ceil(n/6);
  for(let i=0;i<n;i++){if(i===n-1||(i%step===0&&n-1-i>=Math.ceil(step/2)))lab+=T_(X(i),H-6,i===0?'start':i===n-1?'end':'middle','var(--mute)',mlabel(pts[i].k))}
  return `<svg viewBox="0 0 ${W} ${H}" class="w-full h-auto" role="img" aria-label="Evolução mensal de ${esc(x.name)}: valor aplicado e rendimento">${panel(A,top1,'Valor aplicado (R$)','var(--ink)',false)}${panel(R,top2,'Rendimento (R$)',rc,true)}${lab}</svg>`;
}
function renderInv(){
  invest.forEach(fixInv);
  const ap=invest.reduce((a,x)=>a+x.invested,0),cur=invest.reduce((a,x)=>a+x.current,0),g=cur-ap;
  $('#inv-kpi-total').textContent=brl(cur);
  $('#inv-kpi-applied').textContent=invest.length?`${brl(ap)} aplicados`:'';
  const am=invest.reduce((a,x)=>{const e=entries(x).find(q=>q.k===PFX);return a+(e?e.ap:0)},0);
  $('#inv-kpi-month').textContent=brl(am);$('#inv-kpi-month-sub').textContent='Aportes registrados em '+MES;
  $('#inv-kpi-count').textContent=invest.length;
  const top=invest.slice().sort((a,b)=>b.current-a.current)[0];
  $('#inv-kpi-top').textContent=top?'Maior posição: '+top.name:'Cadastre o primeiro investimento';
  const by={};invest.forEach(x=>by[x.kind]=(by[x.kind]||0)+x.current);
  renderProj();
  doughnut('investChart','#invest-legend',Object.entries(by).filter(a=>a[1]>0).sort((a,b)=>b[1]-a[1]),cur);

  const box=$('#icards');box.innerHTML='';
  if(!invest.length){box.innerHTML='<div class="card">'+empty('Cada investimento ganha um card com histórico mensal, valor aplicado e rendimento.')+'</div>';return}
  const W=Math.round(Math.max(280,Math.min(900,(box.clientWidth||700)-48)));
  invest.forEach(x=>{
    const g2=x.current-x.invested,chart=lineChart(x,W),ent=entries(x),el=document.createElement('div');
    el.className='card';el.dataset.inv=x.id;
    const gc=g2>=0?'text-emerald-600 dark:text-emerald-400':'text-rose-600 dark:text-rose-400';
    el.innerHTML=`<div class="flex items-start justify-between gap-3"><div><h3 class="text-base font-bold text-slate-900 dark:text-white">${esc(x.name)}</h3>${badge(x.kind,'slate')}</div>${delBtn('inv-del',x.id)}</div>
<div class="grid grid-cols-3 gap-3 mt-4"><div><span class="block text-xs text-slate-500 dark:text-slate-400">Valor aplicado</span><strong class="text-sm sm:text-base">${$m(x.invested)}</strong></div><div><span class="block text-xs text-slate-500 dark:text-slate-400">Valor atual</span><strong class="text-sm sm:text-base">${$m(x.current)}</strong></div><div><span class="block text-xs text-slate-500 dark:text-slate-400">Rendimento</span><strong class="text-sm sm:text-base ${gc}">${sgn(g2)} · ${pct(x.invested?g2/x.invested*100:0)}</strong></div></div>
<div class="mt-4">${chart||'<p class="text-xs text-slate-400">Registre aportes de outros meses abaixo para ver os gráficos de evolução.</p>'}</div>
<h4 class="text-sm font-bold mt-5 mb-2">Registrar aporte</h4>
<div class="grid grid-cols-2 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end"><div><label class="lbl">Mês</label><input type="month" max="${PFX}" value="${PFX}" class="inp i-mon"></div><div><label class="lbl">Aporte</label><input inputmode="decimal" placeholder="Valor aportado" class="inp i-ap"></div><button type="button" data-act="inv-reg" class="btn col-span-2 sm:col-span-1">Registrar</button></div>
<p class="i-msg text-xs text-emerald-600 dark:text-emerald-400 mt-2" role="status">${flash&&flash.id===x.id?esc(flash.t):''}</p>
<h4 class="text-sm font-bold mt-4 mb-2">Histórico mensal</h4>
<div class="overflow-auto max-h-56 rounded-xl border border-slate-200/80 dark:border-slate-800"><table class="w-full text-sm"><thead><tr class="bg-slate-50 dark:bg-slate-800/40"><th class="th">Mês</th><th class="th text-right">Aporte</th><th class="th text-right">Aplicado</th><th class="th text-right">Rendimento</th><th class="th"></th></tr></thead><tbody class="divide-y divide-slate-100 dark:divide-slate-800">${ent.slice().reverse().map(q=>{const r=q.v-q.a;return `<tr><td class="td !py-2">${mlabel(q.k)}</td><td class="td !py-2 text-right">${q.ap?brl(q.ap):'—'}</td><td class="td !py-2 text-right">${brl(q.a)}</td><td class="td !py-2 text-right ${r>=0?'text-emerald-600 dark:text-emerald-400':'text-rose-600 dark:text-rose-400'}">${sgn(r)}</td><td class="td !py-2">${ent.length>1?`<button type="button" data-act="inv-delm" data-k="${q.k}" class="text-slate-400 hover:text-rose-500 px-1" aria-label="Excluir mês">×</button>`:''}</td></tr>`}).join('')}</tbody></table></div>
<h4 class="text-sm font-bold mt-4 mb-1">Atualizar valor atual</h4><p class="text-xs text-slate-500 dark:text-slate-400 mb-2">Informe quanto o investimento vale hoje para o portal calcular o rendimento.</p>
<div class="grid grid-cols-[1fr_auto] gap-2.5 items-end"><div><label class="lbl">Valor atual</label><input inputmode="decimal" placeholder="${brl(x.current)}" class="inp i-cur"></div><button type="button" data-act="inv-cur" class="btn2">Atualizar</button></div>`;
    box.appendChild(el);
  });
  flash=null;
}
/* ===== projeção do patrimônio ===== */
let proj=lsGet('fin.proj',null)||{};
const monthsBetween=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5,7)-+a.slice(5,7));
function projDefaults(sel){
  const list=sel==='all'?invest:invest.filter(x=>x.id===sel);
  // aporte mensal médio dos últimos 3 meses (sem contar a posição inicial de cada ativo)
  const since=addM(PFX,-3);let sum=0;
  list.forEach(x=>entries(x).slice(1).forEach(q=>{if(q.k>since&&q.k<=PFX)sum+=q.ap}));
  // rendimento mensal estimado pelo histórico
  let g=0,base=0;
  list.forEach(x=>{const e=entries(x);if(e.length>=2){const m=Math.max(1,monthsBetween(e[0].k,e[e.length-1].k));g+=x.current-x.invested;base+=x.invested*m}});
  let r=base>0?g/base*100:0.8;
  if(!(r>0))r=0.8;r=Math.min(5,Math.round(r*100)/100);
  return {aporte:Math.round(sum/3*100)/100,rate:r};
}
const fmtN=n=>String(n).replace('.',',');
function renderProj(){
  const sel=$('#pj-sel');if(!sel)return;
  const keep=sel.value||proj.sel||'all';
  sel.innerHTML='<option value="all">Todos os investimentos</option>'+invest.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');
  sel.value=[...sel.options].some(o=>o.value===keep)?keep:'all';
  if(proj.sel!==sel.value){proj.sel=sel.value;proj.touchedA=false;proj.touchedR=false}
  const df=projDefaults(sel.value);
  if(!proj.months)proj.months=12;
  if(!proj.touchedA)proj.aporte=df.aporte;
  if(!proj.touchedR)proj.rate=df.rate;
  const ae=document.activeElement;
  if(ae!==$('#pj-m'))$('#pj-m').value=proj.months;
  if(ae!==$('#pj-a'))$('#pj-a').value=fmtN(proj.aporte);
  if(ae!==$('#pj-r'))$('#pj-r').value=fmtN(proj.rate);
  drawProj();
}
function projChange(){
  const sel=$('#pj-sel');
  if(proj.sel!==sel.value){proj.sel=sel.value;proj.touchedA=false;proj.touchedR=false;renderProj();return}
  const m=parseInt($('#pj-m').value,10);if(m>=1)proj.months=Math.min(600,m);
  const a=$('#pj-a').value.trim(),r=$('#pj-r').value.trim();
  if(a!==''&&!isNaN(parseNum(a))){proj.aporte=Math.max(0,parseNum(a));proj.touchedA=true}
  if(r!==''&&!isNaN(parseNum(r))){proj.rate=Math.max(0,parseNum(r));proj.touchedR=true}
  drawProj();
}
function projSet(m){proj.months=m;$('#pj-m').value=m;drawProj()}
function drawProj(){
  lsSet('fin.proj',proj);
  const list=proj.sel==='all'||!proj.sel?invest:invest.filter(x=>x.id===proj.sel);
  invest.forEach(fixInv);
  const start=list.reduce((a,x)=>a+x.current,0),N=Math.min(600,Math.max(1,proj.months||12)),a=proj.aporte||0,r=(proj.rate||0)/100;
  const labels=['Hoje'],withA=[start],onlyY=[start],onlyA=[start];
  let v=start,w=start;
  for(let i=1;i<=N;i++){
    v=v*(1+r)+a;w=w*(1+r);
    labels.push(mlabel(addM(PFX,i)));withA.push(Math.round(v*100)/100);onlyY.push(Math.round(w*100)/100);onlyA.push(Math.round((start+a*i)*100)/100);
  }
  const C=tc(),end=addM(PFX,N),tot=start+a*N,rend=v-tot;
  mk('projChart',{type:'line',data:{labels,datasets:[
    {label:'Com aportes e rendimento',data:withA,borderColor:'#10b981',backgroundColor:'rgba(16,185,129,.10)',fill:true,tension:.2,pointRadius:0,borderWidth:2.5},
    {label:'Só rendimento (sem novos aportes)',data:onlyY,borderColor:'#3b82f6',pointRadius:0,borderWidth:2,tension:.2},
    {label:'Total aportado (sem rendimento)',data:onlyA,borderColor:'#f59e0b',borderDash:[6,5],pointRadius:0,borderWidth:2,tension:0}]},
    options:{interaction:{mode:'index',intersect:false},plugins:{legend:{display:true,position:'bottom',labels:{color:C.tick,boxWidth:10,usePointStyle:true}},tooltip:{callbacks:{label:c=>' '+c.dataset.label+': '+brl(c.parsed.y)}}},scales:{x:{grid:{display:false},ticks:{color:C.tick,maxTicksLimit:8}},y:{grid:{color:C.grid},ticks:{color:C.tick,callback:x=>'R$ '+x.toLocaleString('pt-BR')}}}}});
  $('#pj-sum').innerHTML=`Em <b>${N} ${N===1?'mês':'meses'}</b> (${mlabel(end)}) você teria cerca de <b class="text-emerald-600 dark:text-emerald-400">${$m(v)}</b>: ${$m(start)} que já tem + ${$m(a*N)} de aportes + ${$m(Math.max(0,rend))} de rendimento estimado.`;
  $('#pj-hint').textContent=(proj.touchedA||proj.touchedR)?'Valores editados por você.':'Aporte e rendimento foram estimados pelo seu histórico; edite como quiser.';
}

function invAct(act,btn){
  const card=btn.closest('[data-inv]'),x=card&&invest.find(z=>z.id===card.dataset.inv);if(!x)return;
  const msg=card.querySelector('.i-msg'),ent=entries(x);
  if(act==='inv-reg'){
    const mi=card.querySelector('.i-mon'),ai=card.querySelector('.i-ap'),k=mi.value||PFX,v=num(ai.value);
    if(k>PFX){msg.textContent='Escolha um mês até o mês atual.';return}
    if(!ai.value.trim()||!(v>0)){msg.textContent='Informe o valor do aporte.';ai.focus();return}
    const ex=ent.find(q=>q.k===k),e=x.hist[k],o={ap:(ex?ex.ap:0)+v};
    if(e&&e.r!=null)o.r=e.r;
    x.hist[k]=o;sync(x);flash={id:x.id,t:`Aporte de ${brl(v)} registrado em ${mlabel(k)}.`};
    persist();render();
  }else if(act==='inv-cur'){
    const vi=card.querySelector('.i-cur'),v=num(vi.value);
    if(!vi.value.trim()||!(v>=0)){msg.textContent='Informe o valor atual.';vi.focus();return}
    const ex=ent.find(q=>q.k===PFX),last=ent[ent.length-1],cumP=ex?ex.a:(last?last.a:x.invested);
    x.hist[PFX]={ap:ex?ex.ap:0,r:v-cumP};sync(x);flash={id:x.id,t:`Valor atual atualizado para ${brl(v)}.`};
    persist();render();
  }else if(act==='inv-delm'){
    delete x.hist[btn.dataset.k];sync(x);persist();render();
  }else if(act==='inv-del'){
    invest=invest.filter(z=>z.id!==x.id);persist();render();
  }
}
function openAporteModal(){
  if(!invest.length){toast('Cadastre um investimento primeiro.','err');switchTab('investments');return}
  $('#ap-inv').innerHTML=invest.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');
  $('#ap-month').value=PFX;$('#ap-month').max=PFX;$('#ap-amount').value='';openM('aporte-modal');
}

/* ===== Dívidas ===== */
const expD=new Set();
function detRow(d,r){
  const it=(l,v)=>`<div><span class="block text-xs text-slate-500 dark:text-slate-400">${l}</span><strong class="text-sm">${v}</strong></div>`;
  const n=d.installments;
  return `<tr class="bg-slate-50/60 dark:bg-slate-800/20"><td colspan="5" class="td"><div class="grid grid-cols-2 md:grid-cols-4 gap-4">`
   +it('Parcelamento',n?`${d.instPaid} de ${n} pagas`:'Sem parcelas fixas')
   +it('Parcelas restantes',n?Math.max(0,n-d.instPaid):'—')
   +it('Valor da parcela',d.monthly?$m(d.monthly):'—')
   +it('Falta para quitar',r>0?$m(r):'Quitada')
   +it('Valor total',$m(d.total))
   +it('Já pago',$m(d.paid))
   +(d.type==='Serasa'?`<label class="col-span-2 md:col-span-4 flex items-center gap-2 text-sm"><input type="checkbox" class="ck" data-neg="${esc(d.id)}" ${d.negativada?'checked':''}> Dívida negativada</label>`:'')
   +`</div></td></tr>`;
}
function renderDebts(){
  const tot=debts.reduce((a,d)=>a+d.total,0),pd=debts.reduce((a,d)=>a+d.paid,0),rest=tot-pd;
  const open=debts.filter(d=>d.total-d.paid>0);
  $('#debt-kpi-total').textContent=brl(rest);
  $('#debt-kpi-count').textContent=open.length?`${open.length} dívida${open.length>1?'s':''} em aberto`:'Nenhuma dívida em aberto';
  const mo=open.reduce((a,d)=>a+Math.min(d.monthly,d.total-d.paid),0);
  const ib=stats(PFX).inc||stats(addM(PFX,-1)).inc;
  $('#debt-kpi-monthly').textContent=brl(mo);
  $('#debt-kpi-income-pct').textContent=(ib?Math.round(mo/ib*100):0)+'% da renda';
  const sr=open.filter(d=>d.type==='Serasa'),neg=sr.filter(d=>d.negativada).length;
  $('#debt-kpi-serasa').textContent=brl(sr.reduce((a,d)=>a+d.total-d.paid,0));
  $('#debt-kpi-serasa-sub').textContent=sr.length?`${sr.length} dívida${sr.length>1?'s':''} · ${neg} negativada${neg===1?'':'s'}`:'Nenhuma dívida Serasa';
  
  const terc=debts.filter(d=>d.type!=='Serasa'),tt=terc.reduce((a,d)=>a+d.total,0),tr=terc.reduce((a,d)=>a+d.total-d.paid,0);
  $('#debt-kpi-terc').textContent=brl(tt);
  $('#debt-kpi-terc-sub').textContent=terc.length?`${terc.length} lançamento${terc.length>1?'s':''} · saldo devedor ${brl(tr)}`:'Nenhuma dívida a terceiros';
  $('#debts-tbody').innerHTML=debts.length?debts.map(d=>{
    const r=d.total-d.paid,pc=d.total?Math.min(100,d.paid/d.total*100):0;
    return `<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"><td class="td"><div class="flex items-start gap-2"><button type="button" data-act="debt-exp" data-id="${esc(d.id)}" aria-expanded="${expD.has(d.id)}" aria-label="Ver detalhes" class="p-1 -ml-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"><i data-lucide="${expD.has(d.id)?'chevron-down':'chevron-right'}" class="w-4 h-4 pointer-events-none"></i></button><div class="min-w-0"><div class="font-medium text-slate-900 dark:text-white">${esc(d.name)}</div><div class="text-xs text-slate-500 dark:text-slate-400">${esc(d.creditor||'—')}</div>${d.type==='Serasa'?`<div class="mt-1">${badge(d.negativada?'Negativada':'Não negativada',d.negativada?'rose':'slate')}</div>`:''}</div></div></td><td class="td min-w-[140px]"><div class="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"><div class="h-full bg-emerald-500 rounded-full" style="width:${pc}%"></div></div><div class="text-xs text-slate-500 mt-1">${d.installments?`${d.instPaid}/${d.installments} parcelas · `:''}${Math.round(pc)}% pago</div></td><td class="td text-right whitespace-nowrap">${d.monthly?$m(d.monthly):'—'}</td><td class="td text-right font-semibold whitespace-nowrap ${r>0?'text-rose-600 dark:text-rose-400':'text-emerald-600 dark:text-emerald-400'}">${r>0?$m(r):'Quitada'}</td><td class="td"><div class="flex items-center justify-center gap-1.5">${delBtn('debt-del',d.id)}</div></td></tr>${expD.has(d.id)?detRow(d,r):''}`;
  }).join(''):`<tr><td colspan="5" class="td">${empty('Nenhuma dívida cadastrada. Use “Nova dívida” para registrar o que você deve.')}</td></tr>`;
}
function payDebt(d,v,inst){
  v=Math.min(v,d.total-d.paid);if(!(v>0))return false;
  d.paid+=v;if(inst)d.instPaid=Math.min(d.installments||1e9,(d.instPaid||0)+1);
  const t={id:uid(),type:'out',amount:v,cat:'Dívidas',desc:(inst?'Parcela — ':'Pagamento — ')+d.name,date:iso(Y,M,T),debt:d.id};
  if(inst)t.inst=true;tx.push(t);persist();render();
  toast('Pago '+brl(v)+' em '+d.name);return true;
}
function debtInputs(){return {total:num($('#debt-original').value||'0')||0,n:parseInt($('#debt-total-inst').value,10)||0,paidN:parseInt($('#debt-paid-inst').value,10)||0,parcela:num($('#debt-monthly-amount').value||'0')||0}}
function debtCalc(){
  const c=calcDebt(debtInputs()),box=$('#debt-calc');
  if(!(c.total>0)){box.textContent='Informe as parcelas e o valor da parcela para calcular o saldo devedor.';return}
  box.innerHTML=`<div class="flex justify-between"><span>${c.n?`Total (${c.n} × ${brl(c.parcela)})`:'Valor total'}</span><b>${brl(c.total)}</b></div>`
   +(c.n?`<div class="flex justify-between"><span>Já pago (${c.paidN} parcela${c.paidN===1?'':'s'})</span><b>${brl(c.paid)}</b></div>`:'')
   +`<div class="flex justify-between text-rose-600 dark:text-rose-400"><span>Saldo devedor (calculado)</span><b>${brl(c.rest)}</b></div>`;
}
function openDebtModal(){$('#debt-form').reset();debtCalc();openM('debt-modal')}

/* ===== Metas ===== */
function renderGoals(){
  $('#goals-grid').innerHTML=goals.length?goals.map(g=>{
    const pc=g.target?Math.min(100,g.current/g.target*100):0;
    return `<div class="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5" data-goal="${esc(g.id)}"><div class="flex items-start justify-between gap-2"><h3 class="font-bold text-slate-900 dark:text-white">${esc(g.title)}</h3>${delBtn('goal-del',g.id)}</div><div class="mt-3 flex items-baseline justify-between"><span class="text-xl font-bold">${$m(g.current)}</span><span class="text-xs text-slate-500">de ${$m(g.target)}</span></div><div class="mt-2 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"><div class="h-full bg-emerald-500 rounded-full" style="width:${pc}%"></div></div><p class="text-xs text-slate-500 mt-1.5">${pc>=100?'Meta atingida 🎉':Math.round(pc)+'% · faltam '+brl(Math.max(0,g.target-g.current))}</p><div class="flex gap-2 mt-3"><input inputmode="decimal" placeholder="Guardar valor" class="inp g-in"><button type="button" data-act="goal-add" class="btn2">Guardar</button></div></div>`;
  }).join(''):`<div class="md:col-span-3">${empty('Nenhuma meta ainda. Crie uma, como “Reserva de emergência” ou “Viagem”.')}</div>`;
}
function openGoalModal(){$('#goal-form').reset();openM('goal-modal')}

/* ===== Novo lançamento ===== */
function openTxModal(){
  const cats=[...Object.keys(KW.out),...Object.keys(KW.in),'Dívidas','Outros'];
  $('#tx-category').innerHTML='<option value="">Automática</option>'+[...new Set(cats)].map(c=>`<option>${esc(c)}</option>`).join('');
  $('#tx-form').reset();$('#tx-date').value=iso(Y,M,T);$('#tx-date').max=iso(Y,M,T);
  openM('tx-modal');
}

/* ===== eventos ===== */
document.addEventListener('change',e=>{
  const ng=e.target.closest&&e.target.closest('[data-neg]');
  if(ng){const dd=debts.find(x=>x.id===ng.dataset.neg);if(dd){dd.negativada=ng.checked;persist();render()}return}
  const c=e.target.closest&&e.target.closest('[data-pay]');if(!c)return;
  const [kind,id,k]=c.dataset.pay.split('|'),it=billsFor(k).find(i=>i.kind===kind&&String(i.src.id)===id);
  if(it)togglePaid(it,k);
});
document.addEventListener('click',e=>{
  if(e.target.id&&/-modal$/.test(e.target.id))return closeM(e.target.id);
  const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
  const a=b.dataset.act,id=b.dataset.id;
  if(a==='hist-restore')return restoreHistory(id);
  if(a==='chat-cat')return chatCat(id);
  if(a==='chat-chip')return chatChip(+id);
  if(a==='proj-set')return projSet(+id);
  if(a==='goto-month')return setSel(id)||switchTab('payments');
  if(a.startsWith('inv-'))return invAct(a,b);
  if(a==='tx-del')return delTx(id);
  if(a==='bill-del'){bills=bills.filter(x=>x.id!==id);persist();return render()}
  if(a==='fixed-del'){fixed=fixed.filter(x=>x.id!==id);persist();return render()}
  if(a==='goal-del'){goals=goals.filter(x=>x.id!==id);persist();return render()}
  if(a==='goal-add'){
    const card=b.closest('[data-goal]'),g=goals.find(x=>x.id===card.dataset.goal),i=card.querySelector('.g-in'),v=num(i.value);
    if(!g||!(v>0)){toast('Informe o valor a guardar.','err');return}
    g.current+=v;persist();render();toast('Guardado '+brl(v)+' em '+g.title);return;
  }
  const d=debts.find(x=>x.id===id);
  if(a==='debt-exp'){expD.has(id)?expD.delete(id):expD.add(id);return render()}
  if(a==='debt-del'){debts=debts.filter(x=>x.id!==id);persist();return render()}
  if(a==='debt-inst'&&d)return payDebt(d,d.monthly,true);
  if(a==='debt-amort'&&d){
    $('#amortize-debt-id').value=d.id;$('#amortize-debt-title').textContent=d.name+(d.creditor?' · '+d.creditor:'');
    $('#amortize-debt-balance').textContent=brl(d.total-d.paid);$('#amortize-amount').value='';openM('amortize-modal');
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')document.querySelectorAll('[id$="-modal"]:not(.hidden)').forEach(m=>closeM(m.id));
});
$('#pprev').onclick=()=>setSel(addM(selK,-1));
$('#pnext').onclick=()=>setSel(addM(selK,1));
$('#ptoday').onclick=()=>setSel(PFX);
$('#yprev').onclick=()=>{selY--;render()};
$('#ynext').onclick=()=>{selY++;render()};
$('#ytoday').onclick=()=>{selY=Y;render()};
$('#f').addEventListener('submit',e=>{e.preventDefault();const v=$('#q').value;$('#q').value='';handle(v)});
$('#fb2').addEventListener('submit',e=>{
  e.preventDefault();
  const n=$('#bN').value.trim(),v=num($('#bV').value),k=$('#bM').value||selK;
  let day=parseInt($('#bD').value,10);day=day>=1&&day<=31?day:0;
  let p=parseInt($('#bP').value,10);p=p>=1?Math.min(p,60):1;
  if(!n||!(v>0)){toast('Informe nome e valor da conta.','err');return}
  for(let i=0;i<p;i++)bills.push({id:uid(),name:p>1?`${n} (${i+1}/${p})`:n,amount:v,month:addM(k,i),day,cat:categorize(n,'out'),paid:{}});
  persist();e.target.reset();$('#bM').value=selK;render();
  toast(p>1?`${p} parcelas de ${brl(v)} criadas a partir de ${mlabel(k)}.`:'Conta adicionada em '+mlabel(k)+'.');
});
$('#ff').addEventListener('submit',e=>{
  e.preventDefault();
  const n=$('#fn').value.trim(),v=num($('#fv').value);let d=parseInt($('#fd').value,10);d=d>=1&&d<=31?d:0;
  if(!n||!(v>0)){toast('Informe nome e valor.','err');return}
  addFixed(n,v,d);e.target.reset();toast('Gasto fixo adicionado.');
});
$('#fi').addEventListener('submit',e=>{
  e.preventDefault();
  const n=$('#iN').value.trim(),a=num($('#iA').value),c=$('#iC').value.trim()?num($('#iC').value):a;
  if(!n||!(a>0)){toast('Informe o ativo e o valor investido.','err');return}
  const cv=c>=0?c:a;invest.push({id:uid(),name:n,kind:$('#iK').value,invested:a,current:cv,hist:{[PFX]:{ap:a,r:cv-a}}});
  persist();render();e.target.reset();toast('Investimento adicionado.');
});
$('#tx-form').addEventListener('submit',e=>{
  e.preventDefault();
  const type=document.querySelector('input[name="tx-type"]:checked').value,desc=$('#tx-desc').value.trim(),v=num($('#tx-amount').value);
  let date=$('#tx-date').value||iso(Y,M,T);if(date>iso(Y,M,T))date=iso(Y,M,T);
  if(!desc||!(v>0)){toast('Informe descrição e valor.','err');return}
  tx.push({id:uid(),type,amount:v,cat:$('#tx-category').value||categorize(desc,type),desc,date});
  persist();closeM('tx-modal');render();toast('Lançamento salvo.');
});
$('#aporte-form').addEventListener('submit',e=>{
  e.preventDefault();
  const x=invest.find(z=>z.id===$('#ap-inv').value),k=$('#ap-month').value||PFX,v=num($('#ap-amount').value);
  if(!x)return;
  if(k>PFX){toast('Escolha um mês até o mês atual.','err');return}
  if(!(v>0)){toast('Informe o valor do aporte.','err');return}
  const ex=entries(x).find(q=>q.k===k),h=x.hist[k],o={ap:(ex?ex.ap:0)+v};
  if(h&&h.r!=null)o.r=h.r;
  x.hist[k]=o;sync(x);persist();closeM('aporte-modal');render();toast(`Aporte de ${brl(v)} em ${x.name} (${mlabel(k)}).`);
});
$('#debt-form').addEventListener('submit',e=>{
  e.preventDefault();
  const name=$('#debt-name').value.trim();
  if(!name){toast('Informe a descrição da dívida.','err');return}
  let r=null;
  act('dívida '+name,()=>{r=makeDebt(Object.assign({name,creditor:$('#debt-creditor').value.trim(),neg:$('#debt-neg').checked},debtInputs()))});
  if(!r){undoStack.pop();toast('Informe parcelas e valor da parcela, ou o valor total.','err');return}
  closeM('debt-modal');toast('Dívida cadastrada. Saldo devedor: '+brl(r.c.rest));
});
$('#amortize-form').addEventListener('submit',e=>{
  e.preventDefault();
  const d=debts.find(x=>x.id===$('#amortize-debt-id').value),v=num($('#amortize-amount').value);
  if(!d||!(v>0)){toast('Informe o valor pago.','err');return}
  closeM('amortize-modal');payDebt(d,v,false);
});
$('#salary-form').addEventListener('submit',e=>{
  e.preventDefault();
  const amount=num($('#sal-amount').value),day=Math.min(31,Math.max(1,parseInt($('#sal-day').value,10)||30)),active=$('#sal-active').checked;
  if(!(amount>0)){toast('Informe o valor do salário líquido.','err');return}
  const old=salCfg();settings=settings.filter(s=>s.id!=='salary');
  settings.push({id:'salary',amount,day,active,from:old&&old.from?old.from:PFX});
  persist();closeM('salary-modal');render();toast(active?'Salário automático salvo.':'Salário automático desligado.');
});
$('#goal-form').addEventListener('submit',e=>{
  e.preventDefault();
  const title=$('#goal-title').value.trim(),target=num($('#goal-target').value),cur=$('#goal-current').value.trim()?num($('#goal-current').value):0;
  if(!title||!(target>0)){toast('Informe o nome e o valor da meta.','err');return}
  goals.push({id:uid(),title,target,current:Math.max(0,cur)});persist();closeM('goal-modal');render();toast('Meta criada.');
});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(tab==='investments')render()},200)});

/* ===== partida ===== */
renderCmenu();idle();
say('Oi! Toque num atalho (Gasto, Entrada, Pagar conta, Investimento, Dívida, Meta…) ou escreva como falaria. Posso lançar gastos, entradas, contas fixas e parceladas, aportes, pagamentos de dívidas e metas. Escreva “ajuda” para ver exemplos.','bot');
let st=null;try{st=localStorage.getItem('fin.min')}catch(e){}
if(st==='0')toggleChat(true);
$('#bM').value=selK;
themeIcon();switchTab('overview');

/* ===== cards recolhíveis ===== */
const CHEV='<svg class="chev w-4 h-4 text-slate-400 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
function initCollapsibles(){
  const st=lsGet('fin.collapsed',{});
  document.querySelectorAll('[data-collapsible]').forEach(card=>{
    const n=+card.dataset.chead||1;[...card.children].slice(0,n).forEach(c=>c.setAttribute('data-head',''));
    const h=card.querySelector('h2');if(!h)return;
    h.setAttribute('role','button');h.setAttribute('tabindex','0');h.classList.add('cursor-pointer','select-none','inline-flex','items-center','gap-1.5');
    h.insertAdjacentHTML('beforeend',CHEV);
    const c=!!st[card.dataset.collapsible];card.classList.toggle('collapsed',c);h.setAttribute('aria-expanded',String(!c));
  });
}
function toggleCard(h){
  const card=h.closest('[data-collapsible]');if(!card)return;
  const c=!card.classList.contains('collapsed');card.classList.toggle('collapsed',c);h.setAttribute('aria-expanded',String(!c));
  const st=lsGet('fin.collapsed',{});st[card.dataset.collapsible]=c;lsSet('fin.collapsed',st);
  if(!c)setTimeout(render,0);
}
document.addEventListener('click',e=>{const h=e.target.closest('[data-collapsible] h2');if(h)toggleCard(h)});
document.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const h=e.target.closest&&e.target.closest('[data-collapsible] h2');if(h){e.preventDefault();toggleCard(h)}});
initCollapsibles();
init();


/* ===== eventos declarados no HTML (sem atributos inline, por causa da CSP) ===== */
function callExpr(expr,el){
  const m=expr.match(/^(\w+)\((.*)\)$/);if(!m||typeof window[m[1]]!=='function')return;
  const args=m[2].trim()?m[2].split(',').map(x=>{x=x.trim();if(x==='this.value')return el.value;if(x==='true')return true;if(x==='false')return false;return x.replace(/^'|'$/g,'')}):[];
  window[m[1]](...args);
}
['click','change','input'].forEach(t=>document.addEventListener(t,e=>{const el=e.target.closest&&e.target.closest('[data-on'+t+']');if(el)callExpr(el.getAttribute('data-on'+t),el)}));
