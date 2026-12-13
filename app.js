/* 「＜」场景页 · 数据与交互 */
const KEY = 'lt-data-v2';

/* 五个物品的位置：单位是「屏幕宽/高的百分比」 */
const SPOTS = [
  { id:'moon',  x:0.099, y:0.107, w:0.242, h:0.137, img:'img/obj/moon.png',  scale:1.2 },
  { id:'raven', x:0.020, y:0.516, w:0.399, h:0.115, img:'img/obj/raven.png', scale:1.2 },
  { id:'wolf',  x:0.303, y:0.536, w:0.299, h:0.261, img:'img/obj/wolf.png',  scale:1.2 },
  { id:'tent',  x:0.549, y:0.350, w:0.446, h:0.370, img:'img/obj/tent.png',  scale:1.2 },
  { id:'fire',  x:0.599, y:0.706, w:0.283, h:0.168, img:'img/obj/fire.png',  scale:1.2 },
];

const MEALNAME = { breakfast:'早餐', lunch:'午餐', dinner:'晚餐' };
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

const todayKey = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
const dayIndex = () => {
  const d = new Date();
  return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
};

function load() {
  try {
    const j = JSON.parse(localStorage.getItem(KEY)) || {};
    j.days = j.days || {};
    j.custom = j.custom || [];
    return j;
  } catch (e) { return { days: {}, custom: [] }; }
}
function save(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
function today() {
  const d = load(), k = todayKey();
  if (!d.days[k]) d.days[k] = {
    plans: [], meals: { breakfast: [], lunch: [], dinner: [] },
    diary: '', steps: 0, tomato: { focus: 25, done: 0, running: false, left: 25 * 60, mode: 'focus' }
  };
  if (!d.days[k].tomato) d.days[k].tomato = { focus: 25, done: 0, running: false, left: 25 * 60, mode: 'focus' };
  return { d, k, cur: d.days[k] };
}
function allFoods() { return FOODS.concat((load().custom || []).map(c => ({ n: c.n, k: c.k, custom: true }))); }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

/* ---------- 布局 ---------- */
const stage = document.getElementById('stage');
const bgPort = document.getElementById('bgPort');
const bgLand = document.getElementById('bgLand');
const isLand = () => window.innerWidth > window.innerHeight;
let imgBox = { w: 0, h: 0, x: 0, y: 0 };

function layout() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const img = isLand() ? bgLand : bgPort;
  const iw = img.naturalWidth || 756, ih = img.naturalHeight || 1344;
  const s = Math.max(vw / iw, vh / ih);
  imgBox.w = Math.round(iw * s); imgBox.h = Math.round(ih * s);
  imgBox.x = Math.round((vw - imgBox.w) / 2);
  imgBox.y = Math.round((vh - imgBox.h) / 2);

  document.querySelectorAll('.spot').forEach(el => {
    const sp = SPOTS.find(x => x.id === el.dataset.id);
    const left = imgBox.x + sp.x * imgBox.w;
    const top = imgBox.y + sp.y * imgBox.h;
    const w = sp.w * imgBox.w;
    const h = sp.h * imgBox.h;
    el.style.left = left + 'px'; el.style.top = top + 'px';
    el.style.width = w + 'px'; el.style.height = h + 'px';
    el.style.backgroundImage = 'url("' + sp.img + '")';
    el.style.backgroundSize = '100% 100%';
    el.style.backgroundPosition = '0 0';
    el.dataset.cx = (left + w / 2).toFixed(1);
    el.dataset.cy = (top + h / 2).toFixed(1);
  });
}

const CAL = location.search.includes('cal=1');

