{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=s=>{const[a,b,c]=s.split('-').map(Number);return Date.UTC(a,b-1,c)/864e5},iso=n=>new Date(n*864e5).toISOString().slice(0,10);
const today=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5};
const mon=n=>n-(new Date(n*864e5).getUTCDay()+6)%7,wd=n=>(new Date(n*864e5).getUTCDay()+6)%7;
const F=o=>{const f=new Intl.DateTimeFormat('fr-FR',{...o,timeZone:'UTC'});return n=>f.format(new Date(n*864e5))};
const fd=F({weekday:'short',day:'numeric',month:'short'}),fl=F({weekday:'long',day:'numeric',month:'long',year:'numeric'}),fw=F({weekday:'short'}),fy=F({day:'numeric',month:'short',year:'numeric'});
const hex=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#d5d8dd';
const inkOn=c=>{const[r,g,b]=[1,3,5].map(i=>{const v=parseInt(hex(c).substr(i,2),16)/255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b>.18?'#111418':'#ffffff'};
const paint=b=>`background-color:${hex(b.color)};color:${inkOn(b.color)}`;
const span=b=>b.start===b.end?fd(num(b.start)):fd(num(b.start))+' au '+fd(num(b.end));
const PAL=['#a2c4c9','#ff9900','#a4c2f4','#f1c232','#f4cccc','#8e7cc3','#b6d7a8','#6aa84f','#00b050','#3c78d8','#00ffff','#ff00ff','#e06666','#b45f06','#ffff00','#d5d8dd'];
const S={view:innerWidth<700?'jour':'planning',day:today(),q:'',form:null};
const Z=window.LFBGoogle;let canW=false,until='',seenAt=0,busy=false,hidden=new Set(Z.ls.get('masquees')||[]),live=[],old=[],rooms=[],lastPlan='';
const me='t'+Math.random().toString(36).slice(2);
const room=id=>rooms.find(r=>r.id===id),rname=id=>room(id)?.name||'Salle supprimée';
const blocks=b=>!b.annexe&&!room(b.room)?.suivi;
const hit=(a,b)=>a.start<=b.end&&b.start<=a.end;
const all=()=>old.concat(live);
const tit=d=>[d.film,d.montage,d.prod].filter(Boolean).join(' / ')||d.title||'Sans titre';
const txt=b=>TX(b).replace(/-(?=\d)/g,'\u2011');
const TX=b=>b.film||b.montage||b.prod?`<b>${esc(b.film||b.montage)}</b>${[b.film&&b.montage,b.prod].filter(Boolean).map(x=>`<em>${esc(x)}</em>`).join('')}`:`<b>${esc(b.title)}</b>`;
const valid=(d,id)=>d&&/^\d{4}-\d\d-\d\d$/.test(d.start)&&/^\d{4}-\d\d-\d\d$/.test(d.end)?{...d,title:tit(d),id}:null;
const msg=t=>{$('msg').hidden=!t;$('msg').textContent=t||''};
const WEEKS=10;

function render(){
  document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.view));
  $('nav').hidden=S.view==='recherche';$('snav').hidden=S.view!=='recherche';
  $('add').hidden=!canW||!rooms.length;$('cfg').hidden=!rooms.length;
  if(document.activeElement!==$('goto'))$('goto').value=iso(S.day);
  ({planning,jour,recherche})[S.view]();
}
function planning(){
  const a=mon(S.day),n=WEEKS*7,z=a+n-1,t=today(),V=$('view');
  $('per').textContent=fy(a)+' au '+fy(z);
  const vis=rooms.filter(r=>!r.cache),A=iso(a),Z=iso(z);
  let h=`<div class="g" style="min-width:${104+vis.reduce((s,r)=>s+(r.suivi?160:118),0)}px;grid-template-columns:104px ${vis.map(r=>`minmax(${r.suivi?160:118}px,1fr)`).join(' ')};grid-template-rows:44px"><div class="h corner" style="grid-area:1/1"></div>`;
  vis.forEach((r,i)=>h+=`<div class="h ${r.suivi?'s':''}" style="grid-area:1/${i+2}">${esc(r.name)}</div>`);
  for(let i=0;i<n;i++){const d=a+i,w=wd(d),k=(w>4?' we':'')+(w?'':' mo')+(d===t?' now':'');
    h+=`<div class="r${k}" style="grid-row:${i+2}"></div><div class="d${k}" style="grid-area:${i+2}/1">${fd(d)}</div>`}
  vis.forEach((r,i)=>{
    h+=`<div class="c" data-r="${esc(r.id)}" style="grid-area:2/${i+2}/${n+2}/${i+3}"></div>`;
    const L=all().filter(b=>b.room===r.id&&b.start<=Z&&b.end>=A).sort((x,y)=>x.start<y.start?-1:1);
    const ends=[];L.forEach(b=>{let l=ends.findIndex(e=>e<b.start);if(l<0)l=ends.length;ends[l]=b.end;b._l=l});
    L.forEach(b=>{const m=L.filter(o=>hit(o,b)).reduce((x,o)=>Math.max(x,o._l+1),1),s=Math.max(num(b.start),a)-a,e=Math.min(num(b.end),z)-a;
      h+=`<button class="b ${b.option?'o':''} ${s===e?'one':''} ${canW&&!b.arch?'mvb':''}" data-b="${esc(b.id)}" title="${esc(b.title+' · '+span(b))}" style="grid-area:${s+2}/${i+2}/${e+3}/${i+3};${paint(b)};${m>1?`width:calc(${100/m}% - 4px);margin-left:calc(${100*b._l/m}% + 2px)`:''}"><span>${b.option?'<i>Option</i> ':''}${txt(b)}</span></button>`});
  });
  const k=S.view+a,x=V.scrollLeft,y=V.scrollTop;V.innerHTML=h+'</div>';
  if(lastPlan===k){V.scrollLeft=x;V.scrollTop=y}else{V.scrollTop=0;V.scrollLeft=x}
  lastPlan=k;
}
const card=(b,w)=>`<button class="card ${b.option?'o':''}" data-b="${esc(b.id)}" style="${paint(b)}">${b.option?'<i>Option</i> ':''}${txt(b)}<small>${w?esc(rname(b.room))+' · ':''}${span(b)}${w?' '+b.end.slice(0,4):''}</small>${b.note?`<small>${esc(b.note)}</small>`:''}</button>`;
function jour(){
  lastPlan='';const a=mon(S.day),D=iso(S.day),t=today();
  $('per').textContent=fl(S.day);
  let h='<div class="week">';
  for(let d=a;d<a+7;d++)h+=`<button data-d="${d}" class="${d===t?'t':''}" aria-pressed="${d===S.day}" aria-label="${fl(d)}">${fw(d)}<b>${new Date(d*864e5).getUTCDate()}</b></button>`;
  h+='</div><div class="list">';
  for(const s of [false,true]){
    const R=rooms.filter(r=>!r.cache&&!!r.suivi===s);if(!R.length)continue;
    const on=r=>all().filter(b=>b.room===r.id&&b.start<=D&&b.end>=D),lib=R.filter(r=>!on(r).some(blocks)).length;
    h+=`<h2>${s?'Présences, prêts et travaux':lib+(lib>1?' salles libres sur ':' salle libre sur ')+R.length}</h2>`;
    for(const r of R){const L=on(r),f=!L.some(blocks);
      if(s&&!L.length&&!canW)continue;
      h+=`<div class="row"><b>${esc(r.name)}</b><div>${L.map(b=>card(b)).join('')}${f&&(!s||!L.length)?(!s&&wd(S.day)>4?'<span style="color:var(--soft)">Libre, week-end</span>':canW?`<button class="free" data-new="${esc(r.id)}">${s?'Ajouter':S.clip?'Libre, coller':'Libre, réserver'}</button>`:'<span>Libre</span>'):''}</div></div>`}
  }
  $('view').innerHTML=h+'</div>';
}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function recherche(){
  lastPlan='';const w=norm(S.q).split(/\s+/).filter(Boolean),T=iso(today());
  const L=all().filter(b=>w.length?w.every(x=>norm(b.title+' '+b.note+' '+rname(b.room)).includes(x)):b.end>=T).sort((x,y)=>x.start<y.start?-1:1);
  const up=L.filter(b=>b.end>=T),pa=L.filter(b=>b.end<T).reverse(),days=L.filter(blocks).reduce((s,b)=>s+num(b.end)-num(b.start)+1,0);
  const ul=(t,l)=>l.length?`<h2>${t} (${l.length})</h2>`+l.slice(0,150).map(b=>card(b,1)).join('')+(l.length>150?'<p>Affinez la recherche pour voir la suite.</p>':''):'';
  $('view').innerHTML=`<div class="list">${w.length?`<h2>${L.length} résultat${L.length>1?'s':''}, ${days} jour${days>1?'s':''} de salle au total</h2>`:''}${ul('En cours et à venir',up)}${ul('Passées',pa)}${L.length?'':'<p>Aucune réservation ne correspond.</p>'}</div>`;
}

