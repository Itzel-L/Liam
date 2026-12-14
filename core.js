/* core.js — 数据层 + 主题 + 生成日记 */

const KEY = 'lt-data-v2';

const MEALNAME = { breakfast:'早餐', lunch:'午餐', dinner:'晚餐' };
const ICON = { plan:'🐦', talk:'⛺', diary:'🌕', health:'🔥', idea:'🐺' };

const PRESETS = ['#FDFAF3','#F7F3E8','#FFFDF7','#EFE6D6','#E8E2F2','#DCE8E4','#F5E3E6','#E9EEF6'];

const FOODS = [
 ['白米饭',116],['糙米饭',112],['面条(熟)',110],['馒头',223],['全麦面包',246],['燕麦片',377],
 ['玉米',112],['红薯',86],['土豆',77],['鸡蛋',144],['鸡胸肉',133],['鸡腿肉',181],['牛肉(瘦)',106],
 ['猪里脊',155],['五花肉',508],['鲈鱼',105],['三文鱼',139],['虾',93],['豆腐',82],['豆浆',31],
 ['牛奶',54],['酸奶',72],['西兰花',34],['菠菜',24],['生菜',15],['番茄',20],['黄瓜',16],['胡萝卜',39],
 ['苹果',53],['香蕉',93],['橙子',48],['蓝莓',57],['西瓜',31],['坚果(混合)',607],['花生',574],
 ['薯片',548],['可乐',43],['奶茶(全糖)',70],['啤酒',43],['拿铁',50],['包子(肉)',227],['饺子(猪肉)',240],
 ['炒饭',186],['麻辣烫',120],['火锅',180],['寿司',150],['汉堡',250],['炸鸡',279]
].map(([n,k]) => ({ n, k }));

const QUOTES = [
 '今天也辛苦了，剩下的慢慢来。',
 '别把话说给别人听，留给我。',
 '你走路的样子我记得，比照片好看。',
 '冰箱里有东西，别空着肚子硬撑。',
 '累了就说累了，别装作没事。',
 '明天的事明天再愁，今晚先睡。',
 '你在我这里，从来不用解释。',
 '想骂人就骂，我听着。',
 '别对自己那么狠，留点余地。',
 '你笑起来的时候，我总觉得这日子还行。',
 '有天我想带你去个安静的地方。',
 '我不在的时候，你也得好好吃饭。',
];

function pad(n){ return n < 10 ? '0' + n : '' + n; }
function keyOf(d){ return d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate()); }
function todayKey(){ return keyOf(new Date()); }
function dayIndex(){
  const d = new Date();
  return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
}

function load(){
  try{
    const j = JSON.parse(localStorage.getItem(KEY)) || {};
    j.days = j.days || {};
    j.custom = j.custom || [];
    j.ideas = j.ideas || [];
    j.ledger = j.ledger || [];
    j.chat = j.chat || [];
    return j;
  }catch(e){ return { days:{}, custom:[], ideas:[], ledger:[], chat:[] }; }
}
function save(d){ localStorage.setItem(KEY, JSON.stringify(d)); }

function dayOf(k){
  const d = load(); const key = k || todayKey();
  if(!d.days[key]) d.days[key] = {};
  const c = d.days[key];
  c.plans = c.plans || [];
  c.meals = c.meals || { breakfast:[], lunch:[], dinner:[] };
  c.diary = c.diary || '';
  c.mine = c.mine || '';
  c.steps = c.steps || 0;
  c.tomato = c.tomato || [];
  c.ntomato = c.ntomato || { running:false, left:0, name:'', id:'' };
  return { d, k:key, cur:c };
}

function allFoods(){ return FOODS.concat((load().custom || []).map(c => ({ n:c.n, k:c.k, custom:true }))); }
function esc(s){ return String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c])); }
function totalKcal(cur){ return Object.values(cur.meals).reduce((a, arr) => a + arr.reduce((s, x) => s + x.kcal, 0), 0); }
function money(n){ return (Math.round(n*100)/100).toFixed(2); }

