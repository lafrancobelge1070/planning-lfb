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
/* Une réservation posée à côté compte aussi, si elle a un film et un monteur */
const suivi=b=>!!room(b.room)?.suivi,compte=b=>!suivi(b)&&(!b.annexe||!!(b.film&&b.montage));
const hit=(a,b)=>a.start<=b.end&&b.start<=a.end;
const all=()=>old.concat(live);
/* « TITRE-3 » : le numéro écrit à la main est remplacé par celui que l'application calcule */
const nu=f=>String(f||'').replace(/-\d+$/,''),man=f=>/-\d+$/.test(f||'');
const tit=d=>[nu(d.film),d.montage,d.prod].filter(Boolean).join(' / ')||d.title||'Sans titre';
const txt=b=>TX(b).replace(/-(?=\d)/g,'\u2011');
const TX=b=>b.film||b.montage||b.prod?`<b>${esc(nu(b.film)||b.montage)}</b>${[b.film&&b.montage,b.prod].filter(Boolean).map(x=>`<em>${esc(x)}</em>`).join('')}`:`<b>${esc(b.title)}</b>`;
const valid=(d,id)=>d&&/^\d{4}-\d\d-\d\d$/.test(d.start)&&/^\d{4}-\d\d-\d\d$/.test(d.end)?{...d,title:tit(d),id}:null;
const msg=t=>{$('msg').hidden=!t;$('msg').textContent=t||''};
let WEEKS=10;

