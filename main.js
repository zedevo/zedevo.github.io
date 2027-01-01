// English lives in the HTML; French is in each element's data-fr (or data-fr-alt) attribute.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } },
};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

// Language
const texts = $$('[data-fr]').map(el => ({ el, en: el.innerHTML, fr: el.dataset.fr }));
const alts = $$('[data-fr-alt]').map(el => ({ el, en: el.alt, fr: el.dataset.frAlt }));
let lang;
function setLang(next) {
  lang = next === 'fr' ? 'fr' : 'en';
  root.lang = lang;
  texts.forEach(t => { t.el.innerHTML = t[lang]; });
  alts.forEach(t => { t.el.alt = t[lang]; });
  $('#lang').textContent = lang === 'fr' ? 'EN' : 'FR';
  $('#lang').setAttribute('aria-label', lang === 'fr' ? 'Switch to English' : 'Passer en français');
}
setLang(new URLSearchParams(location.search).get('lang') || store.get('lang') || (navigator.language.startsWith('fr') ? 'fr' : 'en'));
$('#lang').onclick = () => { setLang(lang === 'fr' ? 'en' : 'fr'); store.set('lang', lang); };
const tr = (en, fr) => (lang === 'fr' ? fr : en);

// Theme and menu
function setTheme(t) { root.dataset.theme = t; store.set('theme', t); }
$('#theme').onclick = () => setTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
function menu(open) { $('#links').classList.toggle('show', open); $('#menu').setAttribute('aria-expanded', open); }
$('#menu').onclick = () => menu(!$('#links').classList.contains('show'));
$('#links').onclick = () => menu(false);
document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

// Letters hop on hover
$$('h1 > span').forEach(s => { s.innerHTML = [...s.textContent].map(c => `<i>${c}</i>`).join(''); });

// Typed line
const roles = { en: ['NLP & LLM pipelines', 'Computer vision', 'Data engineering', 'Full-stack apps'], fr: ['Pipelines NLP & LLM', 'Vision par ordinateur', 'Data engineering', 'Applications full-stack'] };
if (calm) $('#typed').textContent = roles[lang][0];
else {
  let r = 0, n = 0, dir = 1;
  (function tick() {
    const word = roles[lang][r];
    n = Math.min(n + dir, word.length);
    $('#typed').textContent = word.slice(0, n);
    let wait = dir > 0 ? 65 : 30;
    if (dir > 0 && n === word.length) { dir = -1; wait = 1900; } else if (dir < 0 && n <= 0) { dir = 1; n = 0; r = (r + 1) % roles[lang].length; wait = 300; }
    setTimeout(tick, wait);
  })();
}

// Reveal on scroll, and highlight the current section in the menu
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in-view'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
$$('.reveal').forEach(el => seen.observe(el));
const here = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $$('.links a').forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
$$('section[id]').forEach(s => here.observe(s));

// Skill filters
$$('.filt button').forEach(b => { b.onclick = () => {
  $$('.filt button').forEach(x => x.setAttribute('aria-pressed', x === b));
  $$('#tiles li').forEach(li => { li.hidden = b.dataset.f !== 'all' && !li.dataset.cat.split(' ').includes(b.dataset.f); });
}; });

// Photo gallery
$$('.th button').forEach(b => { b.onclick = () => {
  const big = $('.gal > img'), pic = b.querySelector('img');
  big.src = pic.src;
  big.alt = pic.alt;
  const entry = alts.find(a => a.el === big), source = alts.find(a => a.el === pic);
  entry.en = source.en; entry.fr = source.fr;
  $$('.th button').forEach(x => x.setAttribute('aria-pressed', x === b));
}; });

// Terminal
const out = $('#out'), input = $('#in'), past = [];
let at = 0;
const go = id => { $('#' + id).scrollIntoView(); return tr('Opening ', 'Ouverture de ') + id + '/'; };
const commands = {
  help: () => tr('Commands: ', 'Commandes : ') + 'about, experience, projects, skills, education, contact, cv, theme, lang, frog, clear',
  whoami: () => tr('Ziad Zarhoun, AI and data engineering student', 'Ziad Zarhoun, élève ingénieur IA et data'),
  ls: () => 'about/  experience/  projects/  skills/  education/  contact/',
  cv: () => { const a = document.createElement('a'); a.href = 'cv/CV_Ziad_Zarhoun_FR.pdf'; a.download = ''; a.click(); return tr('Downloading the CV.', 'Téléchargement du CV.'); },
  theme: () => { $('#theme').click(); return root.dataset.theme; },
  lang: () => { $('#lang').click(); return lang; },
  frog: () => '   @..@\n  (----)\n ( >__< )\n ^^ ~~ ^^\n' + tr('ribbit', 'coâ'),
  sudo: () => tr('Nice try.', 'Bien essayé.'),
};
['about', 'experience', 'projects', 'skills', 'education', 'contact'].forEach(id => { commands[id] = () => go(id); });
function print(text, tag = 'div') { const el = document.createElement(tag); el.textContent = text; out.append(el); return el; }
$('#cmd').onsubmit = e => {
  e.preventDefault();
  const raw = input.value.trim();
  input.value = '';
  if (!raw) return;
  past.push(raw); at = past.length;
  const name = raw.toLowerCase().replace(/^cd\s+/, '').replace(/\/$/, '').split(/\s+/)[0];
  if (name === 'clear') { out.replaceChildren(); return; }
  const line = $('#cmd label').cloneNode(true), row = print('');
  row.className = 'ln1';
  row.append(...line.childNodes, raw);
  const known = Object.hasOwn(commands, name);
  print(known ? commands[name]() : name + tr(': command not found. Try help.', ' : commande introuvable. Essayez help.'), name === 'frog' ? 'pre' : 'div');
  const body = $('.term .body');
  body.scrollTop = body.scrollHeight;
};
input.onkeydown = e => {
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  e.preventDefault();
  at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
  input.value = past[at] || '';
};
$('.term .body').onclick = e => { if (!getSelection().toString() && !e.target.closest('a')) input.focus({ preventScroll: true }); };

// Contact
$('#copy').onclick = async () => {
  const b = $('#copy');
  try { await navigator.clipboard.writeText('zarhoun.ziad@gmail.com'); b.textContent = tr('Copied', 'Copié'); } catch { b.textContent = tr('Not copied', 'Échec'); }
  setTimeout(() => { b.textContent = tr('Copy', 'Copier'); }, 1800);
};
$('#mail').onsubmit = e => {
  e.preventDefault();
  const d = new FormData(e.target);
  location.href = `mailto:zarhoun.ziad@gmail.com?subject=${encodeURIComponent(d.get('subject'))}&body=${encodeURIComponent(d.get('message') + '\n\n' + d.get('name'))}`;
};
