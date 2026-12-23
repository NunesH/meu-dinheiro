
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
let tx=[],fixed=[],invest=[],debts=[],bills=[],goals=[],settings=[],quadro=[],ref=null,chain=Promise.resolve();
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
const BLOCKS=['tx','fixed','bills','invest','debts','goals','settings','quadro'];
const CFG=window.APP_CONFIG||{};
const CLOUD=!!(CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY&&window.supabase);
let lastData=(()=>{try{return localStorage.getItem('fin.lastData')}catch(e){return null}})(),lastCheck=null,rtChan=null,pollTimer=null,lastErr='',sb=null,revs={},saved={},dirty=new Set(),flushing=false,flushAgain=false,syncState='local',syncTimer=null;
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function snapshot(){return {tx:tx.slice(),fixed:fixed.slice(),invest:invest.slice(),debts:debts.slice(),bills:bills.slice(),goals:goals.slice(),settings:settings.slice(),quadro:quadro.slice()}}
const errTxt=e=>e&&typeof e==='object'?[e.code,e.message,e.details,e.hint].filter(Boolean).join(' | '):String(e);

/* ===== junção de alterações feitas em aparelhos diferentes (por item, comparando com a última versão sincronizada) ===== */
function merge3(base,mine,theirs){
  const key=x=>JSON.stringify(x),mp=a=>{const o=new Map();(a||[]).forEach(x=>x&&x.id!=null&&o.set(x.id,x));return o};
  const B=mp(base),M=mp(mine),T=mp(theirs),out=[],seen=new Set();
  (theirs||[]).forEach(t=>{
    if(!t||t.id==null){out.push(t);return}
    seen.add(t.id);const b=B.get(t.id),m=M.get(t.id);
    if(b===undefined){out.push(m!==undefined&&key(m)!==key(t)?m:t);return}      // item novo do outro aparelho
    if(m===undefined){if(key(t)!==key(b))out.push(t);return}                    // apaguei aqui: só vale se o outro não mexeu
    out.push(key(m)!==key(b)?m:t);                                              // mexi aqui: a minha vale; senão, a do servidor
  });
  (mine||[]).forEach(m=>{
    if(!m||m.id==null||seen.has(m.id))return;
    const b=B.get(m.id);
    if(b===undefined||key(m)!==key(b))out.push(m);                              // novo daqui, ou alterado aqui e apagado no outro
  });
  return out;
}
const baseOf=b=>{try{return JSON.parse(localStorage.getItem('fin.base.'+b)||saved[b]||'[]')}catch(e){return []}};
function setBase(b,str){saved[b]=str;try{localStorage.setItem('fin.base.'+b,str)}catch(e){}}
const fmtDT=iso=>{const d=new Date(iso);return isNaN(d)?'—':d.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(', ',' às ')};
function setLastData(iso){if(iso&&(!lastData||iso>lastData)){lastData=iso;try{localStorage.setItem('fin.lastData',iso)}catch(e){}}renderLastUpdate()}
function renderLastUpdate(){
  const a=lastData?'Dados atualizados em '+fmtDT(lastData):'Sem atualizações ainda';
  const b=CLOUD&&lastCheck?' · verificado às '+lastCheck.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'';
  document.querySelectorAll('.lu').forEach(e=>e.textContent=a+b);
}
function setSync(s){
  syncState=s;const el=document.getElementById('sync-state');if(!el)return;
  if(s==='err'&&lastErr)el.title=lastErr;const m={local:['Somente neste aparelho','bg-slate-500'],ok:['Sincronizado','bg-emerald-400'],busy:['Salvando…','bg-amber-400'],off:['Offline: salvo no aparelho','bg-amber-400'],err:['Erro ao sincronizar','bg-rose-500'],login:['Entre para sincronizar','bg-slate-500']}[s]||['',''];
  el.innerHTML=`<span class="inline-block w-2 h-2 rounded-full ${m[1]} mr-1.5 align-middle"></span>${m[0]}`;
  renderLastUpdate();
}
function persist(){
  const s=snapshot();let dirtyNow=false;
  for(const b of BLOCKS){
    lsSet('fin.'+b,s[b]);
    if(JSON.stringify(s[b])!==saved[b]){dirty.add(b);dirtyNow=true}
  }
  if(dirtyNow)setLastData(new Date().toISOString());
  lsSet('fin.dirty',[...dirty]);
  if(CLOUD&&sb)flush();
}
function load(d){
  tx=d.tx||[];fixed=d.fixed||[];invest=d.invest||[];debts=d.debts||[];bills=d.bills||[];goals=d.goals||[];settings=d.settings||[];quadro=d.quadro||[];
  debts.forEach(d=>{
    d.name=d.name||d.who||'Dívida';d.who=d.name;d.creditor=d.creditor||'';d.type=d.type||'Outros';
    d.rate=+d.rate||0;d.installments=+d.installments||0;d.instPaid=+d.instPaid||0;d.monthly=+d.monthly||0;
    if(d.dueDay==null)d.dueDay=d.due?+d.due.slice(8)||0:0;
  });
}
function readLocal(){const o={};BLOCKS.forEach(k=>o[k]=lsGet('fin.'+k,[]));return o}
async function pullRemote(){
  const {data,error}=await sb.from('ledger_blocks').select('name,data,rev,updated_at');
  if(error)throw error;
  const out={};let mx=null;(data||[]).forEach(r=>{out[r.name]=r;if(r.updated_at&&(!mx||r.updated_at>mx))mx=r.updated_at});
  lastCheck=new Date();
  if(mx){lastData=mx;try{localStorage.setItem('fin.lastData',mx)}catch(e){}}
  renderLastUpdate();return out;
}
async function pushBlock(b){
  const data=snapshot()[b],rev=revs[b]||0;
  let r;
  if(!rev)r=await sb.from('ledger_blocks').insert({name:b,data,rev:1}).select('rev');
  else r=await sb.from('ledger_blocks').update({data,rev:rev+1,updated_at:new Date().toISOString()}).eq('name',b).eq('rev',rev).select('rev');
  if(r.error){if(r.error.code==='23505')return 'conflict';throw r.error}
  if(!r.data||!r.data.length)return 'conflict';
  revs[b]=r.data[0].rev;setBase(b,JSON.stringify(data));dirty.delete(b);lastCheck=new Date();setLastData(new Date().toISOString());return 'ok';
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
        let res;
        try{res=await pushBlock(b)}catch(e){lastErr=errTxt(e);continue}
        if(res==='conflict'){
          // outro aparelho alterou o bloco: junta item por item (o que mudei aqui + o que mudou lá)
          const mine=snapshot()[b];
          lsSet('fin.conflict.'+b+'.'+Date.now(),mine);
          const rem=await pullRemote(),r=rem[b];
          if(r){
            const merged=merge3(baseOf(b),mine,r.data),cur=snapshot();cur[b]=merged;load(cur);
            revs[b]=r.rev;setBase(b,JSON.stringify(r.data));BLOCKS.forEach(x=>lsSet('fin.'+x,snapshot()[x]));
            dirty.add(b);flushAgain=true;render();
            toast('Outro aparelho também alterou "'+BNAME[b]+'". Juntei as alterações dos dois.','info');
          }else{revs[b]=0}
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
  const same=!dirty.size&&BLOCKS.every(b=>rem[b]?revs[b]===rem[b].rev:!revs[b]);
  if(same)return false;
  for(const b of BLOCKS){
    if(rem[b]){revs[b]=rem[b].rev;setBase(b,JSON.stringify(rem[b].data));next[b]=rem[b].data}
    else{revs[b]=0;next[b]=cur[b];if(cur[b].length){dirty.add(b)}if(!saved[b])setBase(b,'[]')}
  }
  load(next);lsSet('fin.rev',revs);BLOCKS.forEach(b=>lsSet('fin.'+b,snapshot()[b]));
  if(!quiet)render();
  return true;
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
  dirty=new Set(lsGet('fin.dirty',[]));revs=lsGet('fin.rev',{});BLOCKS.forEach(b=>{const v=localStorage.getItem('fin.base.'+b);if(v!=null)saved[b]=v});
  try{
    const rem=await pullRemote(),loc=readLocal();
    const next={};
    for(const b of BLOCKS){
      const r=rem[b];
      if(r&&dirty.has(b)&&revs[b]!==r.rev){ // editei offline e outro aparelho também mexeu: junto os dois
        lsSet('fin.conflict.'+b+'.'+Date.now(),loc[b]);
        next[b]=merge3(baseOf(b),loc[b],r.data);revs[b]=r.rev;setBase(b,JSON.stringify(r.data));
        toast('Alterações feitas offline e em outro aparelho foram juntadas em "'+BNAME[b]+'".','info');
      }else if(r&&!dirty.has(b)){dirty.delete(b);revs[b]=r.rev;setBase(b,JSON.stringify(r.data));next[b]=r.data}
      else if(r){revs[b]=r.rev;next[b]=loc[b]} // edição offline sobre a mesma versão: será enviada
      else{revs[b]=0;setBase(b,'[]');next[b]=loc[b];if(loc[b].length)dirty.add(b)}
    }
    load(next);BLOCKS.forEach(b=>lsSet('fin.'+b,snapshot()[b]));lsSet('fin.rev',revs);lsSet('fin.dirty',[...dirty]);
    render();await flush();if(!dirty.size)setSync('ok');
  }catch(e){lastErr=errTxt(e);setSync(navigator.onLine?'err':'off')}
  startup();
}
function startup(){salaryReady=true;startLive();const c1=applySalary(),c2=applyAuto();if(c1||c2)render();if(!popupDone){popupDone=true;if(alertItems().length)openDue()}}

/* ===== atualização ao vivo entre aparelhos ===== */
let liveT=null;
function liveRefresh(){clearTimeout(liveT);liveT=setTimeout(()=>{if(document.hidden||flushing||dirty.size)return;syncFromRemote().then(ch=>{setSync('ok');if(ch)toast('Dados atualizados por outro aparelho.','info')}).catch(()=>setSync(navigator.onLine?'err':'off'))},400)}
function startLive(){
  if(!CLOUD||!sb||pollTimer)return;
  try{rtChan=sb.channel('ledger-live').on('postgres_changes',{event:'*',schema:'public',table:'ledger_blocks'},liveRefresh).subscribe()}catch(e){}
  pollTimer=setInterval(()=>{if(!document.hidden&&!flushing&&!dirty.size)liveRefresh()},30000); // reserva caso o tempo real falhe
}
function stopLive(){clearInterval(pollTimer);pollTimer=null;try{if(rtChan)sb.removeChannel(rtChan)}catch(e){}rtChan=null}
function refreshIfIdle(){
  if(!CLOUD||!sb||document.hidden)return;
  if(dirty.size)return flush();
  syncFromRemote().then(ch=>{setSync('ok');if(ch)toast('Dados atualizados por outro aparelho.','info')}).catch(()=>setSync(navigator.onLine?'err':'off'));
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
  stopLive();BLOCKS.forEach(b=>{try{localStorage.removeItem('fin.'+b);localStorage.removeItem('fin.base.'+b)}catch(e){}});saved={};
  try{localStorage.removeItem('fin.dirty');localStorage.removeItem('fin.rev');localStorage.removeItem('fin.lastData')}catch(e){}lastData=null;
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
const BNAME={tx:'Lançamentos',fixed:'Gastos fixos',bills:'Contas avulsas e parcelas',invest:'Investimentos',debts:'Dívidas',goals:'Metas',settings:'Configurações (salário)',quadro:'Quadro'};
async function openBackup(){
  openM('backup-modal');renderPush();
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
function billsTotal(k){return billsFor(k).filter(i=>!i.legacy||isPaidK(i.src,k)).reduce((a,i)=>a+i.amount,0)}
function debtMonthly(){return debts.filter(d=>d.total-d.paid>0).reduce((a,d)=>a+Math.min(d.monthly||0,d.total-d.paid),0)}
function isPaidK(src,k){const id=src.paid&&src.paid[k];return !!id&&tx.some(t=>t.id===id)}
function payDate(k,day){
  if(k===PFX||k===addM(PFX,-1))return iso(Y,M,T);
  return k+'-'+String(Math.min(day||1,dimOf(k))).padStart(2,'0');
}
function fillInvSelects(){
  ['bInv','fInv'].forEach(id=>{
    const s=document.getElementById(id);if(!s)return;
    const v=s.value;s.classList.toggle('hidden',!invest.length);
    s.innerHTML='<option value="">Sem vínculo com investimento</option>'+invest.map(x=>`<option value="${esc(x.id)}">Quando pago, soma como aporte em ${esc(x.name)}</option>`).join('');
    s.value=invest.some(x=>x.id===v)?v:'';
  });
}
function togglePaid(it,k){
  const s=it.src;s.paid=s.paid||{};
  const inv=s.inv&&invest.find(q=>q.id===s.inv);
  if(isPaidK(s,k)){
    tx=tx.filter(t=>t.id!==s.paid[k]);delete s.paid[k];
    if(inv)addAporte(inv,k,-it.amount);
    toast('Pagamento desmarcado: '+it.name+(inv?' (aporte desfeito em '+inv.name+')':''),'info')}
  else{
    const t={id:uid(),type:'out',amount:it.amount,cat:it.cat,desc:it.name,date:payDate(k,it.day)};tx.push(t);s.paid[k]=t.id;
    if(inv)addAporte(inv,k,it.amount);
    toast('Pago: '+it.name+' ('+brl(it.amount)+')'+(inv?'. Aporte registrado em '+inv.name:''))}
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
function addFixed(name,amount,day,inv){
  const f={id:uid(),name,amount,day:day||0,cat:categorize(name,'out'),from:PFX};if(inv)f.inv=inv;fixed.push(f);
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
function addAporte(x,k,v){const ex=entries(x).find(q=>q.k===k),h=x.hist[k],o={ap:Math.max(0,(ex?ex.ap:0)+v)};if(h&&h.r!=null)o.r=h.r;x.hist[k]=o;sync(x)}
function addBills(name,v,k,day,n){for(let i=0;i<n;i++)bills.push({id:uid(),name:n>1?`${name} (${i+1}/${n})`:name,amount:v,month:addM(k,i),day,cat:categorize(name,'out'),paid:{}})}
function calcDebt(o){
  let total=o.total||0,n=o.n||0,parcela=o.parcela||0;const pn=Math.min(o.paidN||0,n);
  if(n>0){
    if(!(parcela>0)&&total>0)parcela=Math.round(total/n*100)/100;
    if(parcela>0)total=Math.round(parcela*n*100)/100;
  }
  let paid=n>0&&parcela>0?Math.round(parcela*pn*100)/100:0;
  if(o.paidAmt>0)paid=Math.min(Math.round(o.paidAmt*100)/100,total);
  return {total,n,paidN:pn,parcela,paid,rest:Math.max(0,Math.round((total-paid)*100)/100)};
}
function makeDebt(o){
  const c=calcDebt(o);if(!(c.total>0))return null;
  const d={id:uid(),name:o.name,who:o.name,creditor:o.creditor||'',type:o.neg?'Serasa':'Terceiros',rate:0,dueDay:0,total:c.total,paid:c.paid,installments:c.n,instPaid:c.paidN,monthly:c.parcela,negativada:!!o.neg};
  if(o.end)d.endMonth=o.end;
  debts.push(d);return {d,c};
}
function newInvestObj(name,kind,a){return {id:uid(),name,kind,invested:a,current:a,hist:{[PFX]:{ap:a}}}}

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
    case 'aporte':return invest.slice(0,6).map(x=>F('aporte __ '+x.name)).concat([S('Novo investimento','novo investimento')]);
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
    {key:'a',ask:()=>'Quanto você já tem investido nele (R$)?',parse:money,skip:()=>!!pre.a}
  ],done:d=>{
    const name=pre.name||d.name,kind=pre.kind||d.kind,a=pre.a||d.a;
    if(kind==='Consórcio')return say('Para consórcio, use o formulário “Novo investimento” na aba Investimentos: ele pede carta, parcelas e valores.','bot');
    act('investimento '+name,()=>invest.push(newInvestObj(name,kind,a)));
    ok(`Investimento cadastrado: ${name} (${kind}), ${brl(a)} aplicados. O rendimento é calculado sozinho.`);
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
  say('Posso lançar quase tudo por aqui:\n• Gasto: “gastei 45 no mercado”\n• Entrada: “recebi 3000 de salário”\n• Conta fixa: “fixo 1500 aluguel dia 5”\n• Parcelada: “parcelado 1200 celular em 6x” ou “parcelado 6x de 200 celular”\n• Pagar conta: “paguei a luz”\n• Aporte: “aporte 500 tesouro”\n• Novo investimento: “novo investimento CDB 1000”\n• Dívida: “pagar parcela carro”, “amortizar 300 carro”, “nova dívida”\n• Meta: “guardar 200 na meta viagem”, “nova meta viagem 5000”\n• Consultas: “resumo”, “contas a pagar”, “meus investimentos”, “minhas dívidas”, “minhas metas”\n• “desfazer” desfaz a última ação.','bot');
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
      if(curV&&!invV){say(`O valor atual de ${x.name} agora é calculado sozinho, pelos aportes e pela taxa de mercado do tipo. Para registrar dinheiro novo, escreva “aporte 500 ${x.name}”.`,'bot');return}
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
const TITLES={overview:'Visão Geral',metrics:'Métricas',quadro:'Quadro',payments:'Pagamentos',investments:'Investimentos',debts:'Dívidas',goals:'Metas',sim:'Simulador'};
function switchTab(t){
  tab=t;
  Object.keys(TITLES).forEach(k=>{
    $('#tab-'+k).classList.toggle('hidden',k!==t);
    $('#nav-'+k).className='nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all '+(k===t?'bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20':'text-slate-400 hover:text-white hover:bg-slate-800/60');
  });
  $('#page-title').textContent=TITLES[t];
  $('#period-wrap').classList.toggle('md:block',t==='overview'||t==='metrics'||t==='quadro');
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

/* ===== aporte automático (previdência) ===== */
function applyAuto(){
  let ch=false;const lim=addM(PFX,-36);
  invest.forEach(x=>{
    if(x.kind==='Previdência privada'&&x.auto===undefined){x.auto=1017;x.autoLast=PFX;ch=true}
    if(!(x.auto>0))return;
    let k=addM(x.autoLast||PFX,1);if(k<lim)k=lim;
    for(;k<=PFX;k=addM(k,1)){addAporte(x,k,x.auto);x.autoLast=k;ch=true}
  });
  if(ch)persist();
  return ch;
}
/* ===== notificações push ===== */
const VAPID_PUBLIC='BNU1iYv9K6dkrIsyq7RCz6XlpBtx2H2jdGEh-6h7YoDnyxfrNYHx-cLw9kfvIJHZtrXPuwPbRWEKZAQXiRZheDY';
const b64u=s=>{const p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0))};
const pushOK=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const standalone=()=>navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);
async function pushSub(){try{const reg=await navigator.serviceWorker.ready;return await reg.pushManager.getSubscription()}catch(e){return null}}
async function renderPush(){
  const st=$('#push-status'),on=$('#push-on'),te=$('#push-test'),off=$('#push-off');if(!st)return;
  [on,te,off].forEach(b=>b.classList.add('hidden'));
  if(!CLOUD){st.textContent='Disponível quando o app está conectado à nuvem (Supabase).';return}
  if(!pushOK()){st.textContent=standalone()?'Este navegador não oferece notificações.':'No iPhone, salve o portal na tela inicial (Compartilhar > Adicionar à Tela de Início) e abra por lá para ativar.';return}
  if(Notification.permission==='denied'){st.textContent='As notificações estão bloqueadas. Libere em Ajustes do iPhone > Notificações > Meu dinheiro.';return}
  const sub=await pushSub();
  if(sub&&Notification.permission==='granted'){st.textContent='Ativadas neste aparelho.';te.classList.remove('hidden');off.classList.remove('hidden')}
  else{st.textContent='Desativadas neste aparelho.';on.classList.remove('hidden')}
}
async function enablePush(){
  const st=$('#push-status');
  try{
    const perm=await Notification.requestPermission();
    if(perm!=='granted'){st.textContent='Permissão negada. Libere em Ajustes do iPhone > Notificações.';return}
    const reg=await navigator.serviceWorker.ready;
    const sub=(await reg.pushManager.getSubscription())||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(VAPID_PUBLIC)});
    const j=sub.toJSON();
    const {error}=await sb.from('push_subs').upsert({endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth},{onConflict:'endpoint'});
    if(error)throw new Error(error.message);
    toast('Notificações ativadas.');
  }catch(e){st.textContent='Não consegui ativar: '+(e&&e.message||e)}
  renderPush();
}
async function testPush(){
  const st=$('#push-status');st.textContent='Enviando teste…';
  try{
    const {data,error}=await sb.functions.invoke('notify',{body:{test:true}});
    if(error)throw new Error(error.message||'falha ao chamar a função');
    st.textContent=data&&data.ok?'Teste enviado. Deve chegar em instantes.':'A função respondeu, mas nenhum envio foi concluído: '+JSON.stringify(data);
  }catch(e){st.textContent='Falha no teste: '+(e&&e.message||e)+'. Confira se a função "notify" foi criada no Supabase.'}
}
async function disablePush(){
  try{
    const sub=await pushSub();
    if(sub){await sb.from('push_subs').delete().eq('endpoint',sub.endpoint);await sub.unsubscribe()}
    toast('Notificações desativadas neste aparelho.','info');
  }catch(e){$('#push-status').textContent='Erro: '+(e&&e.message||e)}
  renderPush();
}
/* ===== simulador de compra ===== */
function simBase(){
  const c=salCfg();let renda;
  if(c&&c.active&&c.amount>0)renda=c.amount;
  else{const v=[1,2,3].map(i=>stats(addM(PFX,-i)).inc).filter(x=>x>0);if(stats(PFX).inc>0)v.push(stats(PFX).inc);renda=v.length?v.reduce((a,b)=>a+b,0)/v.length:0}
  const linked=new Set();
  [...fixed,...bills].forEach(s=>Object.values(s.paid||{}).forEach(id=>linked.add(id)));
  const vm=[1,2,3].map(i=>tx.filter(t=>t.type==='out'&&t.date.startsWith(addM(PFX,-i))&&!linked.has(t.id)&&!t.debt));
  const withData=vm.filter(a=>a.length);
  let vari=withData.length?withData.reduce((a,m)=>a+m.reduce((s,t)=>s+t.amount,0),0)/withData.length:0;
  if(!withData.length)vari=tx.filter(t=>t.type==='out'&&t.date.startsWith(PFX)&&!linked.has(t.id)&&!t.debt).reduce((a,t)=>a+t.amount,0);
  return {renda,vari};
}
function simSpend(k,b){
  let g=billsFor(k).filter(i=>!i.legacy).reduce((a,i)=>a+i.amount,0);
  const off=Math.max(0,(+k.slice(0,4)-+PFX.slice(0,4))*12+(+k.slice(5,7)-+PFX.slice(5,7)));
  debts.forEach(d=>{const r=d.total-d.paid,left=d.installments>0?Math.max(0,d.installments-d.instPaid):0;if(r>0&&d.monthly>0&&off<left)g+=Math.min(d.monthly,r)});
  return g+b.vari;
}
function renderSim(){
  const st=$('#sim-start');if(!st.value)st.value=PFX;
  const parc=$('#sim-type').value==='parc';
  $('#sim-n-wrap').classList.toggle('hidden',!parc);
  const val=num($('#sim-val').value||'0')||0,n=parc?Math.max(1,Math.min(120,parseInt($('#sim-n').value,10)||0)):1;
  const name=$('#sim-name').value.trim()||'essa compra',k0=st.value<PFX?PFX:st.value;
  const b=simBase(),box=$('#sim-verdict'),tb=$('#sim-tbody');
  $('#sim-base').innerHTML=`Base do cálculo: renda de ${$m(b.renda)} por mês${salCfg()&&salCfg().active?' (salário automático)':' (média dos últimos meses)'}, gastos fixos, contas e parcelas já lançadas, parcelas de dívidas e ${$m(b.vari)} de gastos variáveis por mês (média dos últimos 3 meses).`;
  if(!(val>0)||(parc&&!(parseInt($('#sim-n').value,10)>0))){
    box.className='rounded-xl p-4 text-sm font-medium bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300';
    box.textContent=parc&&val>0?'Informe o número de parcelas.':'Informe o valor da compra para ver a simulação.';
    $('#sim-kpis').innerHTML='';tb.innerHTML='';return;
  }
  const p=Math.round(val/n*100)/100,H=Math.min(24,Math.max(6,n)),rows=[];
  let worst=null;
  for(let i=0;i<H;i++){
    const k=addM(k0,i),g=simSpend(k,b),before=b.renda-g,buy=i<n?p:0,after=before-buy;
    rows.push({k,before,buy,after});
    if(!worst||after<worst.after)worst=rows[rows.length-1];
  }
  const g0=simSpend(k0,b),pctR=b.renda>0?p/b.renda*100:0,pctG=g0>0?p/g0*100:0,red=rows.filter(r=>r.after<0),was=rows.filter(r=>r.before<0);
  const worse=red.length>was.length;
  box.className='rounded-xl p-4 text-sm font-medium '+(red.length?'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300':'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300');
  box.textContent=red.length?`Atenção: com ${name}, ${red.length===1?'o mês de '+mfull(red[0].k)+' fica':''+red.length+' meses ficam'} no vermelho${red.length>1?` (de ${mlabel(red[0].k)} a ${mlabel(red[red.length-1].k)})`:''}. O pior é ${mfull(worst.k)}, faltando ${brl(-worst.after)}.`:`Dá para fazer ${name}: todos os meses seguem positivos. O mês mais apertado é ${mfull(worst.k)}, sobrando ${brl(worst.after)}.`;
  const kp=(l,v,s)=>`<div class="rounded-xl border border-slate-200/70 dark:border-slate-700 p-3.5"><span class="block text-xs text-slate-500 dark:text-slate-400">${l}</span><strong class="text-lg sensitive-value">${v}</strong>${s?`<span class="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">${s}</span>`:''}</div>`;
  $('#sim-kpis').innerHTML=kp(parc?`Parcela (${n}x)`:'Valor à vista',$m(p),parc?'total '+$m(val):'em '+mlabel(k0))
    +kp('% da sua renda',pct(pctR),b.renda>0?'por mês':'sem renda para comparar')
    +kp('Aumento nos gastos','+'+pct(pctG),'sobre '+$m(g0)+' de gastos do mês')
    +kp('Sobra no mês mais apertado',$m(worst.after),mfull(worst.k));
  tb.innerHTML=rows.map(r=>`<tr><td class="td whitespace-nowrap">${mlabel(r.k)}</td><td class="td text-right whitespace-nowrap ${r.before<0?'text-rose-600 dark:text-rose-400':''}">${$m(r.before)}</td><td class="td text-right whitespace-nowrap">${r.buy?'−'+$m(r.buy):'—'}</td><td class="td text-right font-semibold whitespace-nowrap ${r.after<0?'text-rose-600 dark:text-rose-400':'text-emerald-600 dark:text-emerald-400'}">${$m(r.after)}</td></tr>`).join('');
}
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
  if(salaryReady){applySalary();applyAuto()}
  renderSide();renderAlerts();
  if(tab==='overview')renderOverview();
  if(tab==='metrics')renderMetrics();
  if(tab==='quadro')renderQuadro();
  if(tab==='payments'){renderPayments();renderMen();renderFixed();renderHistory()}
  if(tab==='investments')renderInv();
  if(tab==='debts')renderDebts();
  if(tab==='goals')renderGoals();
  if(tab==='sim')renderSim();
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

function fillPeriod(){
  // seletor de período
  let first=PFX;tx.forEach(t=>{const k=t.date.slice(0,7);if(k<first)first=k});
  const lim=addM(PFX,-24);if(first<lim)first=lim;
  const ops=[];for(let k=PFX;k>=first||ops.length<12;k=addM(k,-1))ops.push(k);
  if(!ops.includes(ovK))ops.push(ovK);
  const sel=$('#period-selector');sel.innerHTML=ops.map(k=>`<option value="${k}">${mfull(k)}</option>`).join('');sel.value=ovK;
}
/* ===== Quadro ===== */
let qT=null;
function qState(){
  let o=quadro.find(x=>x.id===ovK);
  if(!o){
    const old=lsGet('fin.quadro.'+ovK,null);
    o=old&&Array.isArray(old.steps)?{id:ovK,start:old.start==null?null:old.start,steps:old.steps}:{id:ovK,start:null,steps:[]};
    if(old){quadro.push(o);try{localStorage.removeItem('fin.quadro.'+ovK)}catch(e){}persist()}
  }
  return o;
}
function qSave(q,soft){
  if(!quadro.includes(q)){if(!q.steps.length&&q.start==null)return;quadro.push(q)}
  if(soft){clearTimeout(qT);qT=setTimeout(persist,500)}else persist();
}
function qItems(){
  const k=ovK,r=[];
  billsFor(k).filter(i=>!i.legacy||isPaidK(i.src,k)).forEach(i=>r.push({key:i.kind+':'+i.src.id,n:i.name,v:i.amount,t:i.kind==='fixo'?'Conta fixa':'Conta avulsa'}));
  debts.filter(d=>d.total-d.paid>0).forEach(d=>{const v=Math.min(d.monthly||0,d.total-d.paid);if(v>0)r.push({key:'div:'+d.id,n:d.name,v,t:'Dívida'})});
  invest.filter(x=>x.auto>0).forEach(x=>r.push({key:'apo:'+x.id,n:'Aporte '+x.name,v:x.auto,t:'Aporte'}));
  return r;
}
function qStart(){
  const q=qState(),inc=stats(ovK).inc,sal=salCfg();
  if(q.start!=null)return {v:q.start,l:'Valor inicial (editado)'};
  if(inc>0)return {v:inc,l:'Entradas do mês'};
  return {v:sal&&sal.amount>0?sal.amount:0,l:sal&&sal.amount>0?'Salário configurado':'Valor inicial'};
}
function qCalc(){
  const q=qState(),items=qItems(),st=qStart(),rows=[];let run=st.v;
  q.steps.forEach(s=>{
    let r;
    if(s.free)r={id:s.id,free:true,n:s.n||'',v:Math.abs(s.v||0),sign:s.sign>0?1:-1,t:'Avulso'};
    else{const it=items.find(x=>x.key===s.key);if(!it)return;r={id:s.id,free:false,n:it.n,v:it.v,sign:-1,t:it.t}}
    run=Math.round((run+r.sign*r.v)*100)/100;r.run=run;rows.push(r);
  });
  return {st,rows,run,items};
}
const Q_TAG={'Dívida':'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300','Aporte':'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300','Avulso':'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-200'};
const qTag=t=>`<span class="inline-block mt-1 text-[11px] px-1.5 py-0.5 rounded-md ${Q_TAG[t]||'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300'}">${esc(t)}</span>`;
const qConn='<div class="self-center flex flex-col items-center h-5 text-slate-400"><span class="flex-1 w-px bg-slate-300 dark:bg-slate-600"></span><span class="text-[10px] leading-none" aria-hidden="true">▼</span></div>';
const qNode='rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2';
function renderQuadro(){
  fillPeriod();
  const c=qCalc(),st=c.st;
  let h=`<div class="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-2"><span>Folha de ${esc(mfull(ovK))}</span></div>`;
  h+=`<div class="${qNode}"><div class="flex items-center justify-between gap-2"><span class="text-xs text-slate-500 dark:text-slate-400">${esc(st.l)}</span><button type="button" data-act="q-start" class="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">editar</button></div><div class="text-lg font-bold text-slate-900 dark:text-white sensitive-value">${brl(st.v)}</div></div>`;
  c.rows.forEach(r=>{
    h+=qConn;
    if(r.free){
      h+=`<div class="${qNode}"><div class="flex items-center gap-1.5"><input class="inp !py-1 !text-xs min-w-0 flex-1" placeholder="Valor avulso" value="${esc(r.n)}" data-oninput="qFree('${r.id}','n',this.value)" aria-label="Nome do valor avulso"><button type="button" data-act="q-del" data-id="${r.id}" class="text-slate-400 hover:text-rose-500 px-1 text-base leading-none" aria-label="Remover valor avulso">×</button></div><div class="flex items-center gap-1.5 mt-1.5"><button type="button" data-act="q-sign" data-id="${r.id}" class="btn2 !py-1 !px-2.5 !text-sm shrink-0" aria-label="Alternar entre somar e subtrair">${r.sign>0?'+':'−'}</button><input class="inp !py-1 !text-xs min-w-0 flex-1" inputmode="decimal" placeholder="0,00" value="${r.v?String(r.v).replace('.',','):''}" data-oninput="qFree('${r.id}','v',this.value)" aria-label="Valor avulso"></div><p class="text-xs text-slate-500 dark:text-slate-400 mt-1 text-right sensitive-value" data-qres="${r.id}">= ${brl(r.run)}</p></div>`;
    }else{
      h+=`<div class="${qNode}"><div class="flex items-start justify-between gap-2 text-sm"><span class="min-w-0 break-words text-slate-900 dark:text-white">${esc(r.n)}</span><button type="button" data-act="q-del" data-id="${r.id}" class="text-slate-400 hover:text-rose-500 px-1 text-base leading-none shrink-0" aria-label="Remover ${esc(r.n)}">×</button></div><div class="flex flex-wrap items-center justify-between gap-x-2 mt-0.5 text-xs"><span class="font-semibold whitespace-nowrap text-slate-900 dark:text-white sensitive-value">− ${brl(r.v)}</span><span class="whitespace-nowrap text-slate-500 dark:text-slate-400 sensitive-value" data-qres="${r.id}">= ${brl(r.run)}</span></div></div>`;
    }
  });
  h+=qConn+`<div class="rounded-lg border border-dashed border-slate-400 dark:border-slate-500 bg-white dark:bg-slate-900 px-3 py-2.5 text-center text-xs text-slate-500 dark:text-slate-400">${c.rows.length?'Solte o próximo item aqui':'Solte um item aqui'}</div>`;
  h+=qConn+`<div class="rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2.5"><div class="text-xs text-slate-500 dark:text-slate-400">Sobra do mês</div><div id="q-final" class="text-xl font-bold sensitive-value ${c.run<0?'text-rose-600 dark:text-rose-400':'text-emerald-600 dark:text-emerald-400'}">${brl(c.run)}</div></div>`;
  $('#q-sheet').innerHTML=h;
  const used=new Set(qState().steps.filter(s=>!s.free).map(s=>s.key)),left=c.items.filter(i=>!used.has(i.key));
  const card='q-mc touch-none cursor-grab select-none rounded-lg border px-2.5 py-2';
  $('#q-tray').innerHTML=`<p class="text-xs text-slate-500 dark:text-slate-400 mb-1">Contas e dívidas do mês</p>`
    +`<div class="${card} border-dashed border-slate-400 dark:border-slate-500 bg-white dark:bg-slate-800" role="button" tabindex="0" data-key="free"><b class="block text-sm font-medium text-slate-900 dark:text-white">Valor avulso</b><small class="text-xs text-slate-500 dark:text-slate-400">Somar ou subtrair</small><br>${qTag('Avulso')}</div>`
    +left.map(i=>`<div class="${card} border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60" role="button" tabindex="0" data-key="${esc(i.key)}"><b class="block text-sm font-medium text-slate-900 dark:text-white truncate">${esc(i.n)}</b><small class="text-xs text-slate-500 dark:text-slate-400 sensitive-value">${brl(i.v)}</small><br>${qTag(i.t)}</div>`).join('')
    +(left.length?'':'<p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Todos os itens estão na folha.</p>');
  icons();
}
function qTotals(){
  const c=qCalc();
  c.rows.forEach(r=>{const e=document.querySelector('[data-qres="'+r.id+'"]');if(e)e.textContent='= '+brl(r.run)});
  const f=$('#q-final');if(f){f.textContent=brl(c.run);f.classList.toggle('text-rose-600',c.run<0);f.classList.toggle('dark:text-rose-400',c.run<0);f.classList.toggle('text-emerald-600',c.run>=0);f.classList.toggle('dark:text-emerald-400',c.run>=0)}
}
function qFree(id,f,v){
  const s=qState().steps.find(x=>x.id===id);if(!s)return;
  if(f==='n')s.n=v;else s.v=Math.abs(num(v||'0')||0);
  qSave(qState(),true);qTotals();
}
function qAdd(key){
  const q=qState(),s=key==='free'?{id:uid(),free:true,n:'',v:0,sign:-1}:{id:uid(),key};
  if(key!=='free'&&q.steps.some(x=>x.key===key))return;
  q.steps.push(s);qSave(q);renderQuadro();
  if(key==='free'){const i=document.querySelector('#q-sheet [data-oninput*="\''+s.id+'\',\'n\'"]');if(i)try{i.focus()}catch(e){}}
}
function qAct(a,b){
  const q=qState(),id=b.dataset.id;
  if(a==='q-del'){q.steps=q.steps.filter(s=>s.id!==id);qSave(q);renderQuadro()}
  else if(a==='q-sign'){const s=q.steps.find(x=>x.id===id);if(s){s.sign=s.sign>0?-1:1;qSave(q);renderQuadro()}}
  else if(a==='q-clear'){q.steps=[];q.start=null;qSave(q);renderQuadro()}
  else if(a==='q-start'){
    const v=prompt('Valor inicial da folha, em R$. Deixe vazio para voltar ao automático.',q.start!=null?String(q.start).replace('.',','):'');
    if(v===null)return;
    q.start=v.trim()?Math.max(0,num(v)||0):null;qSave(q);renderQuadro();
  }
}
(function(){
  const tray=document.getElementById('q-tray'),wrap=document.getElementById('q-wrap'),sheet=document.getElementById('q-sheet');
  if(!tray)return;
  let drag=null;
  const inside=(e,r)=>e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom;
  tray.addEventListener('pointerdown',e=>{
    const c=e.target.closest('.q-mc');if(!c)return;
    drag={key:c.dataset.key,x:e.clientX,y:e.clientY,g:null,el:c};
    try{c.setPointerCapture(e.pointerId)}catch(x){}
  });
  tray.addEventListener('keydown',e=>{const c=e.target.closest('.q-mc');if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();qAdd(c.dataset.key)}});
  tray.addEventListener('pointermove',e=>{
    if(!drag)return;
    if(!drag.g&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){
      const g=drag.el.cloneNode(true);g.removeAttribute('role');g.removeAttribute('tabindex');
      g.classList.add('absolute','z-20','pointer-events-none','opacity-90','shadow-lg','!bg-white','dark:!bg-slate-800');g.style.width='9.5rem';
      wrap.appendChild(g);drag.g=g;
    }
    if(drag.g){
      const r=wrap.getBoundingClientRect();
      drag.g.style.left=(e.clientX-r.left-70)+'px';drag.g.style.top=(e.clientY-r.top-24)+'px';
      sheet.classList.toggle('ring-2',inside(e,sheet.getBoundingClientRect()));sheet.classList.toggle('ring-emerald-500',inside(e,sheet.getBoundingClientRect()));
    }
  });
  const stop=()=>{if(drag&&drag.g)drag.g.remove();sheet.classList.remove('ring-2','ring-emerald-500');drag=null};
  tray.addEventListener('pointerup',e=>{
    if(!drag)return;
    const key=drag.key,moved=!!drag.g,ok=inside(e,sheet.getBoundingClientRect());
    stop();
    if(!moved||ok)qAdd(key);
  });
  tray.addEventListener('pointercancel',stop);
})();