/* Formulaire */
const FI=['film','montage','prod','room','start','end','option','annexe','rep','note'];
function open(b,ro){
  S.form={...b,ro:!!ro};const n=!b.id;
  $('dt').textContent=n?'Réserver une salle':ro?'Réservation':'Modifier la réservation';
  $('f-room').innerHTML=rooms.filter(r=>!r.cache||r.id===b.room).map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('');
  $('f-rep').innerHTML=Array.from({length:26},(_,i)=>`<option value="${i+1}">${i?`${i+1} semaines d'affilée`:'Non'}</option>`).join('');
  for(const k of ['film','montage','prod'])$('k-'+k).innerHTML=[...new Set(live.filter(x=>blocks(x)).map(x=>x[k]).filter(Boolean))].sort((x,y)=>x.localeCompare(y,'fr')).map(x=>`<option value="${esc(x)}">`).join('');
  if(ro&&b.title&&!b.film&&!b.montage)b={...b,film:b.title};
  FI.forEach(k=>{const e=$('f-'+k);if(e.type==='checkbox')e.checked=!!b[k];else e.value=b[k]??(k==='rep'?'1':'');e.disabled=!!ro});
  $('rep').hidden=!n;$('del').hidden=n||ro;$('copy').hidden=n||!canW;$('ok').hidden=!!ro;$('err').hidden=true;$('sw').parentElement.hidden=!!ro;sw();kind();
  if(!$('dlg').open)$('dlg').showModal();
}
function kind(){const s=!blocks(S.form);$('lf').textContent=s?'Intitulé':'Film';document.querySelectorAll('.m').forEach(e=>e.hidden=s);$('f-we').hidden=s||S.form.ro}
function sw(){const c=hex(S.form.color);$('sw').innerHTML=[...new Set([c,...PAL])].map(x=>`<button type="button" data-c="${x}" aria-label="Couleur ${x}" aria-pressed="${x===c}" style="background:${x}"></button>`).join('')}
const fresh=(r,s,e)=>({film:'',montage:'',prod:'',room:r||rooms.find(x=>!x.cache)?.id,start:iso(s),end:iso(e??s),color:'#d5d8dd',option:false,annexe:false,note:'',rep:'1'});
$('fm').addEventListener('input',e=>{
  const k=e.target.id.slice(2),v=e.target.type==='checkbox'?e.target.checked:e.target.value;S.form[k]=v;$('err').hidden=true;
  if(k==='room'||k==='annexe')kind();
  if(k==='film'&&v){const m=live.slice().reverse().find(x=>norm(x.film)===norm(v));if(m){if(!S.form.picked){S.form.color=m.color;sw()}if(m.prod&&!S.form.prod){S.form.prod=m.prod;$('f-prod').value=m.prod}}}
  if(k==='start'&&v&&(!S.form.end||S.form.end<v)){S.form.end=v;$('f-end').value=v}
});
$('sw').onclick=e=>{const c=e.target.dataset.c;if(c){S.form.color=c;S.form.picked=true;sw()}};
const fail=(h)=>{$('err').innerHTML=h;$('err').hidden=false;$('err').scrollIntoView({block:'nearest'})};
const body=f=>{const c=k=>(f[k]||'').trim(),s=!blocks(f),d={film:c('film'),montage:s?'':c('montage'),prod:s?'':c('prod')};return {...d,title:[d.film,d.montage,d.prod].filter(Boolean).join(' / '),room:f.room,start:f.start,end:f.end,color:hex(f.color),option:!!f.option,note:(f.note||'').trim(),...(f.annexe?{annexe:true}:{})}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function store(items){await Z.store(items);await refresh()}
async function wipe(ids){await Z.remove(ids);await refresh()}
let nn=0;const nid=()=>'neuf'+nn++;
const why=e=>e?.auth?'Votre connexion Google a expiré. Reconnectez-vous pour enregistrer.':e?.net?'Pas de connexion internet. Réessayez dès qu’elle revient.':e?.changed?'Un collègue vient de modifier cette réservation. Le planning a été actualisé, recommencez.':e?.pb?e.pb.replace('La feuille Google s’arrête avant cette date.','La feuille Google s’arrête au '+fl(num(until))+'.'):e?.http===403?'Votre compte Google ne peut pas modifier la feuille. Demandez un accès en modification.':e?.sync==='dates'?'La colonne des dates de la feuille n’est plus continue.':'Google n’a pas répondu. Réessayez.';
const oops=x=>{if(x?.changed)refresh();if(x?.auth)renew()};
$('fm').onsubmit=async e=>{
  e.preventDefault();const f=S.form;if(!f||f.ro)return;const d=body(f);
  if(!d.title)return fail('Indiquez au moins le film ou la personne au montage.');
  if(!d.start||!d.end)return fail('Indiquez les deux dates.');
  if(d.end<d.start)return fail('La date de fin précède la date de début.');
  const N=f.id?1:+f.rep||1;
  if(N>1&&num(d.end)-num(d.start)>6)return fail('Pour répéter chaque semaine, la réservation doit durer 7 jours au plus.');
  const o=f.id&&live.find(b=>b.id===f.id),same=o&&o.start===d.start&&o.end===d.end&&o.room===d.room&&blocks(o)===blocks(d);
  const items=(same?[d]:Array.from({length:N},(_,i)=>parts({...d,start:iso(num(d.start)+7*i),end:iso(num(d.end)+7*i)})).flat()).map((x,i)=>({id:i||!f.id?nid():f.id,data:x}));
  if(!items.length)return fail('Les week-ends restent libres. Choisissez un jour du lundi au vendredi.');
  const was=f.id&&live.find(b=>b.id===f.id);$('ok').disabled=true;
  try{
    await store(items);$('dlg').close();
    toast(f.id?'Réservation modifiée':items.length>1?items.length+' réservations ajoutées, hors week-end':'Réservation ajoutée',back(items,was));
  }catch(x){
    if(x.conflict){
      const lib=rooms.filter(r=>!r.cache&&!r.suivi&&r.id!==d.room&&!all().some(b=>b.id!==f.id&&b.room===r.id&&blocks(b)&&items.some(i=>hit(i.data,b))));
      fail(`<b>${esc(rname(d.room))} est déjà prise :</b><br>${x.conflict.slice(0,4).map(b=>esc(b.title)+(b.option?' (option)':'')+', '+span(b)).join('<br>')}${lib.length?'<br>Libres sur ces dates :<br>'+lib.map(r=>`<button type="button" data-room="${esc(r.id)}">${esc(r.name)}</button>`).join(''):'<br>Aucune autre salle n’est libre sur ces dates.'}`);
    }else{fail(why(x));oops(x)}
  }
  $('ok').disabled=false;
};
$('err').onclick=e=>{const r=e.target.dataset.room;if(r){S.form.room=r;$('f-room').value=r;kind();$('err').hidden=true}};
$('del').onclick=async()=>{const b=live.find(x=>x.id===S.form.id);if(!b)return $('dlg').close();
  $('del').disabled=true;try{await wipe([b.id]);$('dlg').close();toast('Réservation supprimée',()=>store([{id:'neuf',data:body(b)}]))}catch(x){fail(why(x));oops(x)}$('del').disabled=false};
$('cancel').onclick=()=>$('dlg').close();$('dlg').addEventListener('close',()=>S.form=null);
let tt;function toast(t,undo){const T=$('toast'),b=T.lastElementChild;T.firstElementChild.textContent=t;T.hidden=false;b.hidden=!undo;clearTimeout(tt);tt=setTimeout(()=>T.hidden=true,8000);
  b.onclick=async()=>{T.hidden=true;try{await undo();toast('Annulé')}catch(x){toast(x.conflict?'Impossible d’annuler : le créneau a été repris.':why(x))}}}

/* Les week-ends restent libres : une réservation de salle est découpée en semaines de travail */
const we=d=>wd(d)>4;
function parts(b){
  if(!blocks(b))return[b];const o=[];
  for(let d=num(b.start);d<=num(b.end);d++){if(we(d))continue;const l=o[o.length-1];if(l&&num(l.end)===d-1)l.end=iso(d);else o.push({...b,start:iso(d),end:iso(d)})}
  return o;
}
const len=b=>{const n=num(b.end)-num(b.start)+1;return blocks(b)?parts(b).reduce((s,p)=>s+num(p.end)-num(p.start)+1,0)||n:n};
function shift(b,s,n){
  if(!blocks(b))return{...b,start:iso(s),end:iso(s+n-1)};while(we(s))s++;
  let e=s;for(let k=1;k<n;){e++;if(!we(e))k++}return{...b,start:iso(s),end:iso(e)};
}
const back=(it,was)=>was?async()=>{if(it.length>1)await wipe(it.slice(1).map(i=>i.id));await store([{id:it[0].id,data:body(was)}])}:()=>wipe(it.map(i=>i.id));

/* Copier et coller : la copie garde le film, le montage, la production, la couleur, la note et la durée */
function clip(b){
  S.clip=b?{...body(b),n:b.n||len(b)}:null;$('clip').hidden=!b;if(S.view==='jour')render();
  if(b)$('clip').firstElementChild.textContent=`Copié : ${b.title} (${S.clip.n>1?S.clip.n+' jours':'1 jour'}). ${matchMedia('(hover:hover)').matches?'Cliquez sur':'Touchez'} une case libre pour coller.`;
}
$('clip').lastElementChild.onclick=()=>clip(null);
$('copy').onclick=()=>{const b=all().find(x=>x.id===S.form?.id);$('dlg').close();if(!b)return;clip(b);if(S.view==='recherche'){S.view=innerWidth<700?'jour':'planning';render()}};
function paste(r,d){
  const {n,...c}=S.clip,to=shift({...c,room:r},d,n),P=parts(to);
  if(!!room(r)?.suivi!==!!room(c.room)?.suivi)return toast('Cette copie ne peut pas être collée dans cette colonne.');
  const o=blocks(to)&&all().find(b=>b.room===r&&blocks(b)&&P.some(p=>hit(b,p)));
  if(o)return toast(`${rname(r)} est déjà prise : ${o.title}, ${span(o)}`);
  const it=P.map(p=>({id:nid(),data:body(p)}));toast('Collage…');
  queue=queue.then(()=>store(it)).then(()=>toast(`Collé : ${rname(r)}, ${span(to)}${P.length>1?', hors week-end':''}`,back(it)),x=>{toast(x.conflict?`${rname(r)} vient d’être prise : ${x.conflict[0].title}`:why(x));oops(x)});
}
const neuf=(r,s,e=s)=>S.clip?paste(r,s):!room(r)?.suivi&&we(s)&&we(e)&&e-s<2?toast('Les week-ends restent libres.'):open(fresh(r,s,e));
let over=null;
addEventListener('pointermove',e=>{over=e.target.closest?.('.c')?{c:e.target.closest('.c'),y:e.clientY}:null},{passive:true});
addEventListener('keydown',e=>{
  if(!canW||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))return;
  if(e.key==='Escape'&&S.clip&&!mv?.on)return clip(null);
  if(!(e.metaKey||e.ctrlKey)||e.shiftKey||e.altKey)return;const k=e.key.toLowerCase();
  if(k==='c'&&!String(getSelection())){const el=document.querySelector('[data-b]:hover')||document.activeElement?.closest('[data-b]'),b=el&&all().find(x=>x.id===el.dataset.b);if(b){e.preventDefault();clip(b)}}
  if(k==='v'&&S.clip&&over?.c.isConnected){e.preventDefault();paste(over.c.dataset.r,mon(S.day)+at(over.c,over.y))}
});

/* Réglages */
$('cfg').onclick=()=>{$('rooms').innerHTML=rooms.map((r,i)=>`<div class="rm"><label><input type="checkbox" id="rv-${i}" data-i="${i}" ${r.cache?'':'checked'}>${esc(r.name)}</label></div>`).join('');$('cdlg').showModal()};
$('rooms').oninput=e=>{const r=rooms[e.target.dataset.i];r.cache=!e.target.checked;hidden[r.cache?'add':'delete'](r.id);Z.ls.set('masquees',[...hidden]);render()};
$('cclose').onclick=()=>$('cdlg').close();
$('csv').onclick=()=>{const q=s=>{s=String(s??'');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
  const data='\ufeff'+[['Salle','Du','Au','Film','Montage','Production','Option','Note'],...all().sort((a,b)=>a.start<b.start?-1:1).map(b=>[rname(b.room),b.start,b.end,b.film,b.montage,b.prod,b.option?'oui':'',b.note])].map(r=>r.map(q).join(';')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv'}));a.download='Planning LFB.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};

/* Navigation */
document.querySelector('.tabs').onclick=e=>{const v=e.target.dataset.v;if(v){S.view=v;render();$('view').scrollTop=0;if(v==='recherche')$('q').focus()}};
const go=n=>{if(Number.isFinite(n)){S.day=n;render()}};
$('prev').onclick=()=>go(S.day-(S.view==='jour'?7:28));$('next').onclick=()=>go(S.day+(S.view==='jour'?7:28));$('now').onclick=()=>{lastPlan='';go(today())};
$('goto').onchange=e=>{if(e.target.value){lastPlan='';go(num(e.target.value))}};
$('q').oninput=e=>{S.q=e.target.value;recherche()};
$('add').onclick=()=>{let d=S.day;while(we(d))d++;open(fresh(null,d))};
const show=id=>{const b=all().find(x=>x.id===id);if(b)open(b,!canW||b.arch)};
$('view').onclick=e=>{if(noclick){noclick=false;return}const t=e.target.closest('[data-b],[data-d],[data-new]');if(!t)return;
  if(t.dataset.b)show(t.dataset.b);else if(t.dataset.d)go(+t.dataset.d);else neuf(t.dataset.new,S.day)};
/* Souris : glisser sur plusieurs jours. Tactile : toucher une case. */
let drag=null;const at=(c,y)=>Math.max(0,Math.min(WEEKS*7-1,Math.floor((y-c.getBoundingClientRect().top)/34)));
$('view').addEventListener('pointerdown',e=>{const c=e.target.closest('.c');if(!c||!canW||e.button||e.pointerType!=='mouse')return;
  e.preventDefault();const i=at(c,e.clientY),s=document.createElement('div');s.className='sel';c.parentElement.append(s);drag={c,i,j:i,s};c.setPointerCapture(e.pointerId);dr()});
const dr=()=>{const g=drag.c.style.gridColumnStart;drag.s.style.gridArea=`${Math.min(drag.i,drag.j)+2}/${g}/${Math.max(drag.i,drag.j)+3}/${+g+1}`};
$('view').addEventListener('pointermove',e=>{if(drag){drag.j=at(drag.c,e.clientY);dr()}});
$('view').addEventListener('pointercancel',()=>{drag?.s.remove();drag=null});
$('view').addEventListener('pointerup',()=>{if(!drag)return;const{c,i,j,s}=drag,a=mon(S.day);drag=null;s.remove();neuf(c.dataset.r,a+Math.min(i,j),a+Math.max(i,j))});
$('view').addEventListener('click',e=>{const c=e.target.closest('.c');if(c&&canW&&e.pointerType&&e.pointerType!=='mouse'){const d=mon(S.day)+at(c,e.clientY);neuf(c.dataset.r,d)}});
/* Décaler : glisser le bloc (souris) ou appui long puis glisser (doigt). Bord bas ou haut : changer la durée. */
let mv=null,noclick=false,queue=Promise.resolve();
const V=$('view');
const colAt=x=>{const C=[...V.querySelectorAll('.c')];return C.find(c=>{const r=c.getBoundingClientRect();return x>=r.left&&x<r.right})};
const dayAt=y=>mon(S.day)+at(V.querySelector('.c'),y);
function mvStart(){
  if(!mv||mv.on)return;if(!mv.el.isConnected||!V.querySelector('.c')){mv=null;return}
  mv.on=true;mv.off=dayAt(mv.y0)-num(mv.b.start);mv.el.classList.add('gone');document.body.classList.add('moving');
  const g=mv.g=document.createElement('div');g.style.display='contents';V.querySelector('.g').append(g);
  try{mv.el.setPointerCapture(mv.id)}catch{}
  if(mv.touch)navigator.vibrate?.(15);
  mvDraw();mv.raf=requestAnimationFrame(mvScroll);
}
function mvDraw(){
  const {b,x,y,mode}=mv,d=dayAt(y),s0=num(b.start),e0=num(b.end);let s=s0,e=e0,r=b.room;
  if(mode==='bas')e=Math.max(s,d);else if(mode==='haut')s=Math.min(e,d);
  else{s=d-mv.off;const c=colAt(x)?.dataset.r;if(c&&!!room(c)?.suivi===!!room(b.room)?.suivi)r=c}
  const same=r===b.room&&s===s0&&e===e0||(mode==='tout'&&r===b.room&&s===s0);
  let P=same?[b]:mode==='tout'?parts(shift({...b,room:r},s,len(b))):parts({...b,start:iso(s),end:iso(e)});if(!P.length)P=[b];
  mv.parts=P;const t=mv.to={...b,room:r,start:P[0].start,end:P[P.length-1].end};
  mv.bad=blocks(t)?all().find(o=>o.id!==b.id&&o.room===r&&blocks(o)&&P.some(p=>hit(o,p))):null;
  const a=mon(S.day),i=rooms.filter(q=>!q.cache).findIndex(q=>q.id===r)+2,z=a+WEEKS*7-1;
  mv.g.innerHTML=P.filter(p=>num(p.end)>=a&&num(p.start)<=z).map(p=>`<div class="ghost ${mv.bad?'no':''}" style="${paint(b)};grid-area:${Math.max(num(p.start),a)-a+2}/${i}/${Math.min(num(p.end),z)-a+3}/${i+1}">${span(p)}</div>`).join('');
}
function mvScroll(){
  if(!mv?.on)return;const r=V.getBoundingClientRect(),z=44,f=(v,a,b)=>v<a+z?-Math.min(14,(a+z-v)/3):v>b-z?Math.min(14,(v-b+z)/3):0;
  const dy=f(mv.y,r.top+44,r.bottom),dx=mv.mode==='tout'?f(mv.x,r.left+(innerWidth<700?60:104),r.right):0;
  if(dx||dy){V.scrollBy(dx,dy);mvDraw()}
  mv.raf=requestAnimationFrame(mvScroll);
}
function mvEnd(ok){
  if(!mv)return;const m=mv;mv=null;clearTimeout(m.t);if(!m.on)return;
  cancelAnimationFrame(m.raf);document.body.classList.remove('moving');m.g.remove();m.el.classList.remove('gone');
  noclick=true;setTimeout(()=>noclick=false,350);
  const {b,to,parts:P}=m;
  if(!ok||(to.room===b.room&&to.start===b.start&&to.end===b.end&&P.length===1))return render();
  if(m.bad){render();return toast(`${rname(to.room)} est déjà prise : ${m.bad.title}, ${span(m.bad)}`)}
  const put=x=>{live=live.map(o=>o.id===x.id?x:o);draw()};put(P[0]);
  const it=P.map((p,i)=>({id:i?nid():b.id,data:body(p)}));
  queue=queue.then(()=>store(it)).then(()=>toast(`${b.title} : ${rname(to.room)}, ${span(to)}${P.length>1?', hors week-end':''}`,back(it,b)),
    x=>{put(b);oops(x);toast(x.conflict?`${rname(to.room)} vient d’être prise : ${x.conflict[0].title}`:why(x))});
}
V.addEventListener('pointerdown',e=>{
  const el=e.target.closest('.mvb');if(!el||e.button||!e.isPrimary||mv)return;const b=live.find(x=>x.id===el.dataset.b);if(!b)return;noclick=false;
  const r=el.getBoundingClientRect(),touch=e.pointerType!=='mouse',z=Math.min(touch?22:9,r.height/3),a=mon(S.day);
  const mode=r.bottom-e.clientY<z&&num(b.end)<a+WEEKS*7?'bas':e.clientY-r.top<z&&num(b.start)>=a&&r.height>40?'haut':'tout';
  mv={b,el,mode,touch,id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY};
  if(touch)mv.t=setTimeout(mvStart,350);
});
V.addEventListener('pointermove',e=>{
  if(!mv||e.pointerId!==mv.id){const el=e.pointerType==='mouse'&&e.target.closest('.mvb');if(el){const r=el.getBoundingClientRect(),z=Math.min(9,r.height/3);el.style.cursor=r.bottom-e.clientY<z||(e.clientY-r.top<z&&r.height>40)?'ns-resize':''}return}
  mv.x=e.clientX;mv.y=e.clientY;const far=Math.hypot(mv.x-mv.x0,mv.y-mv.y0);
  if(!mv.on){if(mv.touch){if(far>10)mvEnd(false);return}if(far<5)return;mvStart();if(!mv)return}
  mvDraw();
});
V.addEventListener('pointerup',e=>{if(mv&&e.pointerId===mv.id)mvEnd(true)});
V.addEventListener('pointercancel',e=>{if(mv&&e.pointerId===mv.id)mvEnd(false)});
V.addEventListener('touchmove',e=>{if(mv?.on&&e.cancelable)e.preventDefault()},{passive:false});
V.addEventListener('contextmenu',e=>{if(e.target.closest('.mvb')&&mv?.touch)e.preventDefault()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&mv?.on)mvEnd(false)});
let day0=today();setInterval(()=>{const t=today();if(t!==day0){if(S.day===day0)S.day=t;day0=t;draw()}},60000);

/* État de la liaison avec la feuille */
const hm=()=>new Date(seenAt).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
let gerr='',mail='';
function gdraw(){
  $('gs').hidden=!rooms.length;$('gs').textContent=gerr?'À vérifier':seenAt?'À jour '+hm():'Copie locale';$('ggo').disabled=busy;
  $('gbody').innerHTML=`<p>${gerr?esc(gerr):seenAt?'Planning lu dans Google à '+hm()+'.':'Copie enregistrée sur cet appareil.'}</p>${mail?`<p>Connecté avec ${esc(mail)}</p>`:''}<p>Les changements faits ici sont écrits tout de suite dans la feuille. Ceux de vos collègues apparaissent en moins d’une minute.</p><p><a href="${esc(Z.link)}" target="_blank" rel="noopener">Ouvrir la feuille Google</a></p>`;
}
const keep=()=>{try{sessionStorage.setItem('lfb.vue',JSON.stringify(S))}catch{}};
const login=t=>{$('lmsg').textContent=t||'Connectez-vous avec le compte Google de votre société.';$('login').hidden=false};
/* La connexion Google dure une heure : elle est renouvelée sans rien demander, au plus une fois par minute */
function renew(){
  if(!navigator.onLine){gerr='Pas de connexion internet.';msg(gerr+(rooms.length?' Voici la dernière version connue.':''));gdraw();return}
  const last=+sessionStorage.getItem('lfb.essai')||0;
  if(!Z.ls.get('email')||Date.now()-last<60000)return login('Votre connexion Google a expiré.');
  sessionStorage.setItem('lfb.essai',Date.now());keep();Z.signIn(true);
}
function use(d){
  rooms=d.rooms.map(r=>({...r,cache:hidden.has(r.id)}));live=d.live.map(x=>valid(x,x.id)).filter(Boolean);
  if(d.old)old=d.old.map(x=>valid(x,x.id)).filter(Boolean).map(x=>({...x,id:'a_'+x.id,arch:true}));if(d.until)until=d.until;draw();
}
let turn=Promise.resolve();
const refresh=full=>turn=turn.then(async()=>{
  busy=true;gdraw();
  try{const d=await Z.load(full);seenAt=Date.now();gerr='';canW=true;use(d);msg('');if(d.old)Z.ls.set('copie',{seenAt,rooms:d.rooms,live:d.live,old:d.old.slice(-150),until:d.until})}
  catch(x){
    if(x.auth)return renew();
    gerr=x.net?'Pas de connexion internet.':x.http===403||x.http===404?'Ce compte Google n’a pas accès à la feuille du planning. Demandez à y être ajouté.':x.sync==='onglet'?'L’onglet du planning est introuvable dans la feuille.':why(x);
    if(!seenAt)canW=false;msg(gerr+(rooms.length?' Voici la dernière version connue.':''));draw();
  }finally{busy=false;gdraw()}
});
$('gs').onclick=()=>{gdraw();$('gdlg').showModal()};$('ggo').onclick=()=>refresh(true);$('gclose').onclick=()=>$('gdlg').close();
$('gout').onclick=()=>{Z.out();location.reload()};$('lgo').onclick=()=>{keep();Z.signIn()};
let idle=Date.now();for(const e of['pointerdown','keydown','wheel','touchstart'])addEventListener(e,()=>idle=Date.now(),{passive:true,capture:true});
const quiet=()=>!document.querySelector('dialog[open]')&&!drag&&!mv&&Date.now()-idle>15000;
setInterval(()=>{if(!seenAt||document.hidden||mv?.on||busy)return;if(Z.left()<300000&&quiet())return renew();if(Date.now()-seenAt>40000)refresh()},10000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&seenAt&&Date.now()-seenAt>10000)refresh()});
addEventListener('online',()=>refresh(!seenAt));

