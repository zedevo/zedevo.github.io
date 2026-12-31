const $ = (s, r = document) => r.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)');

/* ---- language: English lives in the HTML, French in data-fr ---- */
const tr = [...document.querySelectorAll('[data-fr]')].map(el => ({ el, en: el.innerHTML, fr: el.dataset.fr }));
const remember = v => { try { v ? localStorage.setItem('lang', v) : 0; return localStorage.getItem('lang'); } catch { return v; } };
let lang = 'en', eaten = 0, last = '';
const say = () => {
  if (!last) return;
  $('#caught').textContent = lang === 'fr' ? `Miam, ${last}. Mouches mangées : ${eaten}` : `Yum, ${last}. Flies eaten: ${eaten}`;
};
function setLang(l) {
  lang = l;
  document.documentElement.lang = l;
  tr.forEach(t => { t.el.innerHTML = t[l]; });
  $('#lang').textContent = l === 'fr' ? 'English' : 'Français';
  $('#lang').lang = l === 'fr' ? 'en' : 'fr';
  say();
}
setLang(new URLSearchParams(location.search).get('lang') === 'fr' ? 'fr'
  : remember() || (navigator.language.startsWith('fr') ? 'fr' : 'en'));
$('#lang').onclick = () => { setLang(lang === 'fr' ? 'en' : 'fr'); remember(lang); };

/* ---- the frog ---- */
const frog = $('#frog'), fly = $('#fly'), tongue = $('#tongue'), tip = $('#tip'), pupils = $('#frog .pupils');
const foods = [...document.querySelectorAll('.food span')];
const mouth = { x: 320, y: 340 };
let pos = { x: 330, y: 20 }, busy = false, visible = true, aim = null;

const place = p => { pos = p; fly.setAttribute('transform', `translate(${p.x} ${p.y})`); };
const look = p => {
  const dx = p.x - 320, dy = p.y - 142, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 200);
  pupils.setAttribute('transform', `translate(${(dx / d * 20 * k).toFixed(1)} ${(dy / d * 9 * k).toFixed(1)})`);
};
place(pos);

function tick(t) {
  if (visible && !busy && !still.matches) {
    const s = t / 1000;
    place({ x: 320 + 215 * Math.sin(s * .9) + 20 * Math.sin(s * 5), y: 14 + 34 * Math.sin(s * 1.7) + 9 * Math.sin(s * 7) });
    look(aim || pos);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(frog);

addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || !visible) return;
  const m = frog.getScreenCTM();
  aim = { x: (e.clientX - m.e) / m.a, y: (e.clientY - m.f) / m.d };
});
document.documentElement.addEventListener('pointerleave', () => { aim = null; });

function lash(k, to) {
  const x = mouth.x + (to.x - mouth.x) * k, y = mouth.y + (to.y - mouth.y) * k;
  tongue.setAttribute('d', `M${mouth.x} ${mouth.y}L${x} ${y}`);
  tip.setAttribute('cx', x); tip.setAttribute('cy', y);
  return { x, y };
}
function eat() {
  if (busy) return;
  busy = true;
  const to = { ...pos }, start = performance.now(), T = still.matches ? 1 : 420;
  look(to);
  frog.classList.add('gulp');
  $('#lick').style.display = 'inline';
  const step = now => {
    const k = Math.min(1, (now - start) / T), out = k < .35 ? k / .35 : 1 - (k - .35) / .65;
    const p = lash(Math.max(0, out), to);
    if (k >= .35) place(p);
    if (k < 1) return requestAnimationFrame(step);
    $('#lick').style.display = 'none';
    frog.classList.remove('gulp');
    fly.style.display = 'none';
    const food = foods[eaten % foods.length];
    food.classList.add('ate');
    last = food.textContent; eaten++;
    say();
    setTimeout(() => { place({ x: 330, y: 20 }); fly.style.display = ''; busy = false; }, 650);
  };
  requestAnimationFrame(step);
}
$('#feed').onclick = eat;
fly.addEventListener('click', eat);

/* poke the frog and it croaks */
let ac;
$('.frogbody').addEventListener('click', () => {
  ac ||= new (window.AudioContext || window.webkitAudioContext)();
  ac.resume();
  [0, .2].forEach((d, i) => {
    const t = ac.currentTime + d, o = ac.createOscillator(), am = ac.createOscillator(), ag = ac.createGain(), g = ac.createGain(), f = ac.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(150 + i * 40, t); o.frequency.linearRampToValueAtTime(230 + i * 60, t + .16);
    am.type = 'square'; am.frequency.value = 42; ag.gain.value = .07;
    f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.linearRampToValueAtTime(0, t + .17);
    am.connect(ag).connect(g.gain); o.connect(f).connect(g).connect(ac.destination);
    o.start(t); am.start(t); o.stop(t + .18); am.stop(t + .18);
  });
});