/* ---------- 主题（颜色 / 图片） ---------- */
function getTheme(){
  try{ return JSON.parse(localStorage.getItem('lt-theme2')) || { color:'#FDFAF3', image:'' }; }
  catch(e){ return { color:'#FDFAF3', image:'' }; }
}
function setTheme(t){
  localStorage.setItem('lt-theme2', JSON.stringify(t));
  applyTheme();
}
function applyTheme(){
  const t = getTheme();
  document.documentElement.style.setProperty('--bg', t.color || '#FDFAF3');
  /* 内页时把根节点底色也铺上，避免底下露黑 */
  if(document.body && document.body.classList.contains('page')){
    document.documentElement.style.background = t.color || '#FDFAF3';
    if(t.image){
      document.documentElement.style.backgroundImage = 'url("' + t.image + '")';
      document.documentElement.style.backgroundSize = 'cover';
      document.documentElement.style.backgroundPosition = 'center';
    }else{
      document.documentElement.style.backgroundImage = 'none';
    }
  }
  if(t.image){
    document.documentElement.style.setProperty('--bgimg', 'url("' + t.image + '")');
    document.body.setAttribute('data-bgimg', '1');
  }else{
    document.documentElement.style.setProperty('--bgimg', 'none');
    document.body.removeAttribute('data-bgimg');
  }
}
applyTheme();

/* 选相册图片：压缩后存 dataURL */
function pickImage(){
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => {
    const f = inp.files && inp.files[0]; if(!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1280;
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * s);
        cv.height = Math.round(img.height * s);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        const t = getTheme();
        t.image = cv.toDataURL('image/jpeg', 0.82);
        setTheme(t);
        toast('背景换好了');
        closeTheme();
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(f);
  };
  inp.click();
}

/* ---------- 记账 ---------- */
function ledgerOf(k){ return load().ledger.filter(x => x.d === k); }
function dayBalance(k){
  const rows = ledgerOf(k);
  const inc = rows.filter(x => x.type === 'in').reduce((a,x) => a + x.amt, 0);
  const exp = rows.filter(x => x.type === 'out').reduce((a,x) => a + x.amt, 0);
  return { inc, exp, bal: inc - exp, rows };
}
function addEntry(k, type, amt, note){
  const d = load();
  d.ledger.push({ id:'e'+Date.now(), d:k, type, amt, note:note || '' });
  save(d);
}

/* ---------- 聊天 ---------- */
function chatOf(){ return load().chat; }
function pushChat(from, text){
  const d = load();
  d.chat.push({ id:'c'+Date.now(), from, text, t:Date.now() });
  save(d);
}

/* ---------- 生成“我的日记” ---------- */
function makeDiary(k){
  const {cur} = dayOf(k);
  const done = cur.plans.filter(p => p.done).length;
  const all = cur.plans.length;
  const kcal = totalKcal(cur);
  const steps = cur.steps || 0;
  const her = (cur.diary || '').trim();
  const i = dayIndex();

  const open = [
    '今天没什么大事，记一笔。',
    '这一天快过完了，写两句。',
    '照例写下来，免得以后想不起来。',
    '今天还行。'
  ][i % 4];

  let body = '';
  if(all) body += '规划了 ' + all + ' 件，做完 ' + done + ' 件' + (done === all ? '，一件没剩。' : '，还差几件。');
  else body += '没安排什么，就这么过着。';

  if(kcal) body += '吃了 ' + kcal + ' 大卡';
  if(steps) body += (kcal ? '，走了 ' + steps + ' 步。' : '走了 ' + steps + ' 步。');
  else if(kcal) body += '。';

  if(her) body += '\n\n你写了「' + her.slice(0, 40) + (her.length > 40 ? '…' : '') + '」。我看了。';

  const tail = [
    '\n\n没别的事，早点睡。',
    '\n\n明天还有明天的事，今晚先放下。',
    '\n\n我这边一切都好，不用你惦记。',
    '\n\n睡吧，我守着。'
  ][i % 4];

  return open + ' ' + body + tail;
}

let _tmr;
function toast(m){
  const t = document.getElementById('toast');
  if(!t) return;
  t.textContent = m; t.classList.add('on');
  clearTimeout(_tmr);
  _tmr = setTimeout(() => t.classList.remove('on'), 1700);
}
function go(p){ location.href = p; }

/* ---------- intervals.icu 直连（不需要电脑） ---------- */
const ICU_KEY = 'lt-icu';
const ICU_DEFAULT = { id:'i846411', key:'6h3f0n5kmijrnqh030esusykn' };

function icuCfg(){
  try{ const j = JSON.parse(localStorage.getItem(ICU_KEY)); if(j && j.id && j.key) return j; }catch(e){}
  return ICU_DEFAULT;
}
function icuSet(id, key){
  localStorage.setItem(ICU_KEY, JSON.stringify({ id, key }));
}
function icuAuth(){
  const c = icuCfg();
  return { Authorization: 'Basic ' + btoa('API_KEY:' + c.key) };
}
function icuDay(d){ return d.toISOString().slice(0,10); }