function render(){
  document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.view));
  $('nav').hidden=S.view==='recherche'||S.view==='todo'||(S.view==='films'&&!!S.film);$('snav').hidden=S.view!=='recherche';
  const nt=(taches||[]).filter(t=>!t.ok).length;$('todo').innerHTML='TODO'+(nt?`<i>${nt>99?'99+':nt}</i>`:'');$('todo').setAttribute('aria-label',nt?`TODO, ${nt} à faire`:'TODO');$('todo').hidden=!rooms.length;
  $('add').hidden=!canW||!rooms.length||S.view==='todo';$('cfg').hidden=!rooms.length;
  if(document.activeElement!==$('goto'))$('goto').value=iso(S.day);
  ({planning,mois,films,jour,todo,recherche})[S.view]();
}
function planning(){
  /* Défile jusqu'à 6 mois après la dernière réservation */
  const a=mon(S.day),fin=live.reduce((q,b)=>blocks(b)?Math.max(q,num(b.end)):q,today());WEEKS=Math.min(130,Math.max(10,Math.ceil((fin+184-a)/7)));
  const n=WEEKS*7,z=a+n-1,t=today(),V=$('view');let dc='';
  $('per').textContent=fy(a)+' au '+fy(z);
  const vis=rooms.filter(r=>!r.cache),A=iso(a),Z=iso(z);
  /* Une colonne s'élargit quand plusieurs personnes y sont en même temps */
  const larg=r=>{const E=[];all().filter(b=>b.room===r.id&&b.start<=Z&&b.end>=A).sort((x,y)=>x.start<y.start?-1:1).forEach(b=>{let l=E.findIndex(e=>e<b.start);if(l<0)l=E.length;E[l]=b.end});return r.suivi?Math.max(160,E.length*88):E.length>1?176:118};
  let h=`<div class="g" style="min-width:${104+vis.reduce((s,r)=>s+larg(r),0)}px;grid-template-columns:104px ${vis.map(r=>`minmax(${larg(r)}px,1fr)`).join(' ')};grid-template-rows:44px"><div class="h corner" style="grid-area:1/1"></div>`;
  vis.forEach((r,i)=>h+=`<div class="h ${r.suivi?'s':''}" style="grid-area:1/${i+2}">${esc(r.name)}</div>`);
  for(let i=0;i<n;i++){const d=a+i,w=wd(d),k=(w>4?' we':'')+(w?'':' mo')+(d===t?' now':'');
    h+=`<div class="r${k}" style="grid-row:${i+2}"></div>`;dc+=`<div class="d${k}">${fd(d)}</div>`}
  h+=`<div class="dc" style="grid-area:2/1/${n+2}/2">${dc}</div>`;
  vis.forEach((r,i)=>{
    h+=`<div class="c" data-r="${esc(r.id)}" style="grid-area:2/${i+2}/${n+2}/${i+3}"></div>`;
    const L=all().filter(b=>b.room===r.id&&b.start<=Z&&b.end>=A).sort((x,y)=>x.start<y.start?-1:1);
    const ends=[];L.forEach(b=>{let l=ends.findIndex(e=>e<b.start);if(l<0)l=ends.length;ends[l]=b.end;b._l=l});
    L.forEach(b=>{const m=L.filter(o=>hit(o,b)).reduce((x,o)=>Math.max(x,o._l+1),1),s=Math.max(num(b.start),a)-a,e=Math.min(num(b.end),z)-a;
      h+=`<button class="b ${b.option?'o':''} ${s===e?'one':''} ${canW&&!b.arch?'mvb':''} ${wk(b)&&s===e?'nw':''}" data-b="${esc(b.id)}" title="${esc([b.title,span(b),wt(b)].filter(Boolean).join(' · '))}" style="grid-area:${s+2}/${i+2}/${e+3}/${i+3};${paint(b)};${m>1?`width:calc(${100/m}% - 4px);margin-left:calc(${100*b._l/m}% + 2px)`:''}">${wk(b)?`<u>${wk(b).n}</u>`:''}<span>${b.option?'<i>Option</i> ':''}${txt(b)}</span></button>`});
  });
  const k=S.view+a,x=V.scrollLeft,y=V.scrollTop;V.innerHTML=h+'</div>';
  if(lastPlan===k){V.scrollLeft=x;V.scrollTop=y}else{V.scrollTop=0;V.scrollLeft=x}
  lastPlan=k;coin();
}
/* Mois affiché dans le coin pendant le défilement */
const fco=F({month:'short',year:'numeric'}),coin=()=>{const c=document.querySelector('.corner');if(c)c.textContent=fco(mon(S.day)+Math.min(WEEKS*7-1,Math.floor($('view').scrollTop/34)))};
$('view').addEventListener('scroll',coin,{passive:true});
/* Frise de trois mois : une ligne par salle ou par film */
const first=n=>{const d=new Date(n*864e5);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)/864e5},addM=(n,k)=>{const d=new Date(n*864e5);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+k,1)/864e5};
const fmo=F({month:'long',year:'numeric'});
let G3={a:0,n:0};
function frise(rows,lw,label,vide,bh=28,z=addM(first(S.day),3)-1){
  const a=first(S.day),n=z-a+1,t=today(),V=$('view'),small=innerWidth<700,pc=d=>100*(d-a)/n;G3={a,n};
  $('per').textContent=fmo(a)+' à '+fmo(z);
  let bg='',hd='';
  for(let d=a;d<=z;d++){const w=wd(d);if(w===5||(d===a&&w===6))bg+=`<div class="gw" style="left:${pc(d)}%;width:${100*Math.min(w===6?1:2,z-d+1)/n}%"></div>`;if(!w)hd+=`<span style="left:${pc(d)}%">${new Date(d*864e5).getUTCDate()}</span>`}
  for(let k=0,d=a;d<=z;d=addM(a,++k)){hd+=`<b style="left:${pc(d)}%">${fmo(d)}</b>`;if(k)bg+=`<div class="gm" style="left:${pc(d)}%"></div>`}
  if(t>=a&&t<=z)bg+=`<div class="gn" style="left:${pc(t)}%;width:${100/n}%"></div>`;
  const A=iso(a),Z=iso(z);
  const h=rows.map(r=>{
    const L=r.items.filter(b=>b.start<=Z&&b.end>=A).sort((x,y)=>x.start<y.start?-1:1),ends=[];
    const bars=L.map(b=>{let l=ends.findIndex(e=>e<b.start);if(l<0)l=ends.length;ends[l]=b.end;const s=Math.max(num(b.start),a),e=Math.min(num(b.end),z);
      return `<button class="gb ${b.option?'o':''}" data-b="${esc(b.id)}" title="${esc(b.title+' · '+rname(b.room)+' · '+span(b)+(b.option?' · option':'')+(wt(b)?' · '+wt(b):''))}" style="left:calc(${pc(s)}% + 1px);width:calc(${100*(e-s+1)/n}% - 2px);top:${8+l*(bh+3)}px;height:${bh}px;${paint(b)}">${wk(b)?`<u>${wk(b).n}</u>`:''}${label(b)}</button>`}).join('');
    return `<div class="gr ${r.s?'s':''}">${r.head}<div class="gc" data-row="${esc(r.id)}" style="min-height:${Math.max(1,ends.length)*(bh+3)+13}px">${bg}${bars}</div></div>`}).join('');
  const k=S.view+a+(rows.length?'':'-'),x=V.scrollLeft,y=V.scrollTop;
  V.innerHTML=`<div class="gt" style="--lw:${lw}px;--gw:${lw+n*(small?15:12)}px"><div class="gh"><div class="gl" style="z-index:7"></div><div style="flex:1;position:relative">${hd}</div></div>${h}</div>${rows.length?'':`<p style="padding:0 16px">${vide}</p>`}`;
  if(lastPlan===k){V.scrollLeft=x;V.scrollTop=y}else{V.scrollTop=0;const c=V.querySelector('.gt').scrollWidth-lw;V.scrollLeft=t>=a&&t<=z?Math.max(0,c*(t-a-4)/n):0}
  lastPlan=k;
}
function mois(){
  const m=all();
  frise(rooms.filter(r=>!r.cache).map(r=>({id:r.id,s:r.suivi,items:m.filter(b=>b.room===r.id),head:`<div class="gl">${esc(r.name)}</div>`})),innerWidth<700?100:118,b=>esc([nu(b.film)||b.montage||b.title,b.film&&b.montage].filter(Boolean).join(' · ')),'Aucune salle à afficher.');
}
function parFilm(){
  const L=all().filter(compte),nom=b=>b.film||(b.montage?'Sans film : '+b.montage:b.title),base=nu;
  const M=new Map();
  for(const b of L){const x=nom(b),id=norm(base(x));if(!M.has(id))M.set(id,{id,name:base(x),items:[]});M.get(id).items.push(b)}
  return M;
}
const cort=b=>rname(b.room).replace(/^(Salle)\s+0?/i,'$1 ').replace('STPL Maroc','STPL');
function films(){
  const M=parFilm();if(S.film&&M.has(S.film))return fiche(M.get(S.film));S.film=null;
  /* Défile vers la droite jusqu'à 3 semaines après la dernière réservation */
  const a0=first(S.day),z0=Math.min(a0+1100,live.reduce((q,b)=>blocks(b)?Math.max(q,num(b.end)+21):q,addM(a0,3)-1)),a=iso(a0),z=iso(z0);
  const R=[...M.values()].map(f=>({f,L:f.items.filter(b=>b.start<=z&&b.end>=a)})).filter(x=>x.L.length).map(x=>({...x,d:x.L.reduce((q,b)=>q+(p=>p?len(p):0)(b.start>=a&&b.end<=z?b:{...b,start:b.start<a?a:b.start,end:b.end>z?z:b.end}),0),min:x.L.reduce((q,b)=>b.start<q?b.start:q,'9')})).sort((x,y)=>x.min<y.min?-1:x.min>y.min?1:x.f.name.localeCompare(y.f.name,'fr'));
  frise(R.map(({f,d,L})=>({id:f.id,items:f.items,head:`<button class="gl" data-film="${esc(f.id)}">${esc(f.name)}<small>${d} jour${d>1?'s':''}</small></button>`})),innerWidth<700?112:170,b=>`${esc(b.montage||'')}<br>${esc(cort(b))}`,'Aucun film sur cette période.',42,z0);
}
function fiche(f){
  lastPlan='';const T=iso(today()),L=f.items.slice().sort((x,y)=>x.start<y.start?-1:1),up=L.filter(b=>b.end>=T),pa=L.filter(b=>b.end<T).reverse(),J=l=>l.reduce((q,b)=>q+len(b),0),j=n=>n+(n>1?' jours':' jour');
  const par=k=>{const o={};L.forEach(b=>{const x=k(b)||'Non précisé';o[x]=(o[x]||0)+len(b)});return Object.entries(o).sort((x,y)=>y[1]-x[1]).map(([x,n])=>`<p><span>${esc(x)}</span><b>${j(n)}</b></p>`).join('')};
  const pr=[...new Set(L.map(b=>b.prod).filter(Boolean))],ul=(t,l)=>l.length?`<h2>${t} (${j(J(l))})</h2>`+l.slice(0,200).map(b=>card(b,1)).join(''):'';
  $('view').innerHTML=`<div class="list" style="max-width:900px"><div class="fic"><button data-film="">‹ Tous les films</button></div><div class="fic"><i style="${paint(L[L.length-1])}"></i><h2>${esc(f.name)}</h2></div><p style="margin:8px 0 0">${pr.length?'Production : '+esc(pr.join(', '))+'. ':''}${j(J(L))} de salle au total, du ${fy(num(L[0].start))} au ${fy(Math.max(...L.map(b=>num(b.end))))}.</p>
  <div class="tot"><div><h2>Par personne au montage</h2>${par(b=>b.montage)}</div><div><h2>Par salle</h2>${par(b=>rname(b.room))}</div></div>${ul('En cours et à venir',up)}${ul('Passées',pa)}</div>`;
}
/* Numéro de semaine : un compteur par film et par monteur. Seules les semaines réservées comptent.
   Une réservation à deux monteurs compte pour chacun. Le compteur repart à 1 après 6 mois sans réservation. */
