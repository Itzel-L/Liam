/* home.js — 场景首页 */

const SPOTS = [
  { id:'moon',  x:0.099, y:0.107, w:0.242, h:0.137, img:'img/obj/moon.png',  page:'diary.html',  scale:1.2 },
  { id:'raven', x:0.020, y:0.516, w:0.399, h:0.115, img:'img/obj/raven.png', page:'plan.html',   scale:1.2 },
  { id:'wolf',  x:0.303, y:0.536, w:0.299, h:0.261, img:'img/obj/wolf.png',  page:'idea.html',   scale:1.2 },
  { id:'fire',  x:0.599, y:0.706, w:0.283, h:0.168, img:'img/obj/fire.png',  page:'health.html', scale:1.2 },
  { id:'tent',  x:0.549, y:0.350, w:0.446, h:0.370, img:'img/obj/tent.png',  page:'talk.html',   scale:1.2 },
];

const stage = document.getElementById('stage');
const bg = document.getElementById('bg');
const OFF = 10;

function layout(){
  const vw = window.innerWidth;
  const iw = bg.naturalWidth || 756;
  const ih = bg.naturalHeight || 1344;
  const w = vw;
  const h = Math.round(vw * ih / iw);

  stage.style.height = (h + OFF) + 'px';
  bg.style.width = w + 'px';
  bg.style.height = h + 'px';
  bg.style.left = '0px';
  bg.style.top = OFF + 'px';

  document.querySelectorAll('.spot').forEach(el => {
    const sp = SPOTS.find(s => s.id === el.dataset.id);
    el.style.left = (sp.x * w) + 'px';
    el.style.top = (OFF + sp.y * h) + 'px';
    el.style.width = (sp.w * w) + 'px';
    el.style.height = (sp.h * h) + 'px';
    el.style.backgroundImage = 'url("' + sp.img + '")';
  });

  const q = document.getElementById('quote');
  if(q){
    q.textContent = QUOTES[(dayIndex() + 3) % QUOTES.length];
    const r = bg.getBoundingClientRect();
    q.style.top = Math.round(r.bottom - 46) + 'px';
  }

  const dt = document.getElementById('date');
  if(dt){
    const d = new Date();
    dt.textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  fitLegend();
}

function fitLegend(){
  const lg = document.getElementById('legend');
  if(!lg) return;
  const kids = lg.querySelectorAll('.lg');
  const avail = window.innerWidth - 16;
  let size = 13;
  const apply = s => kids.forEach(k => { k.style.fontSize = s + 'px'; });
  apply(size);
  let guard = 0;
  while(lg.scrollWidth > avail && size > 9 && guard < 20){ size -= 0.3; apply(size); guard++; }
}

function build(){
  SPOTS.forEach(sp => {
    const el = document.createElement('div');
    el.className = 'spot';
    el.dataset.id = sp.id;

    const zoomIn = () => {
      document.querySelectorAll('.spot').forEach(s => s.classList.remove('live'));
      el.style.setProperty('--sp-scale', sp.scale || 1.2);
      el.classList.add('live');
    };
    const zoomOut = () => { el.classList.remove('live'); el.dataset.armed = ''; };

    el.addEventListener('mouseenter', zoomIn);
    el.addEventListener('mouseleave', zoomOut);
    el.addEventListener('touchstart', zoomIn, { passive:true });

    el.addEventListener('click', () => {
      if(el.dataset.armed === '1'){ go(sp.page); return; }
      el.dataset.armed = '1';
      zoomIn();
      setTimeout(() => {
        if(el.dataset.armed === '1'){ el.dataset.armed = ''; el.classList.remove('live'); }
      }, 3000);
    });

    stage.appendChild(el);
  });
}

window.addEventListener('resize', layout);
if(bg.complete){ layout(); } else { bg.addEventListener('load', layout); }
setTimeout(layout, 80);
build();