/* ===== Métricas ===== */
function renderMetrics(){
  fillPeriod();
  const s=stats(ovK),C=tc();
  // categorias
  const by={};s.m.filter(t=>t.type==='out').forEach(t=>by[t.cat]=(by[t.cat]||0)+t.amount);
  doughnut('categoryChart','#category-legend',Object.entries(by).sort((a,b)=>b[1]-a[1]),s.out);

  // fluxo 6 meses
  const ms=[];for(let i=5;i>=0;i--)ms.push(addM(ovK,-i));
  const st6=ms.map(k=>stats(k));
  mk('cashflowChart',{type:'bar',data:{labels:ms.map(mlabel),datasets:[{label:'Entradas',data:st6.map(x=>x.inc),backgroundColor:'#10b981',borderRadius:6,maxBarThickness:28},{label:'Saídas',data:st6.map(x=>x.out),backgroundColor:'#f43f5e',borderRadius:6,maxBarThickness:28}]},
    options:{plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>' '+c.dataset.label+': '+brl(c.parsed.y)}}},scales:{x:{grid:{display:false},ticks:{color:C.tick}},y:{grid:{color:C.grid},ticks:{color:C.tick,callback:v=>'R$ '+v.toLocaleString('pt-BR')}}}}});

  // acumulado por tipo
  invest.forEach(fixInv);
  const byK={};invest.forEach(x=>byK[x.kind]=(byK[x.kind]||0)+x.current);
  const curT=invest.reduce((a,x)=>a+x.current,0);
  doughnut('investChart','#invest-legend',Object.entries(byK).filter(a=>a[1]>0).sort((a,b)=>b[1]-a[1]),curT);
  // lançamentos recentes
  const rec=tx.slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:a.id<b.id?1:-1).slice(0,6);
  $('#recent-tbody').innerHTML=rec.length?rec.map(t=>txRow(t,false)).join(''):`<tr><td class="td">${empty('Nenhum lançamento ainda.')}</td></tr>`;
}