const mots=t=>norm(t).split(/[^a-z0-9]+/).filter(Boolean).sort().join(' '),gens=b=>String(b.montage||'').split(/\s*(?:[\/,&+]|\bet\b)\s*/).filter(Boolean);
function compter(list){
  const G=new Map(),M=new Map();
  for(const b of list){if(!compte(b))continue;const P=b.film||b.montage?gens(b):[],F=b.film||b.montage?nu(b.film):b.title;
    for(const p of P.length?P:['']){const k=mots(F+' '+p);if(!G.has(k))G.set(k,{p,L:[]});const g=G.get(k);g.p||=p;g.L.push(b)}}
  for(const {p,L} of G.values()){
    const W=[...new Set(L.flatMap(b=>{const o=[];for(let w=mon(num(b.start));w<=num(b.end);w+=7)o.push(w);return o}))].sort((x,y)=>x-y),S=[],at=new Map();
    for(const w of W){const l=S[S.length-1];if(l&&w-l[l.length-1]<=183)l.push(w);else S.push([w])}
    for(const l of S)l.forEach((w,i)=>at.set(w,[i+1,l.length]));
    for(const b of L){const x=at.get(mon(num(b.start))),y=at.get(mon(num(b.end)));if(!M.has(b.id))M.set(b.id,[]);M.get(b.id).push({p:p||'',a:x[0],n:x[0]===y[0]?''+x[0]:x[0]+'-'+y[0],t:x[1]})}
  }
  return M;
}
let wkM=new Map(),wkL,wkO,wkR;
function semaines(){if(wkL!==live||wkO!==old||wkR!==rooms){wkL=live;wkO=old;wkR=rooms;wkM=compter(all())}return wkM}
const wk=b=>{const L=semaines().get(b.id);if(!L||!(b.film&&b.montage||L.some(x=>x.t>1)))return null;return{n:[...new Set(L.map(x=>x.n))].join('/'),L}};
const wt=b=>{const w=wk(b);return w?w.L.map(x=>`semaine ${x.n} sur ${x.t}${x.p?' pour '+x.p:''}`).join(', '):''};
/* À l'enregistrement, un titre numéroté reçoit le numéro calculé, pour que la feuille Google soit juste aussi */
function renum(it){
  if(!it.some(i=>man(i.data.film)))return it;const ids=new Set(it.map(i=>i.id)),M=compter([...all().filter(b=>!ids.has(b.id)),...it.map(i=>({...i.data,id:i.id}))]);
  for(const i of it){const x=M.get(i.id);if(man(i.data.film)&&x)i.data={...i.data,film:nu(i.data.film)+'-'+x[0].a}}
  return it;
}
const card=(b,w)=>`<button class="card ${b.option?'o':''}" data-b="${esc(b.id)}" style="${paint(b)}">${b.option?'<i>Option</i> ':''}${txt(b)}<small>${w?esc(rname(b.room))+' · ':''}${span(b)}${w?' '+b.end.slice(0,4):''}${wt(b)?' · '+wt(b):''}</small>${b.note?`<small>${esc(b.note)}</small>`:''}</button>`;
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
      h+=`<div class="row"><b>${esc(r.name)}</b><div>${L.map(b=>card(b)).join('')}${f&&(!s||L.length<3)?(canW?`<button class="free" data-new="${esc(r.id)}">${s?'Ajouter':S.clip?'Libre, coller':'Libre, réserver'}</button>`:'<span>Libre</span>'):''}</div></div>`}
  }
  $('view').innerHTML=h+'</div>';
}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function recherche(){
  lastPlan='';const w=norm(S.q).split(/\s+/).filter(Boolean),T=iso(today());
  const L=all().filter(b=>w.length?w.every(x=>norm(b.title+' '+b.note+' '+rname(b.room)).includes(x)):b.end>=T).sort((x,y)=>x.start<y.start?-1:1);
  const up=L.filter(b=>b.end>=T),pa=L.filter(b=>b.end<T).reverse(),days=L.filter(compte).reduce((s,b)=>s+num(b.end)-num(b.start)+1,0);
  const ul=(t,l)=>l.length?`<h2>${t} (${l.length})</h2>`+l.slice(0,150).map(b=>card(b,1)).join('')+(l.length>150?'<p>Affinez la recherche pour voir la suite.</p>':''):'';
  $('view').innerHTML=`<div class="list">${w.length?`<h2>${L.length} résultat${L.length>1?'s':''}, ${days} jour${days>1?'s':''} de salle au total</h2>`:''}${ul('En cours et à venir',up)}${ul('Passées',pa)}${L.length?'':'<p>Aucune réservation ne correspond.</p>'}</div>`;
}

