(function () {
'use strict';
var T = window.SITE_THEME;
var C = window.SITE_CONFIG || {};
var cfg = C.appearance || {};
var tr = window.SITE_T || function (v) { return v && typeof v === 'object' ? (v.ru || '') : (v || ''); };
var UI = window.SITE_LANG === 'en'
? { button: 'Appearance', title: 'Brightness', accent: 'Accent color', custom: 'Custom',
hue: 'Hue', sat: 'Saturation', hex: 'Color code', base: 'Default color', scale: 'Scale',
seasons: 'Seasonal decorations', seasonError: 'Could not load decorations. Try again.', reset: 'Reset appearance', lang: 'Language', buttonLang: 'Appearance and language' }
: { button: 'Оформление', title: 'Яркость темы', accent: 'Акцентный цвет', custom: 'Другое',
hue: 'Оттенок', sat: 'Насыщенность', hex: 'Код цвета', base: 'Базовый цвет', scale: 'Масштаб',
seasons: 'Сезонные украшения', seasonError: 'Не удалось загрузить украшения. Попробуйте ещё раз.', reset: 'Сбросить оформление', lang: 'Язык', buttonLang: 'Оформление и язык' };
var btn = document.querySelector('.theme-toggle');
var panel = document.querySelector('[data-section="panel"]');
if (!T || !btn || !panel) return;
btn.setAttribute('aria-label', UI.button);
var langSw = document.querySelector('[data-bind="lang-switch"]');
var hasLang = !!(window.SITE_HAS_EN && langSw);
var langGo = null;
if (hasLang) {
var EN = window.SITE_LANG === 'en';
btn.setAttribute('aria-label', UI.buttonLang);
var badge = btn.querySelector('.theme-toggle__lang');
if (badge) badge.textContent = EN ? 'RU' : 'EN';
var item = function (code, label, on) {
return on
? '<span class="lang-seg__item is-on" lang="' + code + '" aria-current="true">' + label + '</span>'
: '<a class="lang-seg__item" lang="' + code + '" hreflang="' + code + '" href="#" data-lang-go>' + label + '</a>';
};
panel.insertAdjacentHTML('afterbegin',
'<div class="panel__lang">' +
'<span class="panel__cap">' + UI.lang + '</span>' +
'<div class="lang-seg" role="group" aria-label="' + UI.lang + '">' +
item('ru', 'Русский', !EN) + item('en', 'English', EN) +
'</div>' +
'</div>');
langGo = panel.querySelector('[data-lang-go]');
}
function syncLang() { if (langGo) langGo.setAttribute('href', langSw.getAttribute('href') || '/'); }
var taps = 0, lastTap = 0;
function countTap() {
var now = Date.now();
taps = now - lastTap < 450 ? taps + 1 : 1;
lastTap = now;
if (taps === 3 && window.SITE_EGGS) { taps = 0; window.SITE_EGGS.rgb(); return 3; }
return Math.min(taps, 2);
}
if (cfg.enabled === false) {
panel.remove();
btn.addEventListener('click', function () {
if (countTap() !== 1) return;
T.setLevel(T.state.level < 3 ? 3 : 1);
if (window.SITE_ON_THEME) window.SITE_ON_THEME();
});
return;
}
function esc(s) {
return String(s == null ? '' : s)
.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
.replace(/"/g, '&quot;');
}
function slot(n) { return document.querySelector('[data-bind="' + n + '"]'); }
function fill(n, html) { var el = slot(n); if (el) el.innerHTML = html; }
var range = panel.querySelector('.bright__input');
var phosphor = document.createElement('button');
phosphor.type = 'button';
phosphor.className = 'panel__phosphor';
phosphor.innerHTML = T.phosphorIcon + '<span>' + esc(tr(T.phosphorName)) + '</span>' +
'<span class="panel__phosphor-tick" aria-hidden="true">✓</span>';
slot('panel-title').parentElement.before(phosphor);
phosphor.addEventListener('click', function () { T.togglePhosphor(phosphor); });
function syncPhosphor() {
phosphor.hidden = !T.phosphorUnlocked();
phosphor.setAttribute('aria-pressed', String(T.state.phosphor));
if (phosphor.hidden && document.activeElement === phosphor) btn.focus();
}
function reserveLabelSpace() {
var groups = Array.from(document.querySelectorAll(
'.about, .bio__chips, .tile__chips, .tile__chips .chip, .feat__title, .feat__sub, .footer__more, .footer__bug, .cookie__text'
));
function heights(font) {
groups.forEach(function (el) {
el.style.fontFamily = font || (el.matches('.feat__title') ? '"Unbounded", var(--regular-font)' : 'var(--regular-font)');
});
return groups.map(function (el) { return parseFloat(getComputedStyle(el).height) || 0; });
}
groups.forEach(function (el) { el.style.minHeight = ''; });
var standard = heights();
var retro = heights('var(--phosphor-font)');
groups.forEach(function (el, i) {
el.style.fontFamily = '';
if (retro[i] !== standard[i]) el.style.minHeight = Math.ceil(Math.max(retro[i], standard[i])) + 'px';
});
}
function watchLabelSpace() {
if (!T.phosphorUnlocked()) return;
document.removeEventListener('site-eggs', watchLabelSpace);
var pending, ready = false;
function schedule() {
if (!ready) return;
cancelAnimationFrame(pending);
pending = requestAnimationFrame(reserveLabelSpace);
}
document.fonts.load('17px "IBM VGA 8x16"').then(function (faces) {
if (!faces.length) return;
return document.fonts.ready.then(function () {
ready = true;
schedule();
});
}).catch(function () {   });
window.addEventListener('resize', schedule);
document.addEventListener('site-pageview', schedule);
var page = document.querySelector('main.page');
if (page && window.ResizeObserver) {
var width;
new ResizeObserver(function (entries) {
var next = entries[0].contentRect.width;
if (next !== width) { width = next; schedule(); }
}).observe(page);
}
}
document.addEventListener('site-eggs', watchLabelSpace);
watchLabelSpace();
var title = tr(cfg.title) || UI.title;
fill('panel-title', esc(title));
fill('panel-accent-title', esc(tr(cfg.accentTitle) || UI.accent));
range.setAttribute('aria-label', title);
fill('panel-dots', T.levels.map(function () {
return '<span class="bright__dot"></span>';
}).join(''));
function renderAccents() {
var list = T.accents();
var cur = T.state;
var html = list.map(function (a, i) {
var on = !cur.custom && i === cur.accent;
return (i === 1 ? '<span class="accents__sep" aria-hidden="true" style="--i:4"></span>' : '') +
'<button class="accent' + (i === 0 ? ' accent--base' : '') + (on ? ' is-on' : '') + '" type="button"' +
' data-accent="' + i + '" style="--i:' + (i ? i + 4 : 3) + '">' +
'<span class="accent__dot" style="background:' + esc(a.accent) + '"></span>' +
'<span class="accent__name">' + esc(i === 0 ? (tr(cfg.baseLabel) || UI.base) : tr(a.name)) + '</span>' +
'<svg class="accent__tick" viewBox="0 0 24 24" width="16" height="16" fill="none" ' +
'stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
'<path d="M4 12.5 9.5 18 20 7"/></svg>' +
'</button>';
}).join('');
html += '<button class="accent accent--custom' + (cur.custom ? ' is-on' : '') + '" type="button"' +
' style="--i:' + (list.length + 4) + '"' +
' data-custom aria-expanded="' + (picker && !picker.hidden ? 'true' : 'false') + '">' +
'<span class="accent__dot accent__dot--custom"' +
(cur.custom ? ' style="background:' + esc(cur.custom) + ';border-style:solid"' : '') + '></span>' +
'<span class="accent__name">' + esc(tr(cfg.customLabel) || UI.custom) + '</span>' +
'<svg class="accent__tick" viewBox="0 0 24 24" width="16" height="16" fill="none" ' +
'stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
'<path d="M4 12.5 9.5 18 20 7"/></svg>' +
'</button>';
fill('panel-accents', html);
}
var picker = null, pick = { h: 15, s: 64, l: 58 };
function hexToHsl(hex) {
var n = parseInt(hex.slice(1), 16);
var r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
var h = 0, l = (max + min) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
if (d) {
h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
h = (h * 60 + 360) % 360;
}
return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}
function hslToHex(h, s, l) {
s /= 100; l /= 100;
var k = function (n) { return (n + h / 30) % 12; };
var a = s * Math.min(l, 1 - l);
var f = function (n) {
var v = l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
return ('0' + Math.round(v * 255).toString(16)).slice(-2);
};
return '#' + f(0) + f(8) + f(4);
}
function cleanHex(v) {
var m = /^#?([0-9a-f]{6})$/i.exec(String(v).trim());
return m ? '#' + m[1].toLowerCase() : null;
}
function buildPicker() {
picker = document.createElement('div');
picker.className = 'picker';
picker.hidden = true;
picker.innerHTML =
'<div class="picker__top">' +
'<span class="picker__swatch" aria-hidden="true"></span>' +
'<input class="picker__hex" type="text" maxlength="7" spellcheck="false" autocomplete="off"' +
' autocapitalize="off" aria-label="' + esc(UI.hex) + '">' +
'</div>' +
'<label class="picker__label">' + esc(UI.hue) +
'<input class="picker__range picker__range--hue" type="range" min="0" max="359" step="1"></label>' +
'<label class="picker__label">' + esc(UI.sat) +
'<input class="picker__range picker__range--sat" type="range" min="10" max="100" step="1"></label>';
var box = slot('panel-accents');
box.parentNode.insertBefore(picker, box.nextSibling);
var hue = picker.querySelector('.picker__range--hue');
var sat = picker.querySelector('.picker__range--sat');
var hex = picker.querySelector('.picker__hex');
function fromSliders() {
pick.h = +hue.value; pick.s = +sat.value;
T.setCustom(hslToHex(pick.h, pick.s, pick.l));
refresh();
}
hue.addEventListener('input', fromSliders);
sat.addEventListener('input', fromSliders);
hex.addEventListener('input', function () {
var v = cleanHex(hex.value);
hex.classList.toggle('is-bad', !v && hex.value.length >= 7);
if (!v) return;
pick = hexToHsl(v);
T.setCustom(v);
refresh();
});
hex.addEventListener('blur', function () { hex.classList.remove('is-bad'); syncPicker(true); });
hex.addEventListener('keydown', function (e) { if (e.key === 'Enter') hex.blur(); });
}
function syncPicker(force) {
if (!picker) return;
var cur = T.state.custom;
if (cur && cleanHex(cur)) {
var hsl = hexToHsl(cur);
if (document.activeElement && document.activeElement.classList.contains('picker__range')) hsl = pick;
pick = hsl;
}
var color = hslToHex(pick.h, pick.s, pick.l);
picker.style.setProperty('--pick', cur || color);
picker.style.setProperty('--pick-h', pick.h);
picker.style.setProperty('--pick-l', pick.l + '%');
var hue = picker.querySelector('.picker__range--hue');
var sat = picker.querySelector('.picker__range--sat');
var hex = picker.querySelector('.picker__hex');
if (document.activeElement !== hue) hue.value = pick.h;
if (document.activeElement !== sat) sat.value = pick.s;
if (force || document.activeElement !== hex) hex.value = (cur || color).toUpperCase();
}
function showPicker(yes) {
if (!picker) buildPicker();
picker.hidden = !yes;
var b = panel.querySelector('[data-custom]');
if (b) b.setAttribute('aria-expanded', yes ? 'true' : 'false');
if (yes) syncPicker(true);
}
function syncLevel() {
range.value = T.state.level;
var el = slot('panel-level');
if (el) el.textContent = tr(T.levels[T.state.level].name);
var dots = panel.querySelectorAll('[data-bind="panel-dots"] .bright__dot');
Array.prototype.forEach.call(dots, function (d, i) {
d.classList.toggle('is-on', i === T.state.level);
});
}
var scaleRange = null;
function count() { return T.scaleCount ? T.scaleCount() : T.scales.length; }
function buildScale() {
if (!T.scales || !T.setScale) return;
var dots = slot('panel-dots');
if (!dots) return;
var A = function (cls) { return '<span class="scale__a ' + cls + '" aria-hidden="true">A</span>'; };
dots.insertAdjacentHTML('afterend',
'<div class="panel__head panel__head--gap scale__head">' +
'<span class="panel__cap">' + esc(UI.scale) + '</span>' +
'<span class="panel__level" data-bind="panel-scale"></span>' +
'</div>' +
'<div class="bright scale">' + A('scale__a--s') +
'<input class="bright__input scale__input" type="range" min="0" max="' + (count() - 1) +
'" step="1" aria-label="' + esc(UI.scale) + '">' + A('scale__a--l') +
'</div>' +
'<div class="bright__dots scale__dots" aria-hidden="true">' +
T.scales.slice(0, count()).map(function () { return '<span class="bright__dot"></span>'; }).join('') +
'</div>');
scaleRange = panel.querySelector('.scale__input');
scaleRange.addEventListener('input', function () { syncScale(+scaleRange.value); });
scaleRange.addEventListener('change', function () { T.setScale(+scaleRange.value); syncScale(); syncReset(); });
syncScale();
}
function syncScale(at) {
if (!scaleRange) return;
var i = at == null ? T.scale() : at;
if (at == null) scaleRange.value = i;
var el = slot('panel-scale');
if (el) el.textContent = Math.round(T.scales[i] * 100) + '%';
Array.prototype.forEach.call(panel.querySelectorAll('.scale__dots .bright__dot'), function (d, k) {
d.classList.toggle('is-on', k === i);
});
}
var resetBtn = null;
var seasonalKey = 'site-seasonal';
var modeKey = 'site-seasonal-mode';
var offerKey = 'site-seasonal-offer';
var offer = null, offerTimer;
function calendarPeriod() {
var now = new Date();
return Math.floor((now.getFullYear() * 12 + now.getMonth() + 1) / 3).toString();
}
function closeOffer() {
if (!offer) return;
var restoreFocus = offer.contains(document.activeElement);
offer.remove();
offer = null;
if (restoreFocus) btn.focus({ preventScroll: true });
}
function showOffer() {
if (offer || seasonSwitch.checked || document.hidden || window.self !== window.top ||
document.querySelector('.cookie, [data-consent-page], dialog[open]') || isOpen) return;
var period = calendarPeriod();
try {
if (storedSeason() || localStorage.getItem(offerKey) === period) return;
localStorage.setItem(offerKey, period);
} catch (_) { return; }
offer = document.createElement('aside');
offer.className = 'cookie';
offer.setAttribute('aria-label', UI.seasons);
offer.dataset.seasonOffer = '';
var message = document.createElement('p');
message.className = 'cookie__text';
message.textContent = english ? 'Turn on seasonal decorations?' : 'Включить сезонные украшения?';
var actions = document.createElement('div');
actions.className = 'cookie__actions';
var enable = document.createElement('button'), later = document.createElement('button');
enable.type = later.type = 'button';
enable.className = 'cookie__btn cookie__btn--main';
later.className = 'cookie__btn';
enable.textContent = english ? 'Turn on' : 'Включить';
later.textContent = english ? 'Not now' : 'Не сейчас';
enable.onclick = function () { setSeason(true, true); };
later.onclick = closeOffer;
actions.append(enable, later);
offer.append(message, actions);
document.body.appendChild(offer);
}
function scheduleOffer() {
clearTimeout(offerTimer);
offerTimer = setTimeout(showOffer, 3500);
}
var seasonSwitch = document.createElement('input');
seasonSwitch.type = 'checkbox';
seasonSwitch.setAttribute('role', 'switch');
var seasonRow = document.createElement('label');
seasonRow.className = 'panel__season';
seasonRow.append(document.createTextNode(UI.seasons), seasonSwitch);
var languageRow = panel.querySelector('.panel__lang');
panel.insertBefore(seasonRow, languageRow ? languageRow.nextSibling : panel.firstChild);
var seasonStatus = document.createElement('span');
var modeRow = document.createElement('details');
var modeSummary = document.createElement('summary');
var modeValue = document.createElement('span');
var modeChoices = document.createElement('div');
var modeIds = ['auto', 'winter', 'spring', 'summer', 'autumn'];
var english = window.SITE_LANG === 'en';
var modeTitle = english ? 'Season' : 'Сезон';
var modeLabels = english ? ['Calendar', 'Winter', 'Spring', 'Summer', 'Autumn']
: ['По календарю', 'Зима', 'Весна', 'Лето', 'Осень'];
var selectedMode = 'auto';
modeRow.className = 'panel__season-mode';
modeValue.className = 'panel__season-value';
modeSummary.append(document.createTextNode(modeTitle), modeValue);
modeChoices.className = 'panel__season-choices';
modeChoices.setAttribute('role', 'radiogroup');
modeChoices.setAttribute('aria-label', modeTitle);
var modeInputs = modeIds.map(function (id, i) {
var option = document.createElement('label');
var radio = document.createElement('input');
radio.type = 'radio';
radio.name = 'site-season-choice';
radio.value = id;
option.append(radio, document.createTextNode(modeLabels[i]));
modeChoices.appendChild(option);
return radio;
});
modeRow.append(modeSummary, modeChoices);
var modeSlot = document.createElement('div');
modeSlot.className = 'panel__season-slot';
var modeClip = document.createElement('div');
modeClip.appendChild(modeRow);
modeSlot.appendChild(modeClip);
seasonStatus.className = 'panel__season-status';
seasonStatus.setAttribute('role', 'status');
seasonRow.after(modeSlot, seasonStatus);
var seasonLoader = null, stopSeason = null, mountedMode = null;
var seasonScript = (document.currentScript && document.currentScript.dataset.seasonal) || '/assets/js/seasonal.js';
var favicon = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
var baseIcon = favicon && favicon.getAttribute('href');
var activeSeason = null;
function syncFavicon() {
if (!favicon) return;
var name = T.state.phosphor ? 'phosphor' : activeSeason;
var href = name ? '/assets/img/favicon-' + name + '.svg' : baseIcon;
if (favicon.getAttribute('href') !== href) favicon.setAttribute('href', href);
}
function setActiveSeason(season) {
activeSeason = season;
syncFavicon();
}
function selectMode(id) {
var i = modeIds.indexOf(id);
if (i < 0) i = 0;
selectedMode = modeIds[i];
modeInputs[i].checked = true;
modeValue.textContent = modeLabels[i];
}
function readMode() {
var value;
try { value = localStorage.getItem(modeKey); } catch (_) {}
selectMode(value);
}
function saveMode() {
try {
if (selectedMode === 'auto') localStorage.removeItem(modeKey);
else localStorage.setItem(modeKey, selectedMode);
} catch (_) {}
}
function storedSeason() {
try { return localStorage.getItem(seasonalKey) === '1'; } catch (_) { return false; }
}
function setSeason(on, save) {
seasonSwitch.checked = on;
if (on || save) closeOffer();
if (save) {
try { localStorage.setItem(offerKey, calendarPeriod()); } catch (_) {}
}
if (!on) modeRow.open = false;
if (!on && modeSlot.contains(document.activeElement)) seasonSwitch.focus({ preventScroll: true });
modeSlot.inert = !on;
modeSlot.classList.toggle('is-visible', on);
seasonStatus.textContent = '';
if (save) {
try {
if (on) localStorage.setItem(seasonalKey, '1');
else localStorage.removeItem(seasonalKey);
} catch (_) {}
}
syncReset();
if (!on) {
if (stopSeason) stopSeason();
stopSeason = null;
setActiveSeason(null);
return;
}
if (window.SITE_SEASONS) {
if (!stopSeason || mountedMode !== selectedMode) {
if (stopSeason) stopSeason();
mountedMode = selectedMode;
stopSeason = window.SITE_SEASONS(mountedMode, setActiveSeason);
}
} else if (!seasonLoader) {
seasonLoader = document.createElement('script');
seasonLoader.src = seasonScript;
seasonLoader.onload = function () {
if (seasonSwitch.checked && window.SITE_SEASONS) setSeason(true, false);
};
seasonLoader.onerror = function () {
seasonLoader.remove();
seasonLoader = null;
if (seasonSwitch.checked) {
setSeason(false, true);
seasonStatus.textContent = UI.seasonError;
}
};
document.head.appendChild(seasonLoader);
}
}
seasonSwitch.addEventListener('change', function () { setSeason(seasonSwitch.checked, true); });
modeChoices.addEventListener('change', function (event) {
selectMode(event.target.value);
saveMode();
setSeason(seasonSwitch.checked, false);
});
function dismissModes() {
modeRow.open = false;
modeSummary.focus({ preventScroll: true });
}
modeChoices.addEventListener('click', function (event) {
if (event.detail > 0 && event.target.closest('label')) {
queueMicrotask(function () { if (modeRow.open) dismissModes(); });
}
});
modeRow.addEventListener('keydown', function (event) {
if (modeRow.open && (event.key === 'Escape' ||
(event.key === 'Enter' && modeChoices.contains(event.target)))) {
event.preventDefault();
event.stopPropagation();
dismissModes();
}
});
modeRow.addEventListener('focusout', function (event) {
if (event.relatedTarget && !modeRow.contains(event.relatedTarget)) modeRow.open = false;
});
panel.addEventListener('click', function (event) {
if (!modeRow.contains(event.target)) modeRow.open = false;
});
window.addEventListener('storage', function (event) {
if (event.key === modeKey || event.key === null) readMode();
if (event.key === seasonalKey || event.key === modeKey || event.key === null) setSeason(storedSeason(), false);
});
readMode();
setSeason(storedSeason(), false);
function buildReset() {
if (!T.reset) return;
panel.insertAdjacentHTML('beforeend',
'<button class="panel__reset" type="button" style="--i:12">' +
'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor"' +
' stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/>' +
'<path d="M4 4.5v4h4"/></svg><span>' + esc(UI.reset) + '</span></button>');
resetBtn = panel.querySelector('.panel__reset');
resetBtn.addEventListener('click', function () {
var c = center(resetBtn);
morph(c[0], c[1], function () {
selectMode('auto');
saveMode();
setSeason(false, true);
T.reset();
if (T.resetScale) T.resetScale();
if (document.documentElement.classList.contains('rgb') && window.SITE_EGGS) window.SITE_EGGS.rgb();
showPicker(false);
refresh();
syncScale();
});
});
}
function syncReset() {
if (!resetBtn) return;
var scaled = T.scale && T.scales && T.scales[T.scale()] !== 1;
resetBtn.disabled = !(seasonSwitch.checked || selectedMode !== 'auto' || T.state.touched || T.state.phosphor || scaled || document.documentElement.classList.contains('rgb'));
}
function refresh() {
syncFavicon();
syncPhosphor();
syncLevel();
renderAccents();
syncPicker();
syncReset();
if (window.SITE_ON_THEME) window.SITE_ON_THEME();
}
buildScale();
buildReset();
scheduleOffer();
document.addEventListener('site-pageview', scheduleOffer);
document.addEventListener('visibilitychange', function () { if (!document.hidden) scheduleOffer(); });
document.addEventListener('click', function (e) {
if (e.target.closest && e.target.closest('[data-consent]')) scheduleOffer();
});
window.addEventListener('storage', function (e) {
if (e.key === offerKey && e.newValue === calendarPeriod()) closeOffer();
});
refresh();
var motion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
var still = motion && motion.matches;
var wave = null, waveAnim = null, pending = null;
var FAST = 4;
function morph(x, y, fn, fade) {
if ((motion && motion.matches) || !document.startViewTransition) { fn(); return; }
if (wave) {
pending = { x: x, y: y, fn: fn, fade: fade };
if (waveAnim) waveAnim.playbackRate = FAST;
return;
}
run(x, y, fn, fade);
}
function run(x, y, fn, fade) {
var root = document.documentElement;
root.classList.add('vt-theme');
root.classList.toggle('vt-theme-fade', !!fade);
if (!fade) {
var w = window.innerWidth, h = window.innerHeight;
var r = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
root.style.setProperty('--theme-origin', x + 'px ' + y + 'px');
root.style.setProperty('--theme-radius', r + 'px');
}
function clear() {
root.classList.remove('vt-theme', 'vt-theme-fade');
root.style.removeProperty('--theme-origin');
root.style.removeProperty('--theme-radius');
}
var done = function () {
wave = null; waveAnim = null;
clear();
if (pending) { var p = pending; pending = null; morph(p.x, p.y, p.fn, p.fade); }
};
try { wave = document.startViewTransition(fn); }
catch (e) { clear(); fn(); return; }
if (!fade) {
wave.ready.then(function () {
waveAnim = document.getAnimations().find(function (animation) { return animation.animationName === 'themeReveal'; });
if (pending && waveAnim) waveAnim.playbackRate = FAST;
}).catch(function () {});
}
wave.finished.then(done, done);
}
function center(el) {
var b = el.getBoundingClientRect();
return [b.left + b.width / 2, b.top + b.height / 2];
}
T.togglePhosphor = function (control) {
if (pending && pending.fade) { pending = null; return; }
var on = !T.state.phosphor;
var c = center(control);
var fontReady = on && document.fonts ? document.fonts.load('17px "IBM VGA 8x16"').catch(function () {}) : null;
morph(c[0], c[1], function () {
T.setPhosphor(!T.state.phosphor);
return fontReady;
}, true);
};
function chooseLevel(v) {
var b = range.getBoundingClientRect(), max = +range.max || 1;
var x = b.left + 10.5 + (b.width - 21) * v / max;
morph(x, b.top + b.height / 2, function () { T.setLevel(v); refresh(); });
}
range.addEventListener('input', function () { chooseLevel(+range.value); });
panel.addEventListener('click', function (e) {
var c = e.target.closest && e.target.closest('[data-custom]');
if (c) {
var opening = !picker || picker.hidden;
if (opening && !T.state.custom) {
var now = T.current && T.current();
var start = now && cleanHex(now.accent) || hslToHex(pick.h, pick.s, pick.l);
pick = hexToHsl(start);
T.setCustom(start);
}
showPicker(opening);
refresh();
return;
}
var b = e.target.closest && e.target.closest('[data-accent]');
if (b) chooseAccent(b);
});
function chooseAccent(b) {
var i = +b.dataset.accent, dot = b.querySelector('.accent__dot') || b, c = center(dot);
morph(c[0], c[1], function () {
T.setAccent(i);
showPicker(false);
refresh();
var now = panel.querySelector('[data-accent="' + i + '"]');
if (now) now.classList.add('just-on');
});
}
var isOpen = false, tOpen = 0, tClose = 0;
function open(yes) {
isOpen = yes;
if (!yes) modeRow.open = false;
clearTimeout(tOpen); clearTimeout(tClose);
if (yes) {
closeOffer();
syncLang();
panel.classList.remove('is-closing');
panel.hidden = false;
panel.classList.add('is-opening');
tOpen = setTimeout(function () { panel.classList.remove('is-opening'); }, 900);
} else if (!panel.hidden) {
panel.classList.remove('is-opening');
if (still) { panel.hidden = true; }
else {
panel.classList.add('is-closing');
tClose = setTimeout(function () { panel.hidden = true; panel.classList.remove('is-closing'); }, 200);
}
}
btn.setAttribute('aria-expanded', yes ? 'true' : 'false');
btn.classList.toggle('is-open', yes);
}
btn.addEventListener('click', function (e) {
e.stopPropagation();
var n = countTap();
if (n === 3) { open(false); return; }
if (n === 2) return;
open(!isOpen);
});
document.addEventListener('site-theme', refresh);
document.addEventListener('site-eggs', syncPhosphor);
panel.addEventListener('click', function (e) { e.stopPropagation(); });
function inside(el, event) {
var r = el.getBoundingClientRect();
return event.clientX >= r.left && event.clientX < r.right &&
event.clientY >= r.top && event.clientY < r.bottom;
}
document.addEventListener('mousedown', function (e) {
if (wave && e.button === 0 && e.target === document.documentElement) e.preventDefault();
});
document.addEventListener('click', function (e) {
if (!isOpen) return;
if (e.target === document.documentElement && e.detail && inside(panel, e)) {
if (inside(phosphor, e)) return T.togglePhosphor(phosphor);
if (inside(range, e)) {
var dots = panel.querySelectorAll('[data-bind="panel-dots"] .bright__dot');
var nearest = Infinity, level = +range.value;
dots.forEach(function (dot, i) {
var distance = Math.abs(center(dot)[0] - e.clientX);
if (distance < nearest) { nearest = distance; level = i; }
});
return chooseLevel(level);
}
var accent = Array.from(panel.querySelectorAll('[data-accent]')).find(function (el) { return inside(el, e); });
if (accent) chooseAccent(accent);
return;
}
open(false);
});
document.addEventListener('keydown', function (e) {
if (e.key === 'Escape' && isOpen) { open(false); btn.focus(); }
});
var backTop = document.createElement('button');
backTop.type = 'button';
backTop.className = 'back-top';
backTop.title = tr({ ru: 'Наверх', en: 'Back to top' });
backTop.setAttribute('aria-label', backTop.title);
backTop.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
'<path d="M12 20V4m-7 7 7-7 7 7"/></svg>';
document.body.appendChild(backTop);
function updateBackTop() {
backTop.classList.toggle('is-visible', window.scrollY > Math.min(480, window.innerHeight * .75));
}
backTop.addEventListener('click', function (event) {
if (event.detail === 0) btn.focus({ preventScroll: true });
window.scrollTo({ top: 0, behavior: motion && motion.matches ? 'instant' : 'smooth' });
});
window.addEventListener('scroll', updateBackTop, { passive: true });
window.addEventListener('resize', updateBackTop);
window.addEventListener('pageshow', updateBackTop);
updateBackTop();
var mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
if (mq && mq.addEventListener) {
mq.addEventListener('change', function () { if (!T.state.ownLevel) refresh(); });
}
})();