/* Installation */
const alone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let ask=null;const UA=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1),android=/Android/.test(UA),mac=/Macintosh/.test(UA)&&!ios,chrome=/Chrome\//.test(UA);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e});addEventListener('appinstalled',()=>{$('inst').hidden=$('linst').hidden=true;$('idlg').close()});
$('inst').hidden=$('linst').hidden=alone();
const setup=async()=>{
  if(ask){const a=ask;ask=null;a.prompt();return}
  const L=ios?['Ouvrez cette page dans Safari.','Touchez le bouton Partager.','Choisissez « Sur l’écran d’accueil », puis « Ajouter ».']:android?['Ouvrez cette page dans Chrome.','Touchez le menu ⋮ en haut à droite.','Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».']:mac&&!chrome?['Dans Safari, ouvrez le menu Fichier.','Choisissez « Ajouter au Dock ».','Ouvrez Planning LFB depuis le Dock.']:['Dans Chrome, cliquez sur l’icône d’installation dans la barre d’adresse.','Sinon, ouvrez le menu ⋮, puis « Caster, enregistrer et partager » et « Installer la page en tant qu’application ».'];
  $('ibody').innerHTML='<ol>'+L.map(x=>`<li>${x}</li>`).join('')+'</ol>';$('idlg').showModal();
};
$('inst').onclick=$('linst').onclick=setup;$('iclose').onclick=()=>$('idlg').close();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

/* Démarrage */
const draw=()=>{if(!drag&&!mv?.on)render()};
(async()=>{
  let form=null;try{const s=JSON.parse(sessionStorage.getItem('lfb.vue'));sessionStorage.removeItem('lfb.vue');if(s){S.view=s.view;S.day=s.day;S.q=s.q||'';$('q').value=S.q;form=s.form;if(s.clip)clip({...s.clip,end:iso(num(s.clip.start)+s.clip.n-1)})}}catch{}
  render();
  if(!Z.ready){$('lgo').hidden=true;return login('L’application n’est pas encore reliée à Google : complétez le fichier config.js.')}
  const r=Z.back(),c=Z.ls.get('copie');if(c)use(c);
  if(r==='access_denied')return login('La connexion a été annulée.');if(r==='droits')return login('L’application a besoin de l’accès à Google Sheets : cochez cette autorisation.');
  if(r&&r!=='ok')return login('Reconnectez-vous pour continuer.');
  if(Z.left()<5000)return Z.ls.get('email')?renew():login();
  await refresh(true);if(!seenAt)return;
  Z.who().then(m=>{mail=m;gdraw()}).catch(()=>{});
  if(form&&!form.ro)open(form);
})();
}