/* Formulaire */
const FI=['film','montage','prod','room','start','end','option','annexe','rep','note','weekend'];
function open(b,ro){
  if(b.weekend===undefined)b={...b,weekend:hasWE(b)};
  S.form={...b,ro:!!ro};const n=!b.id;
  $('dt').textContent=n?'Réserver une salle':ro?'Réservation':'Modifier la réservation';
  $('f-room').innerHTML=rooms.filter(r=>!r.cache||r.id===b.room).map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('');
  $('f-rep').innerHTML=Array.from({length:26},(_,i)=>`<option value="${i+1}">${i?`${i+1} semaines d'affilée`:'Non'}</option>`).join('');
  for(const k of ['film','montage','prod'])$('k-'+k).innerHTML=[...new Set(live.filter(x=>blocks(x)).map(x=>k==='film'?nu(x.film):x[k]).filter(Boolean))].sort((x,y)=>x.localeCompare(y,'fr')).map(x=>`<option value="${esc(x)}">`).join('');
  if(ro&&b.title&&!b.film&&!b.montage)b={...b,film:b.title};
  FI.forEach(k=>{const e=$('f-'+k);if(e.type==='checkbox')e.checked=!!b[k];else e.value=b[k]??(k==='rep'?'1':'');e.disabled=!!ro});
  $('rep').hidden=!n;$('del').hidden=n||ro;$('copy').hidden=n||!canW;const jr=n||ro?null:Math.min(num(b.end),Math.max(num(b.start),S.at??num(b.start)));$('plus').hidden=jr===null;if(jr!==null){$('plus').textContent='Ajouter autre chose : '+rname(b.room)+', '+fd(jr);$('plus').onclick=()=>open(fresh(b.room,jr))}$('ok').hidden=!!ro;$('err').hidden=true;$('sw').parentElement.hidden=!!ro;sw();kind();
  if(!$('dlg').open)$('dlg').showModal();
}
function kind(){const s=suivi(S.form);$('lf').textContent=s?'Intitulé':'Film';document.querySelectorAll('.m').forEach(e=>e.hidden=s);$('f-wi').hidden=$('f-weekend').parentElement.hidden=s||S.form.annexe||S.form.ro}
function sw(){const c=hex(S.form.color);$('sw').innerHTML=[...new Set([c,...PAL])].map(x=>`<button type="button" data-c="${x}" aria-label="Couleur ${x}" aria-pressed="${x===c}" style="background:${x}"></button>`).join('')}
const fresh=(r,s,e)=>({film:'',montage:'',prod:'',room:r||rooms.find(x=>!x.cache)?.id,start:iso(s),end:iso(e??s),color:'#d5d8dd',option:false,annexe:false,note:'',rep:'1',weekend:we(s)||we(e??s)});
$('fm').addEventListener('input',e=>{
  const k=e.target.id.slice(2),v=e.target.type==='checkbox'?e.target.checked:e.target.value;S.form[k]=v;$('err').hidden=true;
  if(k==='room'||k==='annexe')kind();
  if(k==='film'&&v){const m=live.slice().reverse().find(x=>norm(nu(x.film))===norm(nu(v)));if(m){if(!S.form.picked){S.form.color=m.color;sw()}if(m.prod&&!S.form.prod){S.form.prod=m.prod;$('f-prod').value=m.prod}}}
  if(k==='start'&&v&&(!S.form.end||S.form.end<v)){S.form.end=v;$('f-end').value=v}
});
$('sw').onclick=e=>{const c=e.target.dataset.c;if(c){S.form.color=c;S.form.picked=true;sw()}};
const fail=(h)=>{$('err').innerHTML=h;$('err').hidden=false;$('err').scrollIntoView({block:'nearest'})};
const body=f=>{const c=k=>(f[k]||'').trim(),s=suivi(f),d={film:c('film'),montage:s?'':c('montage'),prod:s?'':c('prod')};return {...d,title:[d.film,d.montage,d.prod].filter(Boolean).join(' / '),room:f.room,start:f.start,end:f.end,color:hex(f.color),option:!!f.option,note:(f.note||'').trim(),...(f.annexe?{annexe:true}:{})}};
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
  const o=f.id&&live.find(b=>b.id===f.id),same=o&&o.start===d.start&&o.end===d.end&&o.room===d.room&&blocks(o)===blocks(d)&&!!f.weekend===hasWE(o);
  const items=(same?[d]:Array.from({length:N},(_,i)=>parts({...d,start:iso(num(d.start)+7*i),end:iso(num(d.end)+7*i)},f.weekend)).flat()).map((x,i)=>({id:i||!f.id?nid():f.id,data:x}));
  const was=f.id&&live.find(b=>b.id===f.id);$('ok').disabled=true;
  try{
    renum(items);await store(items);$('dlg').close();
    toast(f.id?'Réservation modifiée':items.length>1?items.length+' réservations ajoutées, hors week-end':'Réservation ajoutée',back(items,was));
  }catch(x){
    if(x.conflict){
      const lib=rooms.filter(r=>!r.cache&&!r.suivi&&r.id!==d.room&&!all().some(b=>b.id!==f.id&&b.room===r.id&&blocks(b)&&items.some(i=>hit(i.data,b))));
      fail(`<b>${esc(rname(d.room))} est déjà prise :</b><br>${x.conflict.slice(0,4).map(b=>esc(b.title)+(b.option?' (option)':'')+', '+span(b)).join('<br>')}<br>${coupe(items,x.conflict)?'<button type="button" data-act="couper">Insérer au milieu</button>':''}<button type="button" data-act="cote">Placer à côté</button><br><small>${coupe(items,x.conflict)?'Insérer coupe la réservation existante autour de la nouvelle. ':''}Placer à côté garde les deux en même temps.</small>${lib.length?'<br>Libres sur ces dates :<br>'+lib.map(r=>`<button type="button" data-room="${esc(r.id)}">${esc(r.name)}</button>`).join(''):'<br>Aucune autre salle n’est libre sur ces dates.'}`);
    }else{fail(why(x));oops(x)}
  }
  $('ok').disabled=false;
};
/* Salle déjà prise : couper la réservation existante autour de la nouvelle, ou mettre les deux côte à côte */
let attente=null;
function coupe(items,conf){
  attente={items,was:S.form.id&&live.find(b=>b.id===S.form.id)};const X=conf.map(c=>live.find(b=>b.id===c.id));if(X.some(x=>!x))return false;
  const N=items.filter(i=>blocks(i.data)),pris=d=>N.some(i=>num(i.data.start)<=d&&d<=num(i.data.end)),out=[];
  for(const x of X){const o=[];for(let d=num(x.start);d<=num(x.end);d++){if(pris(d))continue;const l=o[o.length-1];if(l&&l[1]===d-1)l[1]=d;else o.push([d,d])}
    if(!o.length)return false;out.push({x,segs:o.map(([s,e],i)=>({id:i?nid():x.id,data:{...body(x),start:iso(s),end:iso(e)}}))})}
  attente.out=out;return true;
}
async function resoudre(mode){
  const {items,was,out}=attente,bt=[...$('err').querySelectorAll('button')];bt.forEach(b=>b.disabled=true);
  try{
    if(mode==='cote'){const it=items.map(i=>({id:i.id,data:{...i.data,annexe:true}}));await store(it);$('dlg').close();toast('Ajoutée à côté',back(it,was))}
    else{
      const segs=out.flatMap(o=>o.segs);await store([...segs,...items]);$('dlg').close();
      toast('Insérée au milieu',async()=>{
        const plus=out.flatMap(o=>o.segs.slice(1)),neufs=was?items.slice(1):items;await wipe([...plus,...neufs].map(i=>i.id));
        await store([...out.map(o=>({id:o.segs[0].id,data:body(o.x)})),...(was?[{id:items[0].id,data:body(was)}]:[])]);
      });
    }
  }catch(x){fail(x.conflict?'La salle vient de changer. Fermez et recommencez.':why(x));oops(x)}
}
$('err').onclick=e=>{const a=e.target.dataset.act;if(a)return resoudre(a);const r=e.target.dataset.room;if(r){S.form.room=r;$('f-room').value=r;kind();$('err').hidden=true}};
$('del').onclick=async()=>{const b=live.find(x=>x.id===S.form.id);if(!b)return $('dlg').close();
  $('del').disabled=true;try{await wipe([b.id]);$('dlg').close();toast('Réservation supprimée',()=>store([{id:'neuf',data:body(b)}]))}catch(x){fail(why(x));oops(x)}$('del').disabled=false};