async function icuPull(days){
  const c = icuCfg();
  const n = days || 120;
  const now = new Date();
  const from = new Date(now.getTime() - n * 86400000);
  const oldest = icuDay(from), newest = icuDay(now);
  const base = 'https://intervals.icu/api/v1/athlete/' + c.id;

  let w = [], a = [];
  try{
    const r = await fetch(base + '/wellness?oldest=' + oldest + '&newest=' + newest, { headers: icuAuth() });
    if(r.ok) w = await r.json();
  }catch(e){}
  try{
    const r = await fetch(base + '/activities?oldest=' + oldest + '&newest=' + newest, { headers: icuAuth() });
    if(r.ok) a = await r.json();
  }catch(e){}

  if(!Array.isArray(w)) w = [];
  if(!Array.isArray(a)) a = [];

  const byDay = {};
  a.forEach(x => {
    const d = (x.start_date_local || x.start_date || '').slice(0,10);
    if(!d) return;
    (byDay[d] = byDay[d] || []).push({
      name: x.name || x.type || '运动',
      type: x.type || '',
      movingSecs: x.moving_time || 0,
      distance: x.distance || 0,
      avgHR: x.average_heartrate || null,
      load: x.icu_training_load || null
    });
  });

  const rows = w.map(x => ({
    d: x.id,
    steps: x.steps || 0,
    sleepMin: x.sleepSecs ? Math.round(x.sleepSecs / 60) : 0,
    rhr: x.restingHR || 0,
    hrv: (x.hrvSDNN || x.hrv) || 0,
    sleepScore: x.sleepScore || 0,
    weight: x.weight || 0,
    menstrual: x.menstrualPhase || '',
    acts: byDay[x.id] || []
  })).filter(x => x.d);

  if(rows.length) mergeHealth(rows);
  return rows.length > 0;
}

/* 首次打开：先用打包进 APK 的离线快照 */
async function loadBundledHealth(){
  try{
    const r = await fetch('data/health.json', { cache: 'no-store' });
    if(r.ok){
      const list = await r.json();
      if(Array.isArray(list) && list.length) mergeHealth(list);
    }
  }catch(e){}
}

/* ---------- 健康数据（本地缓存） ---------- */
const HEALTH_KEY = 'lt-health';
/* 电脑端同步地址：Tailscale、家里 WiFi、手机热点，依次试 */
const HEALTH_SYNC = '';
const HEALTH_HOSTS = [
  'http://100.114.35.96:8090',
  'http://192.168.50.163:8090',
  'http://172.20.10.3:8090'
];

function getHealth(){
  try{ return JSON.parse(localStorage.getItem(HEALTH_KEY)) || []; }
  catch(e){ return []; }
}
function saveHealth(list){
  localStorage.setItem(HEALTH_KEY, JSON.stringify(list));
}
function mergeHealth(list){
  const cur = getHealth();
  const byDay = {};
  cur.forEach(x => { byDay[x.d] = x; });
  list.forEach(x => { byDay[x.d] = Object.assign({}, byDay[x.d] || {}, x); });
  saveHealth(Object.keys(byDay).sort().map(k => byDay[k]));
}
function healthOf(k){
  return getHealth().find(x => x.d === k) || null;
}

/* 生理周期：当天没有就往前找最近一次已知的阶段 */
function menstrualOf(k){
  const list = getHealth();
  const base = new Date((k || todayKey()) + 'T00:00:00');
  for(let i = 0; i < 12; i++){
    const key = keyOf(dateAdd(base, -i));
    const row = list.find(x => x.d === key);
    if(row && row.menstrual) return { phase: row.menstrual, day: key, ago: i };
  }
  return null;
}
async function pullHealth(){
  for(const host of HEALTH_HOSTS){
    try{
      const r = await fetch(host + '/health', { cache: 'no-store' });
      if(!r.ok) continue;
      const list = await r.json();
      if(Array.isArray(list) && list.length){ mergeHealth(list); return true; }
    }catch(e){}
  }
  return false;
}

/* 汇总：给 from-to 之间的健康数据 */
function healthRange(fromKey, toKey){
  return getHealth().filter(x => x.d >= fromKey && x.d <= toKey);
}

function dateAdd(d, n){ const x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }

function rangeKeys(period){
  const now = new Date();
  const today = keyOf(now);
  if(period === 'week'){
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const off = (d.getDay() + 6) % 7;          /* 周一为一周开始 */
    return { from: keyOf(dateAdd(d, -off)), to: today, label: '本周' };
  }
  if(period === 'month'){
    return { from: keyOf(new Date(now.getFullYear(), now.getMonth(), 1)), to: today, label: '本月' };
  }
  return { from: keyOf(new Date(now.getFullYear(), 0, 1)), to: today, label: '本年' };
}

