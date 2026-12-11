/* 热点（百分比定位）。竖图 756x1344，横图 1093x826 */
const SPOTS_P = [
  { id:'talk', x:15,  y:14,  w:28, h:22, label:'月亮' },
  { id:'roll', x:6,   y:52,  w:32, h:22, label:'乌鸦' },
  { id:'plan', x:38,  y:58,  w:34, h:32, label:'狼'   },
  { id:'meal', x:68,  y:78,  w:34, h:22, label:'篝火' },
  { id:'data', x:66,  y:40,  w:40, h:38, label:'帐篷' },
];
const SPOTS_L = [
  { id:'talk', x:11,  y:8,   w:21, h:28, label:'月亮' },
  { id:'roll', x:20,  y:38,  w:26, h:32, label:'乌鸦' },
  { id:'plan', x:43,  y:50,  w:26, h:42, label:'狼'   },
  { id:'meal', x:66,  y:68,  w:21, h:28, label:'篝火' },
  { id:'data', x:75,  y:30,  w:25, h:52, label:'帐篷' },
];

const stage = document.getElementById('stage');
const isLand = () => window.innerWidth > window.innerHeight;

function buildSpots(){
  stage.querySelectorAll('.spot').forEach(n => n.remove());
  SPOTS_P.forEach(sp => {
    const el = document.createElement('div');
    el.className = 'spot';
    el.dataset.id = sp.id;
    el.innerHTML = '<span class="lbl">' + sp.label + '</span>';
    el.addEventListener('click', () => openSheet(sp.id));
    stage.appendChild(el);
  });
}
function layout(){
  const list = isLand() ? SPOTS_L : SPOTS_P;
  stage.querySelectorAll('.spot').forEach((el, i) => {
    const sp = list[i];
    el.style.left = sp.x + '%';
    el.style.top = sp.y + '%';
    el.style.width = sp.w + '%';
    el.style.height = sp.h + '%';
  });
}
window.addEventListener('resize', layout);
buildSpots();
layout();
stage.addEventListener('touchstart', (e) => {
  const el = e.target.closest('.spot');
  if (!el) return;
  el.classList.add('tap');
  setTimeout(() => el.classList.remove('tap'), 200);
}, { passive:true });

/* ---------- 数据 ---------- */
const KEY = 'lt-data-v1';
const FOODS = [
 ['白米饭','116'],['糙米饭','112'],['面条(熟)','110'],['馒头','223'],['全麦面包','246'],['燕麦片','377'],
 ['玉米','112'],['红薯','86'],['土豆','77'],['鸡蛋','144'],['鸡胸肉','133'],['鸡腿肉','181'],['牛肉(瘦)','106'],
 ['猪里脊','155'],['五花肉','508'],['鲈鱼','105'],['三文鱼','139'],['虾','93'],['豆腐','82'],['豆浆','31'],
 ['牛奶','54'],['酸奶','72'],['西兰花','34'],['菠菜','24'],['生菜','15'],['番茄','20'],['黄瓜','16'],['胡萝卜','39'],
 ['苹果','53'],['香蕉','93'],['橙子','48'],['蓝莓','57'],['西瓜','31'],['坚果(混合)','607'],['花生','574'],
 ['薯片','548'],['可乐','43'],['奶茶(全糖)','70'],['啤酒','43'],['拿铁','50'],['包子(肉)','227'],['饺子(猪肉)','240'],
 ['炒饭','186'],['麻辣烫','120'],['火锅','180'],['寿司','150'],['汉堡','250'],['炸鸡','279']
].map(([n,k]) => ({ n, k:+k }));
const MEALNAME = { breakfast:'早餐', lunch:'午餐', dinner:'晚餐' };
const todayKey = () => { const d=new Date(); return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10); };