$('cancel').onclick=()=>$('dlg').close();$('dlg').addEventListener('close',()=>S.form=null);
let tt;function toast(t,undo){const T=$('toast'),b=T.lastElementChild;T.firstElementChild.textContent=t;T.hidden=false;b.hidden=!undo;clearTimeout(tt);tt=setTimeout(()=>T.hidden=true,8000);
  b.onclick=async()=>{T.hidden=true;try{await undo();toast('Annulé')}catch(x){toast(x.conflict?'Impossible d’annuler : le créneau a été repris.':why(x))}}}

/* Une longue période saute les week-ends, sauf si on demande de les inclure */
const we=d=>wd(d)>4,len=b=>num(b.end)-num(b.start)+1;
const hasWE=b=>{for(let d=num(b.start);d<=num(b.end);d++)if(we(d))return true;return false};
function parts(b,avec){
  if(avec||!blocks(b))return[b];const o=[];
  for(let d=num(b.start);d<=num(b.end);d++){if(we(d))continue;const l=o[o.length-1];if(l&&num(l.end)===d-1)l.end=iso(d);else o.push({...b,start:iso(d),end:iso(d)})}
  return o.length?o:[b];
}
/* Pose n jours à partir de s. Un ou deux jours posés sur un week-end y restent */
function place(b,s,n,avec){
  if(avec||!blocks(b)||(we(s)&&n<=2))return[{...b,start:iso(s),end:iso(s+n-1)}];while(we(s))s++;
  let e=s;for(let k=1;k<n;){e++;if(!we(e))k++}return parts({...b,start:iso(s),end:iso(e)});
}
const back=(it,was)=>was?async()=>{if(it.length>1)await wipe(it.slice(1).map(i=>i.id));await store([{id:it[0].id,data:body(was)}])}:()=>wipe(it.map(i=>i.id));