/* ===== Visão geral ===== */
function renderOverview(){
  fillPeriod();

  const s=stats(ovK),p=stats(addM(ovK,-1));
  const delta=(a,b,good)=>{
    if(!b)return `<span class="text-slate-400">Sem base no mês anterior</span>`;
    const d=(a-b)/b*100,up=d>=0,ok=good?up:!up;
    return `<span class="inline-flex font-semibold px-2 py-0.5 rounded-md mr-1 ${ok?'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400':'text-rose-600 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-400'}">${up?'▲':'▼'} ${Math.abs(d).toFixed(0)}%</span><span class="text-slate-500 dark:text-slate-400">vs mês anterior</span>`;
  };
  renderSalaryNote();
  $('#kpi-income').textContent=brl(s.inc);$('#kpi-income-delta').innerHTML=delta(s.inc,p.inc,true);
  const bt=billsTotal(ovK),dm=debtMonthly(),eo=bt+dm,ep=billsTotal(addM(ovK,-1))+dm;
  $('#kpi-expense').textContent=brl(eo);$('#kpi-expense-delta').innerHTML=delta(eo,ep,false);
  $('#kpi-expense-sub').textContent=`Contas a pagar ${brl(bt)} + dívidas ${brl(dm)}`;
  const C=tc();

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
}