function load(){
  try{ const j=JSON.parse(localStorage.getItem(KEY))||{}; j.days=j.days||{}; j.custom=j.custom||[]; return j; }
  catch(e){ return { days:{}, custom:[] }; }
}
function save(d){ localStorage.setItem(KEY, JSON.stringify(d)); }
function day(){
  const d=load(), k=todayKey();
  if(!d.days[k]) d.days[k]={ plans:[], meals:{ breakfast:[], lunch:[], dinner:[] }, roll:'' };
  return { d, k, cur:d.days[k] };
}
function allFoods(){ return FOODS.concat((load().custom||[]).map(c=>({ n:c.n, k:c.k, custom:true }))); }
function esc(s){ return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

let sheetMode='plan', pickTarget='breakfast';
function openSheet(m){ sheetMode=m; document.getElementById('sheet').classList.add('on'); renderSheet(); }
function closeSheet(){ document.getElementById('sheet').classList.remove('on'); }
function renderSheet(){
  const p=document.getElementById('panel'), {cur}=day();
  p.innerHTML = sheetMode==='plan' ? planHTML(cur)
    : sheetMode==='meal' ? mealHTML(cur)
    : sheetMode==='roll' ? rollHTML(cur)
    : sheetMode==='data' ? dataHTML()
    : talkHTML(cur);
}

function planHTML(cur){
  const rows = cur.plans.length
    ? cur.plans.map((x,i)=>`<div class="row" onclick="togglePlan(${i})">
        <div class="chk ${x.done?'on':''}">${x.done?'✓':''}</div>
        <div class="t ${x.done?'done':''}">${esc(x.t)}</div></div>`).join('')
    : '<div class="sub-h">今天还没安排。</div>';
  return `<h2>今日规划</h2>${rows}
    <div class="btnrow"><input type="text" id="planInput" placeholder="加一件事…" style="flex:1" onkeydown="if(event.key==='Enter')addPlan()">
    <button onclick="addPlan()">加</button></div>
    <div class="btnrow"><button onclick="closeSheet()">收起</button></div>`;
}
function addPlan(){
  const el=document.getElementById('planInput'); const v=el.value.trim();
  if(!v) return;
  const {d,cur}=day(); cur.plans.push({t:v,done:false}); save(d); renderSheet();
}
function togglePlan(i){ const {d,cur}=day(); cur.plans[i].done=!cur.plans[i].done; save(d); renderSheet(); }

function mealHTML(cur){
  let total=0, rows='';
  for(const m of ['breakfast','lunch','dinner']){
    const items=cur.meals[m]||[];
    const sub=items.reduce((s,x)=>s+x.kcal,0); total+=sub;
    const det=items.length ? items.map(x=>esc(x.n)+' '+x.amt+'g').join('、') : '还没记';
    rows += `<div class="row"><div class="t"><b style="font-weight:600">${MEALNAME[m]}</b>
      <div class="sub-h" style="margin:2px 0 0">${det}</div></div>
      <span class="kcal">${sub?sub+' kcal':''}</span></div>`;
  }
  return `<h2>篝火 · ${total} kcal</h2>${rows}
    <div class="btnrow"><button onclick="openPick('breakfast')">＋早餐</button>
      <button onclick="openPick('lunch')">＋午餐</button>
      <button onclick="openPick('dinner')">＋晚餐</button></div>
    <div id="pickArea"></div>
    <div class="btnrow"><button onclick="closeSheet()">收起</button></div>`;
}
function openPick(t){
  pickTarget=t;
  document.getElementById('pickArea').innerHTML =
    `<div class="sub-h">加到${MEALNAME[t]}</div>
     <input type="text" id="search" placeholder="搜食物…" oninput="renderPick()">
     <div id="pickList" style="max-height:34vh;overflow:auto"></div>
     <div class="btnrow"><button onclick="addCustom()">＋ 自己加一道</button>
       <button onclick="renderSheet()">返回</button></div>`;
  renderPick();
}
function renderPick(){
  const q=(document.getElementById('search')?.value||'').trim();
  const list=allFoods().filter(f=>!q||f.n.includes(q)).slice(0,80);
  document.getElementById('pickList').innerHTML = list.map(f=>
    `<div class="pick" onclick="addFood('${f.n}',${f.k})">
       <span>${f.n}${f.custom?' <span class="sub-h" style="margin:0">· 自定</span>':''}</span>
       <span class="sub-h" style="margin:0">${f.k} kcal/100g
       ${f.custom?`<b onclick="event.stopPropagation();delCustom('${f.n}')" style="color:#b34a33;padding:0 6px">删</b>`:''}</span>
     </div>`).join('') || '<div class="sub-h">没找到，自己加一道吧</div>';
}
function addFood(n,k){
  const amt=parseFloat(prompt('「'+n+'」多少克？','100')||'0');
  if(!amt||amt<=0) return;
  const {d,cur}=day();
  cur.meals[pickTarget].push({ n, amt, kcal:Math.round(k*amt/100) });
  save(d); renderSheet(); toast('已加 '+n);
}
function addCustom(){
  const n=prompt('菜名？'); if(!n||!n.trim()) return;
  const k=parseFloat(prompt('「'+n.trim()+'」每 100g 多少千卡？','0')||'0');
  if(!k||k<=0){ toast('热量要正数'); return; }
  const d=load(); d.custom=d.custom.filter(c=>c.n!==n.trim()); d.custom.push({n:n.trim(),k:Math.round(k)});
  save(d); renderPick(); toast('已加入');
}
function delCustom(n){
  if(!confirm('删掉「'+n+'」？')) return;
  const d=load(); d.custom=d.custom.filter(c=>c.n!==n); save(d); renderPick();
}

function rollHTML(cur){
  const d=load();
  const keys=Object.keys(d.days).sort().slice(-7);
  let tot=0, days=0;
  keys.forEach(k=>{
    const v=d.days[k];
    const s=[...v.meals.breakfast,...v.meals.lunch,...v.meals.dinner].reduce((a,x)=>a+x.kcal,0);
    tot+=s; if(s) days++;
  });
  const avg=days?Math.round(tot/days):0;
  return `<h2>乌鸦叼了什么</h2>
    <div class="sub-h">最近 7 天平均 ${avg} kcal / 天</div>
    <div class="sub-h" style="font-size:15px;color:#2b2b30;margin-top:14px">${cur.roll?esc(cur.roll):'还没抽。'}</div>
    <div class="btnrow"><button onclick="rollMeals()">抽一次</button>
      <button onclick="openSheet('meal')">去看看吃了什么</button>
      <button onclick="closeSheet()">收起</button></div>`;
}
function rollMeals(){
  const ALL=allFoods();
  const pick=()=>ALL[Math.floor(Math.random()*ALL.length)];
  const s=[];
  for(const m of ['breakfast','lunch','dinner']) s.push(MEALNAME[m]+'：'+pick().n+' + '+pick().n);
  const {d,cur}=day(); cur.roll='随机：'+s.join('　｜　'); save(d); renderSheet();
}

function dataHTML(){
  const d=load();
  const keys=Object.keys(d.days).sort();
  const rows=keys.slice(-12).reverse().map(k=>{
    const v=d.days[k];
    const s=[...v.meals.breakfast,...v.meals.lunch,...v.meals.dinner].reduce((a,x)=>a+x.kcal,0);
    return `<div class="row"><div class="t">${k}</div><span class="kcal">${s?s+' kcal':'—'}</span></div>`;
  }).join('') || '<div class="sub-h">还没有记录</div>';
  return `<h2>帐篷 · 记录</h2><div class="sub-h">共 ${keys.length} 天</div>${rows}
    <div class="btnrow"><button onclick="exportData()">导出全部数据</button>
      <button onclick="closeSheet()">收起</button></div>`;
}
function exportData(){
  const blob=new Blob([JSON.stringify(load(),null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download='lt-'+todayKey()+'.json'; a.click();
  toast('已导出');
}

function talkHTML(cur){
  const total=Object.values(cur.meals).reduce((a,arr)=>a+arr.reduce((s,x)=>s+x.kcal,0),0);
  const done=cur.plans.filter(p=>p.done).length, all=cur.plans.length;
  return `<h2>月亮 · 晚间</h2>
    <div class="sub-h">今天：${all?done+'/'+all+' 件做完':'没列计划'}　·　吃了 ${total} kcal</div>
    <div class="sub-h" style="font-size:15px;color:#2b2b30;margin-top:16px">
      总结要我来写。这一步得连电脑上的我，手机单独跑不了。</div>
    <div class="btnrow"><button onclick="exportData()">先导出今天的数据</button>
      <button onclick="closeSheet()">收起</button></div>`;
}

let tmr;
function toast(m){
  const t=document.getElementById('toast'); t.textContent=m; t.classList.add('on');
  clearTimeout(tmr); tmr=setTimeout(()=>t.classList.remove('on'),1700);
}

(function(){
  const d=new Date();
  document.getElementById('dateTxt').textContent =
    d.getMonth()+1+'月'+d.getDate()+'日 · '+'日一二三四五六'[d.getDay()];
})();

if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').catch(()=>{}); }