/* Copier et coller : la copie garde le film, le montage, la production, la couleur, la note et la durée */
function clip(b){
  S.clip=b?{...body(b),n:b.n||len(b),w:b.w??hasWE(b)}:null;$('clip').hidden=!b;if(S.view==='jour')render();
  if(b)$('clip').firstElementChild.textContent=`Copié : ${b.title} (${S.clip.n>1?S.clip.n+' jours':'1 jour'}). ${matchMedia('(hover:hover)').matches?'Cliquez sur':'Touchez'} une case libre pour coller.`;
}
$('clip').lastElementChild.onclick=()=>clip(null);
$('copy').onclick=()=>{const b=all().find(x=>x.id===S.form?.id);$('dlg').close();if(!b)return;clip(b);if(S.view==='recherche'||S.view==='films'||S.view==='todo'){S.film=null;S.view=innerWidth<700?'jour':'planning';render()}};
function paste(r,d){
  const {n,w,...c}=S.clip,P=place({...c,room:r},d,n,w),to={...P[0],end:P[P.length-1].end};
  if(!!room(r)?.suivi!==!!room(c.room)?.suivi)return toast('Cette copie ne peut pas être collée dans cette colonne.');
  const o=blocks(to)&&all().find(b=>b.room===r&&blocks(b)&&P.some(p=>hit(b,p)));
  if(o)return toast(`${rname(r)} est déjà prise : ${o.title}, ${span(o)}`);
  const it=renum(P.map(p=>({id:nid(),data:body(p)})));toast('Collage…');
  queue=queue.then(()=>store(it)).then(()=>toast(`Collé : ${rname(r)}, ${span(to)}${P.length>1?', hors week-end':''}`,back(it)),x=>{toast(x.conflict?`${rname(r)} vient d’être prise : ${x.conflict[0].title}`:why(x));oops(x)});
}
const neuf=(r,s,e=s)=>S.clip?paste(r,s):open(fresh(r,s,e));
let over=null;
addEventListener('pointermove',e=>{over=e.target.closest?.('.c')?{c:e.target.closest('.c'),y:e.clientY}:null},{passive:true});
addEventListener('keydown',e=>{
  if(!canW||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))return;
  if(e.key==='Escape'&&S.clip&&!mv?.on)return clip(null);
  if(!(e.metaKey||e.ctrlKey)||e.shiftKey||e.altKey)return;const k=e.key.toLowerCase();
  if(k==='c'&&!String(getSelection())){const el=document.querySelector('[data-b]:hover')||document.activeElement?.closest('[data-b]'),b=el&&all().find(x=>x.id===el.dataset.b);if(b){e.preventDefault();clip(b)}}
  if(k==='v'&&S.clip&&over?.c.isConnected){e.preventDefault();paste(over.c.dataset.r,mon(S.day)+at(over.c,over.y))}
});