function buildSpots() {
  const bg = document.getElementById('bgPort');
  const bgL = document.getElementById('bgLand');
  SPOTS.forEach(sp => {
    const el = document.createElement('div');
    el.className = 'spot';
    el.dataset.id = sp.id;

    const zoomIn = () => {
      document.querySelectorAll('.spot').forEach(s => s.classList.remove('live'));
      el.style.setProperty('--sp-scale', (sp.scale || 1.2));
      el.classList.add('live');
    };
    const zoomOut = () => { el.classList.remove('live'); el.dataset.armed = ''; };

    el.addEventListener('mouseenter', zoomIn);
    el.addEventListener('mouseleave', zoomOut);
    el.addEventListener('touchstart', zoomIn, { passive: true });

    /* 点一下放大，再点一下才进页面 */
    el.addEventListener('click', () => {
      if (CAL) return;
      if (el.dataset.armed === '1') {
        el.dataset.armed = '';
        openSheet(sp.id);
        return;
      }
      el.dataset.armed = '1';
      zoomIn();
      setTimeout(() => { if (el.dataset.armed === '1') { el.dataset.armed = ''; el.classList.remove('live'); } }, 3000);
    });
    stage.appendChild(el);
  });
  if (CAL) document.body.classList.add('cal');
}

window.addEventListener('resize', layout);
if (bgPort.complete) setTimeout(layout, 0);
else bgPort.addEventListener('load', layout);
setTimeout(layout, 60);

/* ---------- 面板 ---------- */
let mode = 'raven';
function openSheet(m) { mode = m; document.getElementById('sheet').classList.add('on'); render(); }
function closeSheet() { document.getElementById('sheet').classList.remove('on'); }
function render() {
  const { cur } = today();
  const body = { raven: ravenHTML, wolf: wolfHTML, fire: fireHTML, tent: tentHTML, moon: moonHTML }[mode] || ravenHTML;
  document.getElementById('panel').innerHTML = body(cur);
  if (mode === 'raven') startTicker();
}
function shell(title, inner, extra) {
  return `<h2>${title}</h2>${inner}<div class="btnrow">${extra || ''}<button onclick="closeSheet()">收起</button></div>`;
}

/* 乌鸦：今日规划 + 番茄钟 */
function ravenHTML(cur) {
  const plans = cur.plans.length
    ? cur.plans.map((x, i) => `<div class="row" onclick="togglePlan(${i})">
        <div class="chk ${x.done ? 'on' : ''}">${x.done ? '✓' : ''}</div>
        <div class="t ${x.done ? 'done' : ''}">${esc(x.t)}</div></div>`).join('')
    : '<div class="sub-h">今天还没安排。</div>';
  const t = cur.tomato;
  const mm = String(Math.floor(t.left / 60)).padStart(2, '0');
  const ss = String(t.left % 60).padStart(2, '0');
  return shell('规划 · 番茄', `${plans}
    <div class="btnrow"><input type="text" id="planInput" placeholder="加一件事…" style="flex:1"
      onkeydown="if(event.key==='Enter')addPlan()"><button onclick="addPlan()">加</button></div>
    <div class="tomato">
      <div class="clock" id="clock">${mm}:${ss}</div>
      <div class="sub-h" style="margin:0">${t.mode === 'focus' ? '专注' : '休息'}　·　今天完成 ${t.done} 个</div>
      <div class="btnrow">
        <button onclick="tStart()">${t.running ? '暂停' : '开始'}</button>
        <button onclick="tReset()">重置</button>
        <button onclick="tSkip()">下一段</button>
      </div>
    </div>`);
}
function addPlan() {
  const el = document.getElementById('planInput'); const v = el.value.trim(); if (!v) return;
  const { d, cur } = today(); cur.plans.push({ t: v, done: false }); save(d); render();
}
function togglePlan(i) { const { d, cur } = today(); cur.plans[i].done = !cur.plans[i].done; save(d); render(); }

let ticker = null;
function startTicker() {
  clearInterval(ticker);
  ticker = setInterval(() => {
    const { d, cur } = today(); const t = cur.tomato;
    if (!t.running) return;
    t.left -= 1;
    if (t.left <= 0) {
      if (t.mode === 'focus') { t.done += 1; t.mode = 'rest'; t.left = 5 * 60; }
      else { t.mode = 'focus'; t.left = t.focus * 60; }
      t.running = false;
      save(d); render(); toast(t.mode === 'rest' ? '专注结束，休息五分钟' : '休息结束');
      return;
    }
    save(d);
    const c = document.getElementById('clock');
    if (c) c.textContent = String(Math.floor(t.left / 60)).padStart(2, '0') + ':' + String(t.left % 60).padStart(2, '0');
  }, 1000);
}
function tStart() { const { d, cur } = today(); cur.tomato.running = !cur.tomato.running; save(d); render(); }
function tReset() { const { d, cur } = today(); cur.tomato.left = cur.tomato.focus * 60; cur.tomato.running = false; save(d); render(); }
function tSkip() { const { d, cur } = today(); const t = cur.tomato;
  if (t.mode === 'focus') { t.mode = 'rest'; t.left = 5 * 60; } else { t.mode = 'focus'; t.left = t.focus * 60; }
  t.running = false; save(d); render(); }

