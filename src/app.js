
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LM=Object.fromEntries(LESSONS.map((l,i)=>[l.id,Object.assign(l,{i})]));
const SHIRT='M60 20 L20 50 L35 95 L55 86 L55 190 L145 190 L145 86 L165 95 L180 50 L140 20 Q100 52 60 20 Z';
const DECO=`<svg class="deco" viewBox="0 0 200 210" aria-hidden="true"><defs><clipPath id="cp"><path d="${SHIRT}"/></clipPath></defs>
<g clip-path="url(#cp)" stroke="#ff6a3d" stroke-opacity=".35" stroke-width=".8">${Array.from({length:21},(_,i)=>`<line x1="${i*10}" y1="0" x2="${i*10+18}" y2="210"/><line x1="0" y1="${i*10+8}" x2="200" y2="${i*10}"/>`).join('')}</g>
<path d="${SHIRT}" fill="none" stroke="#ff6a3d" stroke-width="2.4"/><path d="M62 178 L138 178" stroke="#3fb6a8" stroke-width="1.6" stroke-dasharray="4 3"/><path d="M78 30 Q100 46 122 30" stroke="#3fb6a8" stroke-width="1.6" fill="none" stroke-dasharray="4 3"/></svg>`;

/* ---------- storage ---------- */
const LK='bcc-v1';
let S={done:{},st:{},qz:{},last:null};
let doc=null;
function lsGet(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
(()=>{const d=lsGet(LK);if(d)S=Object.assign(S,d)})();
let svT=null,saving=Promise.resolve();
function save(){lsSet(LK,S);if(!doc)return;clearTimeout(svT);svT=setTimeout(()=>{const body=JSON.parse(JSON.stringify(S));saving=saving.then(()=>doc.set(body)).catch(()=>{})},800)}
async function initDb(){if(!window.claude||!claude.use)return;
 const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;
 const id=await user.id();if(!id)return;const ref=db.doc('data/users/'+id+'/progress');
 let snap;try{snap=await Promise.race([ref.get(),new Promise((_,r)=>setTimeout(()=>r(0),10000))])}catch(e){return}
 if(!snap.exists&&snap.metadata.fromCache)return;
 doc=ref;
 if(snap.exists){const d=snap.data();S={done:{...(d.done||{})},st:JSON.parse(JSON.stringify(d.st||{})),qz:JSON.parse(JSON.stringify(d.qz||{})),last:d.last||null};lsSet(LK,S);route()}
 else if(Object.keys(S.done).length||Object.keys(S.st).length||Object.keys(S.qz).length)save();
}

/* ---------- helpers ---------- */
function kbdify(k){return esc(k).split(' + ').map(x=>`<kbd>${x}</kbd>`).join('+')}
function lessonStats(l){const st=S.st[l.id]||{};const steps=Object.keys(st).filter(k=>st[k]).length;
 const qz=S.qz[l.id]||{};const ans=Object.keys(qz).length;const right=l.quiz.filter((q,i)=>qz[i]===q.a).length;
 return {steps,ans,right,done:!!S.done[l.id]}}

/* ---------- slide rendering ---------- */
function slideHTML(l,s,idx,total){
 let inner='';
 if(s.t==='title')inner=`<div class="sin stitle">${DECO}<div class="sub">${esc(s.sub)}</div><div class="big">${esc(s.h)}</div><div style="font-size:2.1cqw;color:var(--slsub);margin-top:2cqw;max-width:56cqw">${esc(l.goal)}</div></div>`;
 else{
  let body='';
  if(s.b)body=`<ul>${s.b.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
  else if(s.tb)body=`<table><thead><tr>${s.tb[0].map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${s.tb.slice(1).map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  else if(s.k)body=`<div class="skeys">${s.k.map(([k,d])=>`<div><b>${esc(k)}</b><span>${esc(d)}</span></div>`).join('')}</div>`;
  else if(s.f)body=`<div class="sflow">${s.f.map((x,i)=>`${i?'<i>→</i>':''}<div><small>STEP ${i+1}</small>${esc(x)}</div>`).join('')}</div>`;
  else if(s.c)body=`<div class="scmp">${s.c.map(([t,a])=>`<div><b>${esc(t)}</b><ul>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>`;
  inner=`<div class="sin"><div class="sh">${esc(s.h)}</div>${body}</div>`;
 }
 return `<div class="slide">${inner}<div class="sfoot"><span>${esc(String(l.i+1).padStart(2,'0'))}강 · ${esc(l.t)}</span><span>${idx+1} / ${total}</span></div></div>`;
}

/* ---------- views ---------- */
let cur={v:'home',l:null,tab:'slides',s:0,openTr:null};
function setNav(v){document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v))}
function route(){const h=location.hash.slice(1);
 if(h.startsWith('l')&&LM[h.split('/')[0]]){const [id,tab]=h.split('/');if(cur.l!==id){cur.s=0}cur.v='lesson';cur.l=id;cur.tab=['slides','practice','ref','quiz'].includes(tab)?tab:'slides';S.last=id;save()}
 else if(h==='keys'||h==='trouble')cur.v=h;else cur.v='home';
 setNav(cur.v==='lesson'?'':cur.v);render();}
function go(h){if(location.hash==='#'+h)route();else location.hash=h}
function render(){const m=$('#main');
 if(cur.v==='home')m.innerHTML=homeHTML();
 else if(cur.v==='lesson')m.innerHTML=lessonHTML();
 else if(cur.v==='keys')m.innerHTML=keysHTML();
 else m.innerHTML=troubleHTML();
 if(cur.v==='keys'||cur.v==='trouble'){const i=$('#srch');i&&i.addEventListener('input',()=>{filterList(i.value)})}
}
function homeHTML(){
 const total=LESSONS.length,done=LESSONS.filter(l=>S.done[l.id]).length,pct=Math.round(done/total*100);
 const last=S.last&&LM[S.last];
 return `<div class="card hero"><div><h1>블렌더로 3D 의상 만들기</h1><div class="muted">블렌더만으로 옷을 모델링하고 천 시뮬레이션으로 주름을 만들고, 원단 재질과 렌더링, 게임용 최적화까지. 입문부터 심화까지 ${total}강 과정이에요. 강의마다 <b>슬라이드</b>(수업용 발표 모드), <b>실습 따라하기</b>, <b>단축키·설정값</b>, <b>퀴즈·과제</b>가 있어요.</div>
 <div class="muted" style="margin-top:6px">블렌더 4.2 LTS 이상 기준. 메뉴 이름과 위치는 버전에 따라 조금 다를 수 있어요.</div></div>
 <div><div class="ring"><div style="flex:1"><div class="muted">내 진도</div><b style="font-size:22px">${done} / ${total}강 완료</b><div class="bar" style="margin-top:6px"><i style="width:${pct}%"></i></div></div></div>
 <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">${last?`<button class="btn p" data-go="${last.id}">이어서: ${esc(last.t)}</button>`:`<button class="btn p" data-go="l01">1강부터 시작</button>`}</div></div></div>
 ${PARTS.map(p=>{const ls=LESSONS.filter(l=>l.p===p.id);const pd=ls.filter(l=>S.done[l.id]).length;
  return `<div class="part"><b>PART ${p.id}</b><span>${esc(p.t)}</span><span class="muted">${esc(p.d)} · ${pd}/${ls.length}</span></div>
  <div class="lgrid">${ls.map(l=>{const st=lessonStats(l);return `<button class="lc" data-go="${l.id}"><span class="no">${String(l.i+1).padStart(2,'0')}강 · ${esc(l.time)}</span><span class="tt">${esc(l.t)}</span><span class="muted">${esc(l.goal)}</span>
  <span class="st">${st.done?'<span class="pill ok">완료</span>':''}<span class="pill">슬라이드 ${l.slides.length}</span><span class="pill">실습 ${st.steps}/${l.steps.length}</span><span class="pill">퀴즈 ${st.right}/${l.quiz.length}</span></span></button>`}).join('')}</div>`}).join('')}`;
}
function lessonHTML(){const l=LM[cur.l];const st=lessonStats(l);
 const T=[['slides','슬라이드'],['practice','실습 따라하기'],['ref','단축키·설정값'],['quiz','퀴즈·과제']];
 let body='';
 if(cur.tab==='slides'){const s=l.slides[cur.s];
  body=`<div class="deck"><div><div id="slide-wrap">${slideHTML(l,s,cur.s,l.slides.length)}</div>
   <div class="sctl"><button class="btn" data-sl="-1" ${cur.s?'':'disabled'}>이전</button><button class="btn" data-sl="1" ${cur.s<l.slides.length-1?'':'disabled'}>다음</button><span class="muted">${cur.s+1} / ${l.slides.length} · ← → 키로 넘기기</span><span class="sp" style="flex:1"></span><button class="btn p" id="present-go">발표 모드로 크게 보기</button></div>
   ${s.n?`<div class="note"><b>강사 노트</b> ${esc(s.n)}</div>`:''}</div>
   <div class="thumbs">${l.slides.map((x,i)=>`<button class="th${i===cur.s?' on':''}" data-sj="${i}">${i+1}. ${esc(x.h)}</button>`).join('')}</div></div>`;}
 else if(cur.tab==='practice'){const sd=S.st[l.id]||{};
  body=`<div class="card"><h2>실습 따라하기</h2><div class="muted">한 단계씩 블렌더에서 따라 하고 체크하세요. 진도는 자동 저장돼요.</div>
  ${l.steps.map((x,i)=>`<label class="step${sd[i]?' done':''}"><input type="checkbox" data-step="${i}"${sd[i]?' checked':''}><span class="n">${i+1}</span><span>${esc(x)}</span></label>`).join('')}</div>
  <div class="card"><h3>자주 하는 실수</h3>${l.mistakes.map(x=>`<div class="warn">${esc(x)}</div>`).join('')}</div>`;}
 else if(cur.tab==='ref'){
  body=`<div class="card"><h2>이 강의의 단축키</h2><table class="t"><thead><tr><th style="width:45%">키</th><th>기능</th></tr></thead><tbody>${l.keys.map(([k,d])=>`<tr><td>${kbdify(k)}</td><td>${esc(d)}</td></tr>`).join('')}</tbody></table></div>
  ${l.params?`<div class="card"><h2>권장 설정값</h2><div class="muted">처음 시도할 값이에요. 장면 크기와 원하는 느낌에 따라 조절하세요.</div><table class="t" style="margin-top:6px"><thead><tr><th>설정</th><th>시작 값</th><th>메모</th></tr></thead><tbody>${l.params.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:''}`;}
 else{const qz=S.qz[l.id]||{};
  body=`<div class="card"><h2>퀴즈</h2><div class="muted">${st.right} / ${l.quiz.length} 정답 ${st.ans?`<button class="btn sm" id="qz-reset" style="margin-left:6px">다시 풀기</button>`:''}</div>
  ${l.quiz.map((q,qi)=>{const a=qz[qi];const answered=a!=null;return `<div class="q"><b>Q${qi+1}. ${esc(q.q)}</b><div class="opts">${q.o.map((o,oi)=>`<button class="opt${answered&&oi===q.a?' right':''}${answered&&oi===a&&a!==q.a?' wrong':''}" data-q="${qi}" data-o="${oi}" ${answered?'disabled':''}>${'①②③④'[oi]} ${esc(o)}</button>`).join('')}</div>${answered?`<div class="exp ${a===q.a?'':'muted'}"><b style="color:${a===q.a?'var(--ok)':'var(--bad)'}">${a===q.a?'정답':'오답'}</b> · ${esc(q.e)}</div>`:''}</div>`}).join('')}
  <div class="task"><h3>과제</h3>${esc(l.task)}</div></div>`;}
 const prev=LESSONS[l.i-1],next=LESSONS[l.i+1];
 return `<div class="lhead"><div><div class="muted">PART ${l.p} · ${esc(PARTS[l.p-1].t)} · ${String(l.i+1).padStart(2,'0')}강 · ${esc(l.time)}</div><h1>${esc(l.t)}</h1><div>${esc(l.goal)}</div></div>
 <div><button class="btn${st.done?'':' p'}" id="done-tg">${st.done?'완료 취소':'이 강의 완료'}</button></div></div>
 <div class="tabs">${T.map(([k,n])=>`<button class="tab${cur.tab===k?' on':''}" data-tab="${k}">${n}</button>`).join('')}</div>
 ${body}
 <div class="nav2">${prev?`<button class="btn" data-go="${prev.id}">← ${esc(prev.t)}</button>`:'<span></span>'}${next?`<button class="btn" data-go="${next.id}">${esc(next.t)} →</button>`:''}</div>`;
}
function keysHTML(){const seen=new Map();
 LESSONS.forEach(l=>l.keys.forEach(([k,d])=>{const key=k+'|'+d;if(!seen.has(key))seen.set(key,{k,d,ls:[]});seen.get(key).ls.push(l)}));
 return `<h1>단축키 사전</h1><div class="muted" style="margin-bottom:10px">모든 강의에 나온 단축키를 모았어요. 키나 기능 이름으로 찾아보세요.</div>
 <input class="srch" id="srch" placeholder="예: 루프, Ctrl, 굽기, 복제" aria-label="단축키 검색">
 <div class="card"><table class="t"><thead><tr><th style="width:38%">키</th><th>기능</th><th style="width:28%">나온 강의</th></tr></thead><tbody>${[...seen.values()].map(x=>`<tr class="fi" data-s="${esc((x.k+' '+x.d).toLowerCase())}"><td>${kbdify(x.k)}</td><td>${esc(x.d)}</td><td>${x.ls.map(l=>`<a href="#${l.id}/ref">${l.i+1}강</a>`).join(', ')}</td></tr>`).join('')}</tbody></table></div>`;
}
function troubleHTML(){
 return `<h1>문제 해결</h1><div class="muted" style="margin-bottom:10px">천 시뮬레이션에서 자주 막히는 증상과 해결 순서예요. 한 번에 하나씩만 바꿔 보세요.</div>
 <input class="srch" id="srch" placeholder="예: 뚫림, 떨림, 바느질, 노멀" aria-label="증상 검색">
 <div class="card">${TROUBLE.map((t,i)=>`<div class="tr fi" data-s="${esc((t.s+' '+t.f.join(' ')).toLowerCase())}"><button data-tr="${i}" aria-expanded="${cur.openTr===i}">${cur.openTr===i?'▾':'▸'} ${esc(t.s)}</button>${cur.openTr===i?`<ol>${t.f.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:''}</div>`).join('')}</div>`;
}
function filterList(q){q=q.trim().toLowerCase();document.querySelectorAll('.fi').forEach(r=>r.classList.toggle('hide',!!q&&!r.dataset.s.includes(q)))}

/* ---------- events ---------- */
$('#main').addEventListener('click',e=>{const b=e.target.closest('button,[data-go]');if(!b)return;const d=b.dataset;
 if(d.go){go(d.go);window.scrollTo(0,0);return}
 if(d.tab){go(cur.l+'/'+d.tab);return}
 if(d.sl){moveSlide(+d.sl);return}
 if(d.sj){cur.s=+d.sj;render();return}
 if(b.id==='present-go'){openPresent();return}
 if(b.id==='done-tg'){S.done[cur.l]?delete S.done[cur.l]:S.done[cur.l]=Date.now();save();render();return}
 if(d.q!=null){const l=LM[cur.l];(S.qz[l.id]=S.qz[l.id]||{})[d.q]=+d.o;save();render();return}
 if(b.id==='qz-reset'){delete S.qz[cur.l];save();render();return}
 if(d.tr!=null){cur.openTr=cur.openTr===+d.tr?null:+d.tr;const q=$('#srch').value;render();$('#srch').value=q;filterList(q);return}
});
$('#main').addEventListener('change',e=>{const t=e.target;if(t.dataset.step==null)return;const l=LM[cur.l];const m=S.st[l.id]=S.st[l.id]||{};
 if(t.checked)m[t.dataset.step]=true;else delete m[t.dataset.step];
 if(l.steps.every((x,i)=>m[i])&&!S.done[l.id])S.done[l.id]=Date.now();
 save();t.closest('.step').classList.toggle('done',t.checked)});
$('#nav').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.v==='home'?'':b.dataset.v)};
$('#home-link').onclick=()=>go('');$('#home-link').onkeydown=e=>{if(e.key==='Enter')go('')};
function moveSlide(d){const l=LM[cur.l];const n=Math.max(0,Math.min(l.slides.length-1,cur.s+d));if(n===cur.s)return;cur.s=n;
 if(!$('#present').classList.contains('hide'))drawPresent();else render()}

/* present mode */
let showNote=false;
function openPresent(){$('#present').classList.remove('hide');document.body.style.overflow='hidden';drawPresent();$('#pr-next').focus()}
function closePresent(){$('#present').classList.add('hide');document.body.style.overflow='';render()}
function drawPresent(){const l=LM[cur.l];const s=l.slides[cur.s];
 $('#pr-stage').innerHTML=slideHTML(l,s,cur.s,l.slides.length);
 $('#pr-count').textContent=`${cur.s+1} / ${l.slides.length}`;
 $('#pr-prog').style.width=((cur.s+1)/l.slides.length*100)+'%';
 $('#pr-note').textContent=s.n?('강사 노트 · '+s.n):'이 슬라이드에는 노트가 없어요.';
 $('#pr-note').classList.toggle('hide',!showNote)}
$('#pr-prev').onclick=()=>moveSlide(-1);$('#pr-next').onclick=()=>moveSlide(1);$('#pr-x').onclick=closePresent;
$('#pr-n').onclick=()=>{showNote=!showNote;drawPresent()};
$('#pr-stage').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();moveSlide(e.clientX<r.left+r.width/3?-1:1)};
let tx=null;$('#present').addEventListener('touchstart',e=>{tx=e.touches[0].clientX},{passive:true});
$('#present').addEventListener('touchend',e=>{if(tx==null)return;const dx=e.changedTouches[0].clientX-tx;if(Math.abs(dx)>50)moveSlide(dx<0?1:-1);tx=null});
document.addEventListener('keydown',e=>{const pres=!$('#present').classList.contains('hide');
 if(e.target.matches('input'))return;
 if(pres){if(e.key==='Escape')closePresent();else if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();moveSlide(1)}else if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();moveSlide(-1)}else if(e.key==='n'||e.key==='N'){showNote=!showNote;drawPresent()}return}
 if(cur.v==='lesson'&&cur.tab==='slides'){if(e.key==='ArrowRight')moveSlide(1);else if(e.key==='ArrowLeft')moveSlide(-1)}});

/* theme */
function setTheme(t){document.documentElement.dataset.theme=t;$('#theme').textContent=t==='dark'?'라이트':'다크';lsSet(LK+'-th',t)}
setTheme(lsGet(LK+'-th')||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'));
$('#theme').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');

addEventListener('hashchange',route);
route();initDb();
</script>
<!--PWA-SW-->
</body>
</html>