/* À faire : les tâches vivent dans l'onglet « À FAIRE » de la feuille Google (personne, tâche, échéance, fait) */
let taches=null,equipe=[],terr='',tsid=0,trows=0,tq=Promise.resolve(),tedit=null;S.td={};
const ONG="'À FAIRE'";
async function lireT(){
  const r=await brut('get',[ONG+'!A2:G'],['sheets.properties.sheetId','sheets.properties.gridProperties.rowCount','sheets.data.startRow','sheets.data.rowData.values.effectiveValue']),sh=r.sheets[0],o=[],eq=[];
  tsid=sh.properties.sheetId;trows=sh.properties.gridProperties.rowCount;
  (sh.data[0].rowData||[]).forEach((x,i)=>{const v=(x.values||[]).map(c=>c?.effectiveValue||{}),t=k=>String(v[k]?.stringValue??v[k]?.numberValue??'').trim();
    if(t(6))eq.push(t(6));if(t(1))o.push({y:i+1,qui:t(0),texte:t(1),date:v[2]?.numberValue?iso(Math.floor(v[2].numberValue)-25569):'',ok:!!v[3]?.boolValue,id:t(4)||'l'+(i+1)})});
  for(const t of o){const e=eq.find(n=>norm(n)===norm(t.qui));if(e)t.qui=e;else{t.qui=t.qui||'Sans personne';if(!eq.includes(t.qui))eq.push(t.qui)}}
  return{o,eq};
}
const chargeT=()=>tq=tq.then(async()=>{try{const{o,eq}=await lireT();taches=o;equipe=eq;terr=''}catch(x){if(x?.auth)return oops(x);terr=x?.sans?'Reliez d’abord la feuille Google avec le bouton en haut de la page : la liste y est enregistrée.':'La liste n’a pas pu être lue. Vérifiez que l’onglet « À FAIRE » existe dans la feuille Google.'}draw()});
const ligne=t=>({values:[{userEnteredValue:{stringValue:t.qui}},{userEnteredValue:{stringValue:t.texte}},t.date?{userEnteredValue:{numberValue:num(t.date)+25569}}:{},{userEnteredValue:{boolValue:!!t.ok}},{userEnteredValue:{stringValue:/^l\d/.test(t.id)?nidT():t.id}}]});
const nidT=()=>'t'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
/* Relit l'onglet avant d'écrire, pour retrouver la bonne ligne même si quelqu'un en a ajouté ou supprimé */
function ecrireT(quoi,t,avant){
  const old=taches;taches=quoi==='add'?[...taches,t]:quoi==='del'?taches.filter(x=>x.id!==t.id):taches.map(x=>x.id===t.id?t:x);draw();
  return tq=tq.then(async()=>{
    try{
      const {o}=await lireT(),req=[];let y;
      if(quoi==='add'){y=Math.max(0,...o.map(x=>x.y))+1;if(y>=trows)req.push({appendDimension:{sheetId:tsid,dimension:'ROWS',length:50}})}
      else{const x=o.find(x=>x.id===t.id&&!/^l\d/.test(t.id))||o.filter(x=>x.texte===avant.texte&&x.qui===avant.qui).sort((p,q)=>Math.abs(p.y-avant.y)-Math.abs(q.y-avant.y))[0];if(!x)throw{perdu:true};y=x.y}
      req.push(quoi==='del'?{updateCells:{range:{sheetId:tsid,startRowIndex:y,endRowIndex:y+1,startColumnIndex:0,endColumnIndex:5},rows:[],fields:'userEnteredValue'}}:{updateCells:{start:{sheetId:tsid,rowIndex:y,columnIndex:0},rows:[ligne(t)],fields:'userEnteredValue'}});
      await brut('update',req);const n=await lireT();taches=n.o;equipe=n.eq;
    }catch(x){taches=old;toast(x?.perdu?'Cette tâche vient d’être modifiée ailleurs. La liste a été relue.':x?.sans?'Reliez d’abord la feuille Google.':why(x));oops(x);if(x?.perdu)chargeT()}
    draw();
  });
}
function todo(){
  lastPlan='';const V=$('view'),T=iso(today());
  if(!taches)return V.innerHTML=`<p style="padding:16px">${esc(terr||'Chargement de la liste…')}</p>`;
  const f=document.activeElement,fi=f?.id?.startsWith('ta-')?[f.id,f.selectionStart]:null,det=[...V.querySelectorAll('details[open]')].map(d=>d.id),y=V.scrollTop;
  const li=t=>`<div class="ta ${t.ok?'ok':''}"><label><input type="checkbox" data-t="${esc(t.id)}" aria-label="Fait : ${esc(t.texte)}" ${t.ok?'checked':''} ${canW?'':'disabled'}></label><button data-te="${esc(t.id)}">${esc(t.texte)}${t.date?`<small class="${!t.ok&&t.date<T?'late':''}">${!t.ok&&t.date<T?'En retard, ':'Pour le '}${fd(num(t.date))}</small>`:''}</button></div>`;
  V.innerHTML=(terr?`<p style="padding:16px 16px 0;margin:0">${esc(terr)}</p>`:'')+`<div class="td">${equipe.map((n,i)=>{const L=taches.filter(t=>t.qui===n),A=L.filter(t=>!t.ok).sort((a,b)=>(a.date||'9')<(b.date||'9')?-1:(a.date||'9')>(b.date||'9')?1:a.y-b.y),K=L.filter(t=>t.ok);
    return `<section><h2>${esc(n)}<small>${A.length?A.length+' à faire':'Rien à faire'}</small></h2>${canW?`<form data-q="${esc(n)}"><input id="ta-${i}" maxlength="500" placeholder="Nouvelle tâche" aria-label="Nouvelle tâche pour ${esc(n)}" value="${esc(S.td[n]||'')}" autocomplete="off"><button aria-label="Ajouter">+</button></form>`:''}${A.map(li).join('')}${K.length?`<details id="td-${i}" ${det.includes('td-'+i)?'open':''}><summary>Faites (${K.length})</summary>${K.map(li).join('')}</details>`:''}</section>`}).join('')}</div>`;
  V.scrollTop=y;if(fi){const e=$(fi[0]);e?.focus();e?.setSelectionRange(fi[1],fi[1])}
}
$('view').addEventListener('input',e=>{const n=e.target.closest('[data-q]')?.dataset.q;if(n!==undefined)S.td[n]=e.target.value});
$('view').addEventListener('submit',e=>{const n=e.target.dataset.q;if(n===undefined)return;e.preventDefault();const x=(S.td[n]||'').trim();if(!x)return;S.td[n]='';ecrireT('add',{id:nidT(),y:1e6,qui:n,texte:x,date:'',ok:false})});
$('view').addEventListener('change',e=>{const t=taches?.find(x=>x.id===e.target.dataset.t);if(t){const n={...t,ok:e.target.checked};ecrireT('maj',n,t);toast(n.ok?'Tâche faite':'Tâche à refaire',()=>{const c=taches.find(x=>x.texte===t.texte&&x.qui===t.qui&&x.ok===n.ok);return c&&ecrireT('maj',{...c,ok:t.ok},c)})}});
$('view').addEventListener('click',e=>{const t=canW&&taches?.find(x=>x.id===e.target.closest('[data-te]')?.dataset.te);if(!t)return;tedit=t;$('t-texte').value=t.texte;$('t-qui').innerHTML=equipe.map(n=>`<option ${n===t.qui?'selected':''}>${esc(n)}</option>`).join('');$('t-date').value=t.date;$('tdlg').showModal()});
$('tform').onsubmit=e=>{e.preventDefault();const x=$('t-texte').value.trim();if(!x)return;$('tdlg').close();ecrireT('maj',{...tedit,texte:x,qui:$('t-qui').value,date:$('t-date').value},tedit)};
$('t-close').onclick=()=>$('tdlg').close();
$('t-del').onclick=()=>{const t=tedit;$('tdlg').close();ecrireT('del',t,t);toast('Tâche supprimée',()=>ecrireT('add',{...t,id:nidT(),y:1e6}))};