/* 狼：对话 */
function wolfHTML(cur) {
  return shell('对话', `<div class="sub-h" style="font-size:15px;color:#2b2b30;margin-top:8px">
    这里是要跟我说话的地方。要连电脑上的我，手机单独跑不了。<br><br>
    现在能做的：把今天写下来，等我上工的时候一起看。
  </div><div class="sub-h">今天记了 ${cur.plans.filter(p => p.done).length} 件事，吃了 ${totalKcal(cur)} kcal。</div>`,
    `<button onclick="openSheet('moon')">写日记</button>`);
}
function totalKcal(cur) {
  return Object.values(cur.meals).reduce((a, arr) => a + arr.reduce((s, x) => s + x.kcal, 0), 0);
}

/* 篝火：三餐 + 卡路里 */
function fireHTML(cur) {
  let rows = '', total = 0;
  for (const m of ['breakfast', 'lunch', 'dinner']) {
    const items = cur.meals[m] || [];
    const sub = items.reduce((s, x) => s + x.kcal, 0); total += sub;
    const det = items.length ? items.map(x => esc(x.n) + ' ' + x.amt + 'g').join('、') : '还没记';
    rows += `<div class="row"><div class="t"><b style="font-weight:600">${MEALNAME[m]}</b>
      <div class="sub-h" style="margin:2px 0 0">${det}</div></div>
      <span class="kcal">${sub ? sub + ' kcal' : ''}</span></div>`;
  }
  return shell('三餐 · ' + total + ' kcal', rows +
    `<div class="btnrow"><button onclick="openPick('breakfast')">＋早餐</button>
     <button onclick="openPick('lunch')">＋午餐</button>
     <button onclick="openPick('dinner')">＋晚餐</button></div><div id="pickArea"></div>`);
}
let pickTarget = 'breakfast';
function openPick(t) {
  pickTarget = t;
  document.getElementById('pickArea').innerHTML = `<div class="sub-h">加到${MEALNAME[t]}</div>
    <input type="text" id="search" placeholder="搜食物…" oninput="renderPick()">
    <div id="pickList" style="max-height:32vh;overflow:auto"></div>
    <div class="btnrow"><button onclick="addCustom()">＋ 自己加一道</button></div>`;
  renderPick();
}
function renderPick() {
  const q = (document.getElementById('search') || {}).value || '';
  const list = allFoods().filter(f => !q || f.n.includes(q.trim())).slice(0, 80);
  document.getElementById('pickList').innerHTML = list.map(f =>
    `<div class="pick" onclick="addFood('${f.n}',${f.k})">
       <span>${f.n}${f.custom ? ' · 自定' : ''}</span>
       <span class="sub-h" style="margin:0">${f.k} kcal/100g
       ${f.custom ? `<b onclick="event.stopPropagation();delCustom('${f.n}')" style="color:#b34a33;padding:0 6px">删</b>` : ''}</span></div>`
  ).join('') || '<div class="sub-h">没找到，自己加一道</div>';
}
function addFood(n, k) {
  const amt = parseFloat(prompt('「' + n + '」多少克？', '100') || '0');
  if (!amt || amt <= 0) return;
  const { d, cur } = today(); cur.meals[pickTarget].push({ n, amt, kcal: Math.round(k * amt / 100) });
  save(d); toast('已加 ' + n); openSheet('fire');
}
function addCustom() {
  const n = prompt('菜名？'); if (!n || !n.trim()) return;
  const k = parseFloat(prompt('「' + n.trim() + '」每 100g 多少千卡？', '0') || '0');
  if (!k || k <= 0) { toast('热量要正数'); return; }
  const d = load(); d.custom = d.custom.filter(c => c.n !== n.trim()); d.custom.push({ n: n.trim(), k: Math.round(k) });
  save(d); renderPick(); toast('已加入');
}
function delCustom(n) {
  if (!confirm('删掉「' + n + '」？')) return;
  const d = load(); d.custom = d.custom.filter(c => c.n !== n); save(d); renderPick();
}