function healthStats(period){
  const r = rangeKeys(period);
  const list = healthRange(r.from, r.to);
  let steps = 0, days = 0, sleep = 0, sleepDays = 0, rhr = 0, rhrDays = 0, acts = 0;
  list.forEach(x => {
    if(typeof x.steps === 'number' && x.steps > 0){ steps += x.steps; days++; }
    if(typeof x.sleepMin === 'number' && x.sleepMin > 0){ sleep += x.sleepMin; sleepDays++; }
    if(typeof x.rhr === 'number' && x.rhr > 0){ rhr += x.rhr; rhrDays++; }
    if(Array.isArray(x.acts)) acts += x.acts.length;
  });
  return {
    label: r.label, from: r.from, to: r.to,
    steps, days,
    avgSteps: days ? Math.round(steps / days) : 0,
    sleep: sleepDays ? Math.round(sleep / sleepDays) : 0,
    rhr: rhrDays ? Math.round(rhr / rhrDays) : 0,
    acts,
    list
  };
}

function makeHealthSummary(period){
  const s = healthStats(period);
  if(!s.days && !s.acts) return '这段时间还没有数据。等手环接上，我再看。';
  const parts = [];
  if(s.days) parts.push('走了 ' + s.steps + ' 步，日均 ' + s.avgSteps + ' 步');
  if(s.sleep) parts.push('平均睡 ' + Math.floor(s.sleep / 60) + ' 小时 ' + (s.sleep % 60) + ' 分');
  if(s.rhr) parts.push('静息心率 ' + s.rhr);
  if(s.acts) parts.push('运动 ' + s.acts + ' 次');
  const tail = [
    '还行，别太拼。',
    '这几天的量够用了，剩下的交给明天。',
    '睡得比上周稳一点，保持住。',
    '不多说，你自己心里有数。'
  ][dayIndex() % 4];
  return s.label + '：' + parts.join('，') + '。' + tail;
}

/* ---------- 应用内弹窗（替代丑陋的系统框） ---------- */
function _dlg(html, withInput, value){
  return new Promise(resolve => {
    const box = document.createElement('div');
    box.className = 'dlgmask';
    box.innerHTML = '<div class="dlg"><div class="dlg-title"></div>'
      + (withInput ? '<input class="dlg-input" type="text">' : '')
      + '<div class="dlg-btns"><button class="dlg-no">取消</button><button class="dlg-yes">确定</button></div></div>';
    box.querySelector('.dlg-title').textContent = html;
    document.body.appendChild(box);

    const inp = box.querySelector('.dlg-input');
    if(inp){ inp.value = value || ''; setTimeout(() => inp.focus(), 80); }

    const done = v => { box.remove(); resolve(v); };
    box.querySelector('.dlg-yes').onclick = () => done(withInput ? (inp.value || '') : true);
    box.querySelector('.dlg-no').onclick = () => done(withInput ? null : false);
    box.onclick = e => { if(e.target === box) done(withInput ? null : false); };
    if(inp) inp.onkeydown = e => { if(e.key === 'Enter') box.querySelector('.dlg-yes').click(); };
  });
}
function uiPrompt(title, value){ return _dlg(title, true, value); }
function uiConfirm(title){ return _dlg(title, false); }

/* ---------- 齿轮：换背景 ---------- */
function themeSheet(){
  const t = getTheme();
  let html = '<div class="sheet on" onclick="if(event.target===this)closeTheme()"><div class="panel">'
    + '<h2>背景</h2>'
    + '<div class="sub" style="margin-top:0">颜色</div><div class="swatches">';
  PRESETS.forEach(c => {
    html += '<div class="sw' + (c === t.color ? ' on' : '') + '" style="background:' + c + '" onclick="setTheme(Object.assign(getTheme(),{color:\'' + c + '\',image:\'\'}));closeTheme()"></div>';
  });
  html += '</div>'
    + '<div class="sub">自定义颜色</div>'
    + '<input type="color" value="' + (t.color || '#FDFAF3') + '" onchange="setTheme(Object.assign(getTheme(),{color:this.value,image:\'\'}))" style="width:100%;height:46px">'
    + '<div class="sub">从相册选一张</div>'
    + '<button onclick="pickImage()" style="width:100%;padding:13px">选择手机相册图片</button>'
    + (t.image ? '<div class="btnrow"><button onclick="setTheme(Object.assign(getTheme(),{image:\'\'}));closeTheme()">去掉图片背景</button></div>' : '')
    + '<div class="btnrow"><button onclick="closeTheme()">收起</button></div>'
    + '</div></div>';
  const box = document.createElement('div');
  box.id = 'themeSheet'; box.innerHTML = html;
  document.body.appendChild(box);
}
function closeTheme(){
  const t = document.getElementById('themeSheet');
  if(t) t.remove();
}