/* ===== Pagamentos ===== */
function setSel(k){selK=k;selY=+k.slice(0,4);$('#bM').value=k;render()}
function renderPayments(){
  $('#pkt').textContent=mfull(selK);
  const all=billsFor(selK),bl=all.filter(i=>!i.legacy||isPaidK(i.src,selK)),paid=bl.filter(i=>isPaidK(i.src,selK));
  const tot=bl.reduce((a,i)=>a+i.amount,0),pd=paid.reduce((a,i)=>a+i.amount,0);
  $('#pagsum').textContent=all.length?`${paid.length} de ${bl.length} contas pagas · pago ${brl(pd)} · falta ${brl(tot-pd)}`:'Nenhuma conta neste mês. Cadastre gastos fixos ou uma conta avulsa abaixo.';
  const pendNow=bl.filter(i=>!isPaidK(i.src,selK)),late0=selK===PFX?overdueItems().filter(x=>x.k<PFX):[];
  const totNow=pendNow.reduce((a,i)=>a+i.amount,0)+late0.reduce((a,x)=>a+x.it.amount,0);
  $('#pay-total').innerHTML=$m(totNow);
  $('#pay-total-sub').textContent=(pendNow.length?`${pendNow.length} conta${pendNow.length>1?'s':''} a pagar em ${mfull(selK)}`:`Nada pendente em ${mfull(selK)}`)+(late0.length?` + ${late0.length} em atraso de meses anteriores (${brl(late0.reduce((a,x)=>a+x.it.amount,0))})`:'');
  fillInvSelects();
  $('#pagbar').style.width=(tot?pd/tot*100:0)+'%';
  $('#pay-tbody').innerHTML=all.length?all.map(it=>{
    const [st,c]=statusOf(it,selK),p=isPaidK(it.src,selK);
    return `<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"><td class="td"><input type="checkbox" class="ck" data-pay="${it.kind}|${esc(it.src.id)}|${selK}" ${p?'checked':''} aria-label="${p?'Desmarcar':'Confirmar'} pagamento de ${esc(it.name)}"></td><td class="td"><div class="font-medium text-slate-900 dark:text-white ${p?'line-through opacity-70':''}">${esc(it.name)}</div><div class="text-xs text-slate-500 dark:text-slate-400">${esc(it.cat)} · ${it.kind}${st==='Atrasado'?' · <span class="font-semibold text-rose-600 dark:text-rose-400">atrasada</span>':''}${it.src.inv&&invest.some(q=>q.id===it.src.inv)?' · aporte em '+esc(invest.find(q=>q.id===it.src.inv).name):''}</div></td><td class="td hide-sm text-slate-500 dark:text-slate-400">${it.day?'dia '+it.day:'—'}</td><td class="td text-right font-semibold whitespace-nowrap">${$m(it.amount)}</td><td class="td">${it.kind==='avulso'?delBtn('bill-del',it.src.id):delBtn('fixed-del',it.src.id)}</td></tr>`;
  }).join(''):`<tr><td colspan="5" class="td">${empty('Nada a pagar neste mês.')}</td></tr>`;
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
  $('#fb').innerHTML=fixed.length?fixed.slice().sort((a,b)=>(a.day||99)-(b.day||99)).map(f=>`<tr><td class="py-2.5 font-medium text-slate-900 dark:text-white">${esc(f.name)}${invest.length?`<select data-linkfix="${esc(f.id)}" aria-label="Vincular ${esc(f.name)} a um investimento" class="block mt-1 max-w-[11rem] text-xs font-normal rounded-md border border-slate-200 dark:border-slate-700 bg-transparent py-0.5 px-1 text-slate-500 dark:text-slate-400"><option value="">Sem aporte vinculado</option>${invest.map(x=>`<option value="${esc(x.id)}" ${f.inv===x.id?'selected':''}>Aporte em ${esc(x.name)}</option>`).join('')}</select>`:''}</td><td class="py-2.5 hide-sm">${badge(f.cat,'slate')}</td><td class="py-2.5 text-slate-500">${f.day?'dia '+f.day:'—'}</td><td class="py-2.5 text-right font-semibold">${$m(f.amount)}</td><td class="py-2.5 text-right">${delBtn('fixed-del',f.id)}</td></tr>`).join(''):`<tr><td colspan="5">${empty('Nenhum gasto fixo cadastrado. Ex.: Aluguel, internet, plano de saúde.')}</td></tr>`;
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
  if(!x.hist||!Object.keys(x.hist).length)x.hist={[PFX]:{ap:x.invested}};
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
function mdiff(a,b){return (+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5,7)-+a.slice(5,7))}
const rateOf=x=>x.kind==='Consórcio'?0:kindRate(x.kind).r/100;
// Valor mês a mês: cada aporte rende a partir do mês seguinte, pela taxa de mercado do tipo.
function monthly(x){
  const h=x.hist||{},ks=Object.keys(h).sort();if(!ks.length)return [];
  const r=rateOf(x),out=[],last=ks[ks.length-1],end=PFX>last?PFX:last;
  let cum=0,val=0;
  for(let k=ks[0];k<=end;k=addM(k,1)){
    const e=h[k];let ap=0;val*=1+r;
    if(e){const prev=cum;cum=e.a!=null?e.a:cum+(e.ap||0);ap=cum-prev;val+=ap}
    out.push({k,ap,a:cum,v:Math.round(val*100)/100,real:!!e});
  }
  return out;
}
function entries(x){return monthly(x).filter(q=>q.real).map(q=>({k:q.k,ap:q.ap,a:q.a,v:q.v}))}
function sync(x){const m=monthly(x),l=m[m.length-1];if(l){x.invested=l.a;x.current=l.v}}
function series(x){return monthly(x).slice(-24)}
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
/* ===== consórcio ===== */
const consPrice=(c,i)=>(c.same||i<=c.upTo)?c.p1:c.p2;
function consInfo(x){
  const c=x.cons;if(!c||!(c.n>0)||!(c.p1>0))return null;
  let tot=0;for(let i=1;i<=c.n;i++)tot+=consPrice(c,i);
  let cum=0,paid=0;
  for(let i=1;i<=c.n;i++){const p=consPrice(c,i);if(cum+p<=x.invested+0.005){cum+=p;paid=i}else break}
  tot=Math.round(tot*100)/100;
  return {n:c.n,paid,total:tot,rest:Math.max(0,Math.round((tot-x.invested)*100)/100),next:paid<c.n?consPrice(c,paid+1):0,pctV:tot?Math.min(100,x.invested/tot*100):0};
}
function consBlock(x){
  if(x.kind!=='Consórcio')return '';
  const i=consInfo(x),box='mt-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700 p-4';
  if(!i)return `<div class="${box}"><p class="text-sm text-slate-600 dark:text-slate-300">Informe a carta de crédito e as parcelas para acompanhar o progresso deste consórcio.</p><button type="button" data-act="inv-cons" class="btn2 mt-3">Informar dados do consórcio</button></div>`;
  const p=Math.round(i.pctV);
  return `<div class="${box}"><div class="flex items-center justify-between gap-2"><span class="text-sm font-semibold text-slate-900 dark:text-white">Progresso do consórcio</span><button type="button" data-act="inv-cons" class="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">Editar dados</button></div><div class="mt-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden" role="progressbar" aria-label="Progresso do consórcio" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><div class="h-full bg-emerald-500 rounded-full" style="width:${i.pctV.toFixed(1)}%"></div></div><div class="mt-2 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300"><span>${i.paid} de ${i.n} parcelas pagas</span><span class="font-semibold">${p}%</span></div><div class="mt-3 grid grid-cols-3 gap-3 text-xs"><div><span class="block text-slate-500 dark:text-slate-400">Falta pagar</span><strong class="text-sm">${$m(i.rest)}</strong></div><div><span class="block text-slate-500 dark:text-slate-400">Próxima parcela</span><strong class="text-sm">${i.next?$m(i.next):'—'}</strong></div><div><span class="block text-slate-500 dark:text-slate-400">Total do plano</span><strong class="text-sm">${$m(i.total)}</strong></div></div></div>`;
}
function yieldNote(x){
  const t='<p class="text-xs text-slate-500 dark:text-slate-400 mt-3">';
  if(x.kind==='Consórcio')return t+'Consórcio não rende juros: o valor atual é o que você já pagou.</p>';
  return t+`Rendimento estimado em ${fmtN(kindRate(x.kind).r)}% ao mês (taxa de mercado de ${esc(x.kind.toLowerCase())}), contando cada aporte a partir do mês seguinte. É uma estimativa, não o extrato.</p>`;
}
function consFields(p,withPaid){
  const i=id=>p+'-'+id,L='block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1';
  return `<div class="col-span-2 text-xs font-semibold text-slate-700 dark:text-slate-200">Dados do consórcio</div>
<div class="col-span-2 sm:col-span-1"><label class="lbl" for="${i('carta')}">Valor da carta de crédito (R$)</label><input id="${i('carta')}" class="inp" inputmode="decimal" placeholder="0,00"></div>
<div class="col-span-2 sm:col-span-1"><label class="lbl" for="${i('n')}">Total de parcelas</label><input id="${i('n')}" class="inp" inputmode="numeric" placeholder="Ex.: 60"></div>
${withPaid?`<div class="col-span-2 sm:col-span-1"><label class="lbl" for="${i('paid')}">Parcelas já pagas</label><input id="${i('paid')}" class="inp" inputmode="numeric" placeholder="0"></div>`:''}
<label class="col-span-2 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200"><input type="checkbox" id="${i('same')}" class="ck" checked data-onchange="consSame('${p}')"> Todas as parcelas são do mesmo preço</label>
<div class="col-span-2 sm:col-span-1"><label class="lbl" id="${i('p1l')}" for="${i('p1')}">Valor da parcela (R$)</label><input id="${i('p1')}" class="inp" inputmode="decimal" placeholder="0,00"></div>
<div id="${i('diff')}" class="hidden grid grid-cols-2 gap-3 col-span-2"><div><label class="lbl" for="${i('upto')}">Até a parcela nº</label><input id="${i('upto')}" class="inp" inputmode="numeric" placeholder="Ex.: 12"></div><div><label class="lbl" for="${i('p2')}">Depois dela, valor (R$)</label><input id="${i('p2')}" class="inp" inputmode="decimal" placeholder="0,00"></div></div>`;
}
function consSame(p){
  const s=$('#'+p+'-same').checked;
  $('#'+p+'-diff').classList.toggle('hidden',s);
  $('#'+p+'-p1l').textContent=s?'Valor da parcela (R$)':'Valor das parcelas iniciais (R$)';
}
function invKind(){
  const c=$('#iK').value==='Consórcio';
  $('#cons-box').classList.toggle('hidden',!c);$('#iA-wrap').classList.toggle('hidden',c);$('#iA').required=!c;
}
function readCons(p,withPaid){
  const N=id=>num($('#'+p+'-'+id).value||'0')||0,bad=m=>{toast(m,'err');return null};
  const carta=N('carta'),n=Math.round(N('n')),paidN=withPaid?Math.round(N('paid')):0,same=$('#'+p+'-same').checked,p1=N('p1');
  let upTo=n,p2=p1;
  if(!(n>=1))return bad('Informe o total de parcelas.');
  if(!(p1>0))return bad('Informe o valor da parcela.');
  if(!same){
    upTo=Math.round(N('upto'));p2=N('p2');
    if(!(upTo>=1&&upTo<n))return bad('Informe até qual parcela vale o primeiro valor (de 1 a '+(n-1)+').');
    if(!(p2>0))return bad('Informe o valor das parcelas seguintes.');
  }
  if(paidN<0||paidN>n)return bad('As parcelas pagas devem ficar entre 0 e '+n+'.');
  return {cons:{carta,n,same,p1,upTo,p2},paidN};
}
function openConsEdit(x){
  $('#cm-id').value=x.id;$('#cm-fields').innerHTML=consFields('cm',false);
  const c=x.cons||{},f=v=>v?String(v).replace('.',','):'';
  $('#cm-carta').value=f(c.carta);$('#cm-n').value=c.n||'';$('#cm-same').checked=c.same!==false;
  $('#cm-p1').value=f(c.p1);$('#cm-upto').value=c.same===false?c.upTo:'';$('#cm-p2').value=c.same===false?f(c.p2):'';
  consSame('cm');openM('cons-modal');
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
  renderProj();

  const box=$('#icards');box.innerHTML='';
  if(!invest.length){box.innerHTML='<div class="card">'+empty('Cada investimento ganha um card com histórico mensal, valor aplicado e rendimento.')+'</div>';return}
  const W=Math.round(Math.max(280,Math.min(900,(box.clientWidth||700)-48)));
  invest.forEach(x=>{
    const g2=x.current-x.invested,chart=lineChart(x,W),ent=entries(x),el=document.createElement('div');
    el.className='card';el.dataset.inv=x.id;
    const gc=g2>=0?'text-emerald-600 dark:text-emerald-400':'text-rose-600 dark:text-rose-400';
    el.innerHTML=`<div class="flex items-start justify-between gap-3"><div><h3 class="text-base font-bold text-slate-900 dark:text-white">${esc(x.name)}</h3>${badge(x.kind,'slate')}</div><div class="flex items-center gap-1 shrink-0"><button type="button" data-act="inv-auto" class="btn2 !py-1 !px-2 !text-xs">${x.auto>0?'Automático: '+brl(x.auto)+'/mês':'Aporte automático'}</button>${delBtn('inv-del',x.id)}</div></div>
<div class="grid grid-cols-3 gap-3 mt-4"><div><span class="block text-xs text-slate-500 dark:text-slate-400">Valor aplicado</span><strong class="text-sm sm:text-base">${$m(x.invested)}</strong></div><div><span class="block text-xs text-slate-500 dark:text-slate-400">Valor atual</span><strong class="text-sm sm:text-base">${$m(x.current)}</strong></div><div>${x.kind==='Consórcio'?`<span class="block text-xs text-slate-500 dark:text-slate-400">Carta de crédito</span><strong class="text-sm sm:text-base">${x.cons&&x.cons.carta>0?$m(x.cons.carta):'—'}</strong>`:`<span class="block text-xs text-slate-500 dark:text-slate-400">Rendimento</span><strong class="text-sm sm:text-base ${gc}">${sgn(g2)} · ${pct(x.invested?g2/x.invested*100:0)}</strong>`}</div></div>${consBlock(x)}${yieldNote(x)}
<div class="mt-4">${chart||'<p class="text-xs text-slate-400">Registre aportes de outros meses abaixo para ver os gráficos de evolução.</p>'}</div>
<h4 class="text-sm font-bold mt-5 mb-2">Registrar aporte</h4>
<div class="grid grid-cols-2 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end"><div><label class="lbl">Mês</label><input type="month" max="${PFX}" value="${PFX}" class="inp i-mon"></div><div><label class="lbl">Aporte</label><input inputmode="decimal" placeholder="Valor aportado" class="inp i-ap"></div><button type="button" data-act="inv-reg" class="btn col-span-2 sm:col-span-1">Registrar</button></div>
<p class="i-msg text-xs text-emerald-600 dark:text-emerald-400 mt-2" role="status">${flash&&flash.id===x.id?esc(flash.t):''}</p>
<h4 class="text-sm font-bold mt-4 mb-2">Histórico mensal</h4>
<div class="overflow-auto max-h-56 rounded-xl border border-slate-200/80 dark:border-slate-800"><table class="w-full text-sm"><thead><tr class="bg-slate-50 dark:bg-slate-800/40"><th class="th">Mês</th><th class="th text-right">Aporte</th><th class="th text-right">Aplicado</th><th class="th text-right">Rendimento</th><th class="th"></th></tr></thead><tbody class="divide-y divide-slate-100 dark:divide-slate-800">${ent.slice().reverse().map(q=>{const r=q.v-q.a;return `<tr><td class="td !py-2">${mlabel(q.k)}</td><td class="td !py-2 text-right">${q.ap?brl(q.ap):'—'}</td><td class="td !py-2 text-right">${brl(q.a)}</td><td class="td !py-2 text-right ${r>=0?'text-emerald-600 dark:text-emerald-400':'text-rose-600 dark:text-rose-400'}">${sgn(r)}</td><td class="td !py-2">${ent.length>1?`<button type="button" data-act="inv-delm" data-k="${q.k}" class="text-slate-400 hover:text-rose-500 px-1" aria-label="Excluir mês">×</button>`:''}</td></tr>`}).join('')}</tbody></table></div>`;
    box.appendChild(el);
  });
  flash=null;
}
/* ===== projeção do patrimônio ===== */
let proj=lsGet('fin.proj',null)||{};
const KIND_RATE={
  'Renda fixa':{r:0.99,n:'CDI de 13,65% a.a. (Selic em 13,75%, Copom de 9/12/2026), líquido de IR: cerca de 0,99% ao mês.'},
  'Ações':{r:0.8,n:'Ibovespa: cerca de 6% a.a. nos últimos 5 anos e +25% em 12 meses. Adotei cerca de 10% a.a. (0,8% ao mês).'},
  'FIIs':{r:0.9,n:'Dividend yield médio do IFIX em torno de 11,5% a.a.: cerca de 0,9% ao mês, sem contar a variação das cotas.'},
  'Cripto':{r:1.5,n:'Bitcoin: média alta desde 2013, mas com quedas fortes (−6% em 2026). Adotei 1,5% ao mês, muito incerto.'},
  'Previdência privada':{r:1.0,n:'Planos conservadores (renda fixa) renderam cerca de 14,9% em 12 meses até fev/2026, perto de 100% do CDI; a média dos fundos de pensão fechados foi 13,23% em 2025. Com o CDI em 13,65% a.a. e taxas de administração, adotei 1,0% ao mês (cerca de 12,7% a.a.), antes do IR, que só incide no resgate.'},
  'Consórcio':{r:0.55,n:'Correção da carta de crédito pelo INCC-M: 6,77% em 12 meses (nov/2026), cerca de 0,55% ao mês.'},
  'Outros':{r:0.8,n:'Sem referência específica; adotei 0,8% ao mês.'}
};
const kindRate=k=>KIND_RATE[k]||KIND_RATE['Outros'];
function linkedMonthly(x){
  return fixed.filter(f=>f.inv===x.id).reduce((a,f)=>a+f.amount,0);
}
function aporteDefault(x){
  if(x.auto>0)return x.auto;
  const l=linkedMonthly(x);if(l>0)return l;
  const since=addM(PFX,-3);let s=0;
  entries(x).slice(1).forEach(q=>{if(q.k>since&&q.k<=PFX)s+=q.ap});
  return s/3;
}
function projDefaults(sel){
  const list=sel==='all'?invest:invest.filter(x=>x.id===sel);
  const aporte=Math.round(list.reduce((a,x)=>a+aporteDefault(x),0)*100)/100;
  const tot=list.reduce((a,x)=>a+x.current,0);
  let rate=0.8,note='';
  if(list.length===1){const k=kindRate(list[0].kind);rate=k.r;note=`${list[0].kind}: ${k.n}`}
  else if(list.length>1){
    rate=tot>0?list.reduce((a,x)=>a+kindRate(x.kind).r*x.current,0)/tot:0.8;
    rate=Math.round(rate*100)/100;note='Média das taxas de cada tipo, ponderada pelo valor atual de cada investimento.';
  }
  return {aporte,rate,note};
}
const fmtN=n=>String(n).replace('.',',');
function renderProj(){
  const sel=$('#pj-sel');if(!sel)return;
  const keep=sel.value||proj.sel||'all';
  sel.innerHTML='<option value="all">Todos os investimentos</option>'+invest.map(x=>`<option value="${esc(x.id)}">${esc(x.name)} (${esc(x.kind)})</option>`).join('');
  sel.value=[...sel.options].some(o=>o.value===keep)?keep:'all';
  if(proj.sel!==sel.value){proj.sel=sel.value;proj.touchedA=false;proj.touchedR=false}
  const df=projDefaults(sel.value);
  if(!proj.months)proj.months=12;
  if(!proj.touchedA)proj.aporte=df.aporte;
  if(!proj.touchedR)proj.rate=df.rate;
  proj.note=df.note;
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
function projSeries(){
  const list=proj.sel==='all'||!proj.sel?invest:invest.filter(x=>x.id===proj.sel);
  invest.forEach(fixInv);
  const start=list.reduce((a,x)=>a+x.current,0),N=Math.min(600,Math.max(1,proj.months||12)),a=proj.aporte||0,r=(proj.rate||0)/100;
  const labels=['Hoje'],withA=[start],onlyY=[start],onlyA=[start];let v=start,w=start;
  for(let i=1;i<=N;i++){
    v=v*(1+r)+a;w=w*(1+r);
    labels.push(mlabel(addM(PFX,i)));withA.push(Math.round(v*100)/100);onlyY.push(Math.round(w*100)/100);onlyA.push(Math.round((start+a*i)*100)/100);
  }
  return {labels,withA,onlyY,onlyA,start,N,a,v};
}
function drawProj(){
  lsSet('fin.proj',proj);
  const s=projSeries(),end=addM(PFX,s.N),rend=s.v-(s.start+s.a*s.N);
  $('#pj-when').textContent=`${s.N} ${s.N===1?'mês':'meses'} (${mlabel(end)})`;
  $('#pj-big').textContent=brl(s.v);
  $('#pj-sum').innerHTML=`${$m(s.start)} que já tem + ${$m(s.a*s.N)} de aportes + ${$m(Math.max(0,rend))} de rendimento estimado`;
  $('#pj-hint').textContent=(proj.touchedR?'Rendimento editado por você. ':'Rendimento sugerido para o tipo escolhido. ')+(proj.note&&!proj.touchedR?proj.note:'');
  if(isOpen('proj-modal'))drawProjChart();
}
function openProjModal(){
  openM('proj-modal');
  setTimeout(drawProjChart,30);
}
function drawProjChart(){
  const s=projSeries(),C=tc();
  $('#pj-modal-sub').textContent=`${s.N} ${s.N===1?'mês':'meses'} · aporte ${brl(s.a)}/mês · rendimento ${fmtN(proj.rate||0)}% ao mês`;
  mk('projChart',{type:'line',data:{labels:s.labels,datasets:[
    {label:'Com aportes e rendimento',data:s.withA,borderColor:'#10b981',backgroundColor:'rgba(16,185,129,.10)',fill:true,tension:.2,pointRadius:0,pointHoverRadius:5,borderWidth:2.5},
    {label:'Só rendimento',data:s.onlyY,borderColor:'#3b82f6',pointRadius:0,pointHoverRadius:4,borderWidth:2,tension:.2},
    {label:'Total aportado',data:s.onlyA,borderColor:'#f59e0b',borderDash:[6,5],pointRadius:0,pointHoverRadius:4,borderWidth:2,tension:0}]},
    options:{events:['click','touchstart'],interaction:{mode:'index',intersect:false},
      plugins:{legend:{display:true,position:'bottom',labels:{color:C.tick,boxWidth:10,usePointStyle:true}},tooltip:{callbacks:{label:c=>' '+c.dataset.label+': '+brl(c.parsed.y)}}},
      scales:{x:{grid:{display:false},ticks:{display:false}},y:{grid:{color:C.grid},ticks:{display:false},border:{display:false}}}}});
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
  }else if(act==='inv-cons'){
    openConsEdit(x);
  }else if(act==='inv-delm'){
    delete x.hist[btn.dataset.k];sync(x);persist();render();
  }else if(act==='inv-auto'){
    const v=prompt('Aporte automático todo mês, em R$. Ele entra na virada do mês. Digite 0 para desligar.',x.auto>0?String(x.auto).replace('.',','):'');
    if(v===null)return;const n=num(v||'0');
    x.auto=n>0?n:0;x.autoLast=PFX;persist();render();toast(n>0?'Aporte automático de '+brl(n)+' por mês ativado em '+x.name+'.':'Aporte automático desligado.');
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
  return `<tr class="bg-slate-50/60 dark:bg-slate-800/20"><td colspan="3" class="td"><div class="grid grid-cols-2 md:grid-cols-4 gap-4">`
   +it('Parcelamento',n?`${d.instPaid} de ${n} pagas`:'Sem parcelas fixas')
   +it('Parcelas restantes',n?Math.max(0,n-d.instPaid):'—')
   +it('Valor da parcela',d.monthly?$m(d.monthly):'—')
   +it('Saldo devedor',r>0?$m(r):'Quitada')
   +it('Valor total',$m(d.total))
   +it('Já pago',$m(d.paid))
   +(d.type==='Serasa'?`<label class="col-span-2 md:col-span-4 flex items-center gap-2 text-sm"><input type="checkbox" class="ck" data-neg="${esc(d.id)}" ${d.negativada?'checked':''}> Dívida negativada</label>`:'')
   +`<div class="col-span-2 md:col-span-4 flex flex-wrap items-center justify-end gap-2 pt-1">${r>0?`<button type="button" data-act="debt-settle" data-id="${esc(d.id)}" class="btn !py-1.5 !px-3 !text-xs">Dívida quitada</button>`:''}<button type="button" data-act="debt-edit" data-id="${esc(d.id)}" class="btn2 !py-1.5 !px-3 !text-xs">Editar</button><button type="button" data-act="debt-del" data-id="${esc(d.id)}" class="inline-flex items-center justify-center rounded-xl px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700">Excluir dívida</button></div>`
   +`</div></td></tr>`;
}
function lastInst(d,r){
  if(!(r>0))return '<span class="font-semibold text-emerald-600 dark:text-emerald-400">Quitada</span>';
  if(d.endMonth)return mfull(d.endMonth);
  if(!(d.installments>0))return '<span class="text-slate-400">—</span>';
  if(d.endMonth)return mfull(d.endMonth);
  const left=Math.max(0,d.installments-d.instPaid);if(!left)return '<span class="text-slate-400">—</span>';
  const done=tx.some(t=>t.debt===d.id&&t.inst&&t.date.startsWith(PFX));
  return mfull(addM(PFX,left-(done?0:1)));
}
function renderDebts(){
  const tot=debts.reduce((a,d)=>a+d.total,0),pd=debts.reduce((a,d)=>a+d.paid,0),rest=tot-pd;
  const open=debts.filter(d=>d.total-d.paid>0);
  $('#debt-kpi-total').textContent=brl(rest);
  $('#debt-kpi-count').textContent=open.length?`${open.length} dívida${open.length>1?'s':''} em aberto`:'Nenhuma dívida em aberto';
  const mo=debtMonthly();
  const ib=stats(PFX).inc||stats(addM(PFX,-1)).inc;
  $('#debt-kpi-monthly').textContent=brl(mo);
  $('#debt-kpi-income-pct').textContent=(ib?Math.round(mo/ib*100):0)+'% da renda';
  $('#debts-tbody').innerHTML=debts.length?debts.map(d=>{
    const r=d.total-d.paid,pc=d.total?Math.min(100,d.paid/d.total*100):0;
    return `<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"><td class="td"><div class="flex items-start gap-2"><button type="button" data-act="debt-exp" data-id="${esc(d.id)}" aria-expanded="${expD.has(d.id)}" aria-label="Ver detalhes" class="p-1 -ml-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"><i data-lucide="${expD.has(d.id)?'chevron-down':'chevron-right'}" class="w-4 h-4 pointer-events-none"></i></button><div class="min-w-0"><div class="font-medium text-slate-900 dark:text-white">${esc(d.name)}</div><div class="text-xs text-slate-500 dark:text-slate-400">${esc(d.creditor||'—')}</div>${d.type==='Serasa'?`<div class="mt-1">${badge(d.negativada?'Negativada':'Não negativada',d.negativada?'rose':'slate')}</div>`:''}</div></div></td><td class="td whitespace-nowrap">${lastInst(d,r)}</td><td class="td text-right whitespace-nowrap">${d.monthly?$m(d.monthly):'—'}</td></tr>${expD.has(d.id)?detRow(d,r):''}`;
  }).join(''):`<tr><td colspan="3" class="td">${empty('Nenhuma dívida cadastrada. Use “Nova dívida” para registrar o que você deve.')}</td></tr>`;
}
function payDebt(d,v,inst){
  v=Math.min(v,d.total-d.paid);if(!(v>0))return false;
  d.paid+=v;if(inst)d.instPaid=Math.min(d.installments||1e9,(d.instPaid||0)+1);
  const t={id:uid(),type:'out',amount:v,cat:'Dívidas',desc:(inst?'Parcela — ':'Pagamento — ')+d.name,date:iso(Y,M,T),debt:d.id};
  if(inst)t.inst=true;tx.push(t);persist();render();
  toast('Pago '+brl(v)+' em '+d.name);return true;
}
function debtInputs(){return {paidAmt:num($('#debt-paid-amt').value||'0')||0,end:$('#debt-end').value||'',total:num($('#debt-original').value||'0')||0,n:parseInt($('#debt-total-inst').value,10)||0,paidN:parseInt($('#debt-paid-inst').value,10)||0,parcela:num($('#debt-monthly-amount').value||'0')||0}}
function debtCalc(){
  const c=calcDebt(debtInputs()),box=$('#debt-calc');
  if(!(c.total>0)){box.textContent='Informe as parcelas e o valor da parcela para calcular o saldo devedor.';return}
  box.innerHTML=`<div class="flex justify-between"><span>${c.n?`Total (${c.n} × ${brl(c.parcela)})`:'Valor total'}</span><b>${brl(c.total)}</b></div>`
   +(c.n?`<div class="flex justify-between"><span>Já pago (${c.paidN} parcela${c.paidN===1?'':'s'})</span><b>${brl(c.paid)}</b></div>`:'')
   +`<div class="flex justify-between text-rose-600 dark:text-rose-400"><span>Saldo devedor (calculado)</span><b>${brl(c.rest)}</b></div>`;
}
function openDebtModal(){$('#debt-form').reset();$('#debt-id').value='';$('#debt-title').textContent='Cadastrar dívida';$('#debt-submit').textContent='Salvar dívida';debtCalc();openM('debt-modal')}
function openDebtEdit(id){
  const d=debts.find(x=>x.id===id);if(!d)return;
  $('#debt-form').reset();
  const f=n=>n?String(n).replace('.',','):'';
  $('#debt-id').value=d.id;$('#debt-name').value=d.name;$('#debt-creditor').value=d.creditor||'';
  $('#debt-total-inst').value=d.installments||'';$('#debt-paid-inst').value=d.installments?d.instPaid:'';
  $('#debt-monthly-amount').value=f(d.monthly);$('#debt-original').value=d.installments?'':f(d.total);
  const calc=d.installments&&d.monthly?Math.round(d.monthly*d.instPaid*100)/100:0;
  $('#debt-paid-amt').value=Math.abs(d.paid-calc)>.01?f(d.paid):'';
  $('#debt-end').value=d.endMonth||'';$('#debt-neg').checked=d.type==='Serasa';
  $('#debt-title').textContent='Editar dívida';$('#debt-submit').textContent='Salvar alterações';
  debtCalc();openM('debt-modal');
}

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
  if(a.startsWith('q-'))return qAct(a,b);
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
  if(a==='debt-edit')return openDebtEdit(id);
  if(a==='debt-del'){const d=debts.find(x=>x.id===id);if(!d||!confirm('Excluir a dívida "'+d.name+'"? Os pagamentos já lançados continuam nas saídas.'))return;debts=debts.filter(x=>x.id!==id);persist();return render()}
  if(a==='debt-settle'){const d=debts.find(x=>x.id===id);if(!d||!confirm('Marcar "'+d.name+'" como quitada? O saldo devedor vai para zero, sem criar novo lançamento.'))return;d.paid=d.total;if(d.installments)d.instPaid=d.installments;persist();toast('Dívida quitada: '+d.name);return render()}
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
  const bi=$('#bInv').value;for(let i=0;i<p;i++){const o={id:uid(),name:p>1?`${n} (${i+1}/${p})`:n,amount:v,month:addM(k,i),day,cat:categorize(n,'out'),paid:{}};if(bi)o.inv=bi;bills.push(o)}
  persist();e.target.reset();$('#bM').value=selK;render();
  toast(p>1?`${p} parcelas de ${brl(v)} criadas a partir de ${mlabel(k)}.`:'Conta adicionada em '+mlabel(k)+'.');
});
$('#ff').addEventListener('submit',e=>{
  e.preventDefault();
  const n=$('#fn').value.trim(),v=num($('#fv').value);let d=parseInt($('#fd').value,10);d=d>=1&&d<=31?d:0;
  if(!n||!(v>0)){toast('Informe nome e valor.','err');return}
  addFixed(n,v,d,$('#fInv').value);e.target.reset();toast('Gasto fixo adicionado.');
});
$('#fi').addEventListener('submit',e=>{
  e.preventDefault();
  const n=$('#iN').value.trim(),kind=$('#iK').value;
  if(kind==='Consórcio'){
    if(!n){toast('Informe o nome do consórcio.','err');return}
    const r=readCons('c',true);if(!r)return;
    let a=0;for(let i=1;i<=r.paidN;i++)a+=consPrice(r.cons,i);
    const o=newInvestObj(n,kind,Math.round(a*100)/100);o.cons=r.cons;invest.push(o);
  }else{
    const a=num($('#iA').value);
    if(!n||!(a>0)){toast('Informe o ativo e o valor investido.','err');return}
    invest.push(newInvestObj(n,kind,a));
  }
  persist();render();e.target.reset();invKind();consSame('c');toast('Investimento adicionado.');
});
$('#cons-form').addEventListener('submit',e=>{
  e.preventDefault();
  const x=invest.find(z=>z.id===$('#cm-id').value);if(!x)return;
  const r=readCons('cm',false);if(!r)return;
  act('dados do consórcio '+x.name,()=>{x.cons=r.cons});
  closeM('cons-modal');toast('Dados do consórcio salvos.');
});
$('#cons-box').innerHTML=consFields('c',true);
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
  const eid=$('#debt-id').value;
  if(eid){
    const d=debts.find(x=>x.id===eid),c=calcDebt(debtInputs());
    if(!d)return;if(!(c.total>0)){toast('Informe parcelas e valor da parcela, ou o valor total.','err');return}
    act('edição de '+d.name,()=>{
      const neg=$('#debt-neg').checked,end=$('#debt-end').value;
      d.name=name;d.who=name;d.creditor=$('#debt-creditor').value.trim();d.total=c.total;d.paid=c.paid;d.installments=c.n;d.instPaid=c.paidN;d.monthly=c.parcela;
      d.type=neg?'Serasa':(d.type==='Serasa'?'Terceiros':d.type);d.negativada=neg;
      if(end)d.endMonth=end;else delete d.endMonth;
    });
    closeM('debt-modal');toast('Dívida atualizada. Saldo devedor: '+brl(c.rest));return;
  }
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
document.addEventListener('change',e=>{
  const s=e.target.closest&&e.target.closest('[data-linkfix]');if(!s)return;
  const f=fixed.find(x=>x.id===s.dataset.linkfix);if(!f)return;
  if(s.value)f.inv=s.value;else delete f.inv;
  persist();render();toast(s.value?'Vinculado. A partir de agora, ao pagar, o valor soma como aporte.':'Vínculo removido.','info');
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
