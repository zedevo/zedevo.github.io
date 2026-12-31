// English lives in the HTML; French is in each element's data-fr attribute.
const texts = [...document.querySelectorAll('[data-fr]')].map(el => ({ el, en: el.innerHTML, fr: el.dataset.fr }));
const button = document.querySelector('#lang');
const store = {
  get() { try { return localStorage.getItem('lang'); } catch { return null; } },
  set(v) { try { localStorage.setItem('lang', v); } catch { /* storage blocked */ } },
};
let lang;
function setLang(next) {
  lang = next === 'fr' ? 'fr' : 'en';
  document.documentElement.lang = lang;
  texts.forEach(t => { t.el.innerHTML = t[lang]; });
  button.textContent = lang === 'fr' ? 'English' : 'Français';
  button.lang = lang === 'fr' ? 'en' : 'fr';
}
setLang(new URLSearchParams(location.search).get('lang') || store.get() || (navigator.language.startsWith('fr') ? 'fr' : 'en'));
button.addEventListener('click', () => { setLang(lang === 'fr' ? 'en' : 'fr'); store.set(lang); });