/* Réglages */
$('cfg').onclick=()=>{$('rooms').innerHTML=rooms.map((r,i)=>`<div class="rm"><label><input type="checkbox" id="rv-${i}" data-i="${i}" ${r.cache?'':'checked'}>${esc(r.name)}</label></div>`).join('');$('cdlg').showModal()};
$('rooms').oninput=e=>{const r=rooms[e.target.dataset.i];r.cache=!e.target.checked;hidden[r.cache?'add':'delete'](r.id);Z.ls.set('masquees',[...hidden]);render()};
$('cclose').onclick=()=>$('cdlg').close();
$('csv').onclick=()=>{const q=s=>{s=String(s??'');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
  const data='\ufeff'+[['Salle','Du','Au','Film','Montage','Production','Option','Note'],...all().sort((a,b)=>a.start<b.start?-1:1).map(b=>[rname(b.room),b.start,b.end,b.film,b.montage,b.prod,b.option?'oui':'',b.note])].map(r=>r.map(q).join(';')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv'}));a.download='Planning LFB.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};

/* Navigation */
document.querySelector('.tabs').onclick=$('todo').onclick=e=>{const v=e.target.closest('[data-v]')?.dataset.v;if(v){S.view=v;S.film=null;render();$('view').scrollTop=0;if(v==='todo')chargeT();if(v==='recherche')$('q').focus()}};
const go=n=>{if(Number.isFinite(n)){S.day=n;render()}};
const pas=k=>go(S.view==='mois'||S.view==='films'?addM(S.day,3*k):S.day+k*(S.view==='jour'?7:28));$('prev').onclick=()=>pas(-1);$('next').onclick=()=>pas(1);$('now').onclick=()=>{lastPlan='';go(today())};
$('goto').onchange=e=>{if(e.target.value){lastPlan='';go(num(e.target.value))}};
$('q').oninput=e=>{S.q=e.target.value;recherche()};
$('add').onclick=()=>{let d=S.day;if(S.view!=='jour')while(we(d))d++;open(fresh(null,d))};
const show=(id,d)=>{S.at=d;const b=all().find(x=>x.id===id);if(b)open(b,!canW||b.arch)};
$('view').onclick=e=>{if(noclick){noclick=false;return}const t=e.target.closest('[data-b],[data-d],[data-new],[data-film],.gc');if(!t)return;
  if(t.dataset.film!==undefined){S.film=t.dataset.film||null;lastPlan='';render();$('view').scrollTop=0;return}
  if(t.classList.contains('gc')){
    if(!canW)return;const r=t.getBoundingClientRect(),d=G3.a+Math.max(0,Math.min(G3.n-1,Math.floor((e.clientX-r.left)/r.width*G3.n))),id=t.dataset.row;
    if(S.view==='mois')return neuf(id,d);
    const f=parFilm().get(id),l=f?.items.slice().sort((x,y)=>x.start<y.start?1:-1)[0];
    return open({...fresh(l?.room,d),...(l?{film:l.film,montage:l.montage,prod:l.prod,color:l.color,picked:true}:{})});
  }
 
  if(t.dataset.b){const q=t.closest('.gc')?.getBoundingClientRect();show(t.dataset.b,S.view==='planning'?dayAt(e.clientY):S.view==='jour'?S.day:q?G3.a+Math.floor((e.clientX-q.left)/q.width*G3.n):undefined)}else if(t.dataset.d)go(+t.dataset.d);else neuf(t.dataset.new,S.day)};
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
  const P=same?[b]:mode==='tout'?place({...b,room:r},s,len(b),hasWE(b)):parts({...b,start:iso(s),end:iso(e)},hasWE(b)||we(mode==='bas'?e:s));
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
  const it=renum(P.map((p,i)=>({id:i?nid():b.id,data:body(p)})));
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
const brut=(m,a,f)=>Z.raw(m,a,f);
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
setInterval(()=>{if(!seenAt||document.hidden||mv?.on||busy)return;if(Z.left()<300000&&quiet())return renew();if(Date.now()-seenAt>40000){refresh();chargeT()}},10000);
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
  let form=null;try{const s=JSON.parse(sessionStorage.getItem('lfb.vue'));sessionStorage.removeItem('lfb.vue');if(s){S.view=s.view;S.day=s.day;S.q=s.q||'';S.film=s.film||null;S.td=s.td||{};$('q').value=S.q;form=s.form;if(s.clip)clip({...s.clip,end:iso(num(s.clip.start)+s.clip.n-1)})}}catch{}
  render();
  if(!Z.ready){$('lgo').hidden=true;return login('L’application n’est pas encore reliée à Google : complétez le fichier config.js.')}
  const r=Z.back(),c=Z.ls.get('copie');if(c)use(c);
  if(r==='access_denied')return login('La connexion a été annulée.');if(r==='droits')return login('L’application a besoin de l’accès à Google Sheets : cochez cette autorisation.');
  if(r&&r!=='ok')return login('Reconnectez-vous pour continuer.');
  if(Z.left()<5000)return Z.ls.get('email')?renew():login();
  await refresh(true);if(!seenAt)return;
  Z.who().then(m=>{mail=m;gdraw()}).catch(()=>{});
  chargeT();if(form&&!form.ro)open(form);
})();
}