/* 帐篷：华为运动健康 */
function tentHTML(cur) {
  return shell('运动 · 华为运动健康', `
    <div class="row"><div class="t">今天步数</div><span class="kcal">${cur.steps || 0}</span></div>
    <div class="btnrow"><input type="text" id="stepInput" placeholder="填入今天的步数"
      style="flex:1" onkeydown="if(event.key==='Enter')saveSteps()"><button onclick="saveSteps()">存</button></div>
    <div class="sub-h" style="margin-top:14px">
      自动同步要等手机端 App 做好：安卓里能读系统计步器，也能读华为运动健康授权的数据。
      现在先手动填，数据一样存得住。
    </div>`);
}
function saveSteps() {
  const v = parseInt(document.getElementById('stepInput').value, 10);
  if (!v || v < 0) { toast('填个数字'); return; }
  const { d, cur } = today(); cur.steps = v; save(d); toast('已记 ' + v + ' 步'); openSheet('tent');
}

/* 月亮：日记 */
function moonHTML(cur) {
  return shell('日记', `<div class="sub-h" style="margin-top:4px">${cur.diary ? '写于今天' : '今天还没写'}</div>
    <textarea id="diary" placeholder="今天……" style="height:38vh">${esc(cur.diary || '')}</textarea>
    <div class="btnrow"><button onclick="saveDiary()">存下</button>
    <button onclick="openSheet('wolf')">去对话</button></div>`);
}
function saveDiary() {
  const v = document.getElementById('diary').value.trim();
  const { d, cur } = today(); cur.diary = v; save(d); toast('写下了'); closeSheet();
}

/* 底部一句话 */
function quoteLine() {
  const q = QUOTES[(dayIndex() + 3) % QUOTES.length];
  const el = document.getElementById('quote');
  if (el) el.textContent = q;
}

let tmr;
function toast(m) {
  const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on');
  clearTimeout(tmr); tmr = setTimeout(() => t.classList.remove('on'), 1700);
}

(function () {
  const d = new Date();
  document.getElementById('dateTxt').textContent = d.getMonth() + 1 + '月' + d.getDate() + '日';
  quoteLine();
  buildSpots();
  layout();
})();

/* 调试：?grid=1 画一张 10% 网格和每个热区的中心十字，用来校正坐标 */
(function () {
  if (!location.search.includes('grid=1')) return;
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:50';
  let html = '';
  for (let i = 1; i < 10; i++) {
    html += `<div style="position:absolute;left:${i * 10}%;top:0;bottom:0;width:1px;background:rgba(0,255,255,.6)"></div>`;
    html += `<div style="position:absolute;top:${i * 10}%;left:0;right:0;height:1px;background:rgba(0,255,255,.6)"></div>`;
  }
  for (const sp of SPOTS) {
    html += `<div style="position:absolute;left:calc(${sp.cx}% - 10px);top:calc(${sp.cy}% - 10px);width:20px;height:20px;border:1px solid #ff3b30;border-radius:50%"></div>`;
    html += `<div style="position:absolute;left:${sp.cx}%;top:${sp.cy}%;width:2px;height:2px;background:#ff3b30"></div>`;
  }
  box.innerHTML = html;
  document.body.appendChild(box);
})();

/* 调试：?spot=wolf 让某个热区保持放大状态（截图用） */
(function () {
  const m = location.search.match(/spot=([a-z]+)/i);
  if (!m) return;
  setTimeout(() => {
    const el = document.querySelector('.spot[data-id="' + m[1].toLowerCase() + '"]');
    if (el) el.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
  }, 400);
})();

if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js').catch(() => {}); }

stage.addEventListener('touchstart', (e) => {
  const el = e.target.closest('.spot');
  if (!el) return;
  el.classList.add('tap');
  setTimeout(() => el.classList.remove('tap'), 220);
}, { passive: true });
