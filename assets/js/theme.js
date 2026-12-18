(function () {
try {
var KEY = 'site-lang';
document.addEventListener('click', function (e) {
var a = e.target.closest && e.target.closest('a.lang-toggle[hreflang], a.lang-seg__item[hreflang]');
if (!a) return;
try { localStorage.setItem(KEY, a.getAttribute('hreflang')); } catch (x) {}
}, true);
if (document.documentElement.lang !== 'ru') return;
var alt = document.querySelector('link[rel="alternate"][hreflang="en"]');
if (!alt) return;
var saved = null;
try { saved = localStorage.getItem(KEY); } catch (x) {}
if (saved === 'ru') return;
if (saved !== 'en') {
var ua = navigator.userAgent || '';
if (navigator.webdriver || /bot|crawl|spider|slurp|google|yandex|bing|baidu|duckduck|mail\.ru|telegram|whatsapp|vkshare|facebook|twitter|linkedin|preview|headless|lighthouse|pagespeed/i.test(ua)) return;
var langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''])
.map(function (l) { return String(l).toLowerCase(); });
if (!langs[0] || langs.some(function (l) { return /^(ru|be|uk|kk|ky|uz|tg)\b/.test(l); })) return;
if (document.referrer) {
try { if (new URL(document.referrer).host === location.host) return; } catch (x) {}
}
}
var to = new URL(alt.getAttribute('href'), location.href);
if (to.pathname === location.pathname) return;
location.replace(to.pathname + location.search + location.hash);
} catch (e) {}
})();
(function () {
'use strict';
if (document.querySelector('link[data-home][rel="stylesheet"]') && document.fonts && document.fonts.load) {
document.fonts.load('800 16px UnboundedHome', 'Аa').catch(function () {});
document.fonts.load('400 16px OnestHome', 'Аa').catch(function () {});
}
var LEVELS = [
{ name: { ru: 'Ночь', en: 'Night' },       dark: true,  glow: .85,
bg: [20, 22,  4], card: [20, 20,  8], text: [26, 55, 93], dim: [24, 22, 62], faint: [23, 16, 46] },
{ name: { ru: 'Тёмная', en: 'Dark' },      dark: true,  glow: 1,
bg: [20, 21,  9], card: [20, 19, 13], text: [26, 55, 92], dim: [24, 24, 66], faint: [23, 16, 50] },
{ name: { ru: 'Сумерки', en: 'Dusk' },     dark: true,  glow: .8,
bg: [22, 18, 17], card: [22, 16, 23], text: [28, 45, 91], dim: [24, 20, 71], faint: [23, 14, 57] },
{ name: { ru: 'Светлая', en: 'Light' },    dark: false, glow: 1,
bg: [33, 45, 91], card: [34, 100, 98.5], text: [24, 26, 13], dim: [24, 19, 40], faint: [24, 17, 54] },
{ name: { ru: 'Дневная', en: 'Daylight' }, dark: false, glow: .5,
bg: [36, 30, 95], card: [0, 0, 100], text: [24, 28, 12], dim: [24, 18, 38], faint: [24, 16, 52] }
];
var PHOSPHOR_LEVEL = {
name: { ru: 'Люминофор', en: 'Phosphor' }, dark: true, glow: .46,
bg: [20, 30, 6], card: [20, 30, 11], text: [20, 45, 92],
dim: [20, 28, 73], faint: [20, 25, 60]
};
var PHOSPHOR_ACCENT = { name: PHOSPHOR_LEVEL.name, accent: '#83e4ae', accent2: '#a6edc5' };
var FALLBACK_ACCENTS = [
{ name: 'Терракота', accent: '#d9744f', accent2: '#e8a04b' }
];
function accents() {
var a = ((window.SITE_CONFIG || {}).appearance || {}).accents;
return (a && a.length) ? a : FALLBACK_ACCENTS;
}
function hsl(c, shift) {
return 'hsl(' + c[0] + ', ' + c[1] + '%, ' + (c[2] + (shift || 0)) + '%)';
}
function hexToRgb(s) {
s = String(s || '').trim().replace('#', '');
if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
if (!/^[0-9a-f]{6}$/i.test(s)) return null;
return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}
function rgba(hex, a) {
var c = hexToRgb(hex);
return c ? 'rgba(' + c[0] + ', ' + c[1] + ', ' + c[2] + ', ' + a + ')' : 'transparent';
}
function luminance(rgb) {
var linear = rgb.map(function (v) {
var c = v / 255;
return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
});
return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}
function toneRgb(color) {
var c = tone(color), h = c[0] / 30, l = c[2] / 100;
var a = c[1] / 100 * Math.min(l, 1 - l);
return [0, 8, 4].map(function (n) {
var k = (n + h) % 12;
return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
});
}
function readable(rgb, background, dark) {
function enough(c) {
var ratio = (luminance(c) + .05) / (background + .05);
return dark ? ratio >= 4.6 : ratio <= 1 / 4.6;
}
function mix(k) {
return rgb.map(function (v) { return Math.round(v + ((dark ? 255 : 0) - v) * k); });
}
if (!enough(rgb)) {
var lo = 0, hi = 1;
for (var i = 0; i < 9; i++) {
var mid = (lo + hi) / 2;
if (enough(mix(mid))) hi = mid;
else lo = mid;
}
rgb = mix(hi);
}
return 'rgb(' + rgb.join(', ') + ')';
}
function buttonGradient(first, second) {
var colors = [hexToRgb(first), hexToRgb(second)];
if (!colors[0] || !colors[1]) return ['#3864a0', '#4374af'];
function scaled(rgb, scale) {
return rgb.map(function (v) { return Math.round(v * scale); });
}
var limit = 1.05 / 4.6 - 0.05;
var scale = 1;
if (colors.some(function (c) { return luminance(c) > limit; })) {
var low = 0, high = 1;
for (var i = 0; i < 9; i++) {
var mid = (low + high) / 2;
if (colors.every(function (c) { return luminance(scaled(c, mid)) <= limit; })) low = mid;
else high = mid;
}
scale = low;
}
return colors.map(function (c) { return 'rgb(' + scaled(c, scale).join(', ') + ')'; });
}
function hue(hex) {
var c = hexToRgb(hex);
if (!c) return 22;
var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
if (!d) return 22;
if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
else if (mx === g) h = (b - r) / d + 2;
else h = (r - g) / d + 4;
return h * 60;
}
function systemLevel() {
var dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
return dark ? 1 : 3;
}
var state = { level: null, accent: 0, custom: null, touched: false, ownLevel: false };
try {
var raw = localStorage.getItem('appearance');
if (raw) {
var saved = JSON.parse(raw);
if (typeof saved.level === 'number') { state.level = saved.level; state.ownLevel = true; }
if (typeof saved.accent === 'number') state.accent = saved.accent;
if (typeof saved.accentHex === 'string') {
var at = accents().map(function (a) { return String(a.accent).toLowerCase(); })
.indexOf(saved.accentHex.toLowerCase());
if (at >= 0) state.accent = at;
}
if (typeof saved.custom === 'string') state.custom = saved.custom;
state.touched = true;
}
} catch (e) {}
if (state.level === null) {
var mode = ((window.SITE_CONFIG || {}).meta || {}).theme || 'auto';
state.level = mode === 'dark' ? 1 : mode === 'light' ? 3 : systemLevel();
}
state.level = Math.max(0, Math.min(LEVELS.length - 1, state.level));
var eggKey = 'site-egg-found-';
var phosphorKey = 'site-theme-phosphor';
var eggs = (((window.SITE_CONFIG || {}).siteInfo || {}).eggs || []).filter(function (egg) {
return egg && egg.id;
});
var sessionFinds = new Set();
function readFlag(key) {
try { return localStorage.getItem(key) === '1'; } catch (e) { return false; }
}
function eggFound(id) { return sessionFinds.has(id) || readFlag(eggKey + id); }
function phosphorUnlocked() {
return eggs.length > 0 && eggs.every(function (egg) { return eggFound(egg.id); });
}
state.phosphor = readFlag(phosphorKey) && phosphorUnlocked();
function savePhosphor(on) {
state.phosphor = on;
try {
if (on) localStorage.setItem(phosphorKey, '1');
else localStorage.removeItem(phosphorKey);
} catch (e) {}
}
function themeChanged() { document.dispatchEvent(new Event('site-theme')); }
function currentAccent() {
if (state.phosphor) return PHOSPHOR_ACCENT;
if (state.custom) return { name: 'Свой', accent: state.custom, accent2: state.custom };
var list = accents();
return list[Math.max(0, Math.min(list.length - 1, state.accent))] || list[0];
}
var BASE_HUE = 16;
var turn = 0, calm = 1;
function tone(c) {
var h = ((c[0] + turn) % 360 + 360) % 360;
return [Math.round(h), Math.round(c[1] * calm * 10) / 10, c[2]];
}
function apply() {
var root = document.documentElement;
var s = root.style;
var lv = state.phosphor ? PHOSPHOR_LEVEL : LEVELS[state.level];
var ac = currentAccent();
var dark = lv.dark;
var rgb = hexToRgb(ac.accent);
var grey = !rgb || Math.max(rgb[0], rgb[1], rgb[2]) - Math.min(rgb[0], rgb[1], rgb[2]) < 12;
turn = grey ? 0 : hue(ac.accent) - BASE_HUE;
var dist = Math.abs(((turn % 360) + 540) % 360 - 180);
calm = 1 - (dark ? .4 : .12) * dist / 180;
root.dataset.theme = dark ? 'dark' : 'light';
root.toggleAttribute('data-phosphor', state.phosphor);
s.setProperty('--bg', hsl(tone(lv.bg)));
s.setProperty('--card', hsl(tone(lv.card)));
s.setProperty('--card-hover', hsl(tone(lv.card), dark ? 4 : 1));
s.setProperty('--text', hsl(tone(lv.text)));
s.setProperty('--text-dim', hsl(tone(lv.dim)));
var contrastBase = luminance(toneRgb(dark ? lv.card : lv.bg));
s.setProperty('--text-faint', readable(toneRgb(lv.faint), contrastBase, dark));
s.setProperty('--accent-text', readable(rgb || toneRgb(lv.dim), contrastBase, dark));
var t = tone([BASE_HUE + 8, 100, 0])[0], sc = Math.round(34 * calm);
var ink = function (l, a) { return 'hsla(' + t + ', ' + sc + '%, ' + l + '%, ' + a + ')'; };
s.setProperty('--stroke', dark ? 'hsla(' + t + ', ' + Math.round(100 * calm) + '%, 89%, .10)' : ink(36, .14));
s.setProperty('--shadow', dark ? '0 2px 4px rgba(0, 0, 0, .2)' : '0 2px 4px ' + ink(36, .05));
s.setProperty('--shadow-lift', dark ? '0 12px 28px -10px rgba(0, 0, 0, .5)'
: '0 12px 28px -10px ' + ink(36, .26));
s.setProperty('--tile-shadow', dark
? '0 1px 0 rgba(255, 255, 255, .04) inset, 0 16px 32px -20px rgba(0, 0, 0, .65)'
: '0 1px 0 rgba(255, 255, 255, .8) inset, 0 14px 30px -22px hsla(' + (t - 4) + ', ' + Math.round(60 * calm) + '%, 20%, .45)');
var button = buttonGradient(ac.accent, ac.accent2 || ac.accent);
s.setProperty('--btn-fill', button[0]);
s.setProperty('--btn-fill-2', button[1]);
s.setProperty('--accent', ac.accent);
s.setProperty('--accent-2', ac.accent2 || ac.accent);
s.setProperty('--tint', rgba(ac.accent, dark ? .15 : .1));
s.setProperty('--stroke-hover', rgba(ac.accent, dark ? .5 : .42));
var h = Math.round(hue(ac.accent));
var sat = dark ? 62 : 78;
var k = lv.glow == null ? 1 : lv.glow;
var a = function (v) { return Math.round(v * k * 1000) / 1000; };
s.setProperty('--glow-1', 'hsla(' + (h + 6) + ', ' + sat + '%, 68%, ' + a(dark ? .20 : .34) + ')');
s.setProperty('--glow-2', 'hsla(' + (h - 16) + ', ' + sat + '%, 72%, ' + a(dark ? .16 : .22) + ')');
s.setProperty('--glow-3', 'hsla(' + (h + 15) + ', ' + sat + '%, 70%, ' + a(dark ? .13 : .28) + ')');
}
function save() {
try {
localStorage.setItem('appearance', JSON.stringify({
level: state.ownLevel ? state.level : null, accent: state.accent, custom: state.custom,
accentHex: (accents()[state.accent] || {}).accent || ''
}));
} catch (e) {}
state.touched = true;
}
window.SITE_THEME = {
levels: LEVELS,
accents: accents,
state: state,
apply: apply,
phosphorName: PHOSPHOR_LEVEL.name,
phosphorIcon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
'<rect x="3" y="4" width="18" height="13" rx="2.5"/><path d="m7 8 2.5 2.5L7 13m5 0h4m-7 7h6"/></svg>',
phosphorUnlocked: phosphorUnlocked,
eggs: eggs,
eggFound: eggFound,
rememberEgg: function (id) {
if (eggFound(id)) return;
try { localStorage.setItem(eggKey + id, '1'); } catch (e) { sessionFinds.add(id); }
document.dispatchEvent(new Event('site-eggs'));
},
setPhosphor: function (on) {
if (on && !phosphorUnlocked()) return;
if (state.phosphor === on) return;
savePhosphor(on);
apply();
themeChanged();
},
setLevel: function (i) {
if (state.phosphor) savePhosphor(false);
state.level = Math.max(0, Math.min(LEVELS.length - 1, i));
state.ownLevel = true;
save(); apply();
},
setAccent: function (i) {
state.accent = i; state.custom = null;
save(); apply();
},
setCustom: function (hex) {
state.custom = hex;
save(); apply();
},
current: currentAccent,
reset: function () {
try { localStorage.removeItem('appearance'); } catch (e) {}
var mode = ((window.SITE_CONFIG || {}).meta || {}).theme || 'auto';
state.level = mode === 'dark' ? 1 : mode === 'light' ? 3 : systemLevel();
state.accent = 0; state.custom = null; state.touched = false; state.ownLevel = false;
var wasPhosphor = state.phosphor;
savePhosphor(false);
apply();
if (wasPhosphor) themeChanged();
}
};
apply();
window.addEventListener('storage', function (e) {
if (e.storageArea !== localStorage) return;
var progressChanged = e.key === null || e.key.indexOf(eggKey) === 0;
if (progressChanged || e.key === phosphorKey) {
var on = readFlag(phosphorKey) && phosphorUnlocked();
if (on !== state.phosphor) {
state.phosphor = on;
apply();
themeChanged();
}
}
if (progressChanged) document.dispatchEvent(new Event('site-eggs'));
});
var SCALES = [0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3];
var scaleAt = SCALES.indexOf(1);
try {
var savedScale = SCALES.indexOf(+localStorage.getItem('site-scale'));
if (savedScale >= 0) scaleAt = savedScale;
} catch (e) {}
var viewport = document.querySelector('meta[name="viewport"]');
var viewportBase = viewport ? viewport.getAttribute('content') : '';
function deviceWidth() {
var vv = window.visualViewport;
return Math.round(vv ? vv.width * vv.scale : (window.innerWidth || 1024));
}
var desktopMode = (function () {
var d = deviceWidth(), lw = document.documentElement.clientWidth || window.innerWidth || 0;
return d < 740 && lw >= 740 && lw > d * 1.3;
})();
function wide() { return desktopMode || !viewport || deviceWidth() >= 740; }
function scaleCount() {
var d = deviceWidth();
if (wide()) return SCALES.length;
var n = 0;
while (n < SCALES.length && d / SCALES[n] >= 320) n++;
return Math.max(n, SCALES.indexOf(1) + 1);
}
function setZoom(z) {
var s = document.documentElement.style;
if (z === 1) s.removeProperty('--zoom'); else s.setProperty('--zoom', String(z));
}
window.SITE_THEME.zoom = function () {
var z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--zoom'));
return z > 0 ? z : 1;
};
var lastWidth = 0;
function applyScale() {
var root = document.documentElement, d = deviceWidth();
var z = SCALES[Math.min(scaleAt, scaleCount() - 1)];
lastWidth = d;
if (wide()) {
setZoom(z);
if (viewport && viewport.getAttribute('content') !== viewportBase) viewport.setAttribute('content', viewportBase);
return;
}
setZoom(1);
var want = z === 1 ? viewportBase
: 'width=' + Math.round(d / z) + ', initial-scale=' + z + ', viewport-fit=cover';
if (viewport.getAttribute('content') !== want) viewport.setAttribute('content', want);
}
applyScale();
window.addEventListener('resize', function () {
if (Math.abs(deviceWidth() - lastWidth) > 2) applyScale();
});
window.SITE_THEME.scales = SCALES;
window.SITE_THEME.scaleCount = scaleCount;
window.SITE_THEME.scale = function () { return Math.min(scaleAt, scaleCount() - 1); };
window.SITE_THEME.resetScale = function () {
try { localStorage.removeItem('site-scale'); } catch (e) {}
scaleAt = SCALES.indexOf(1);
applyScale();
try { window.dispatchEvent(new Event('resize')); } catch (e) {}
};
window.SITE_THEME.setScale = function (i) {
scaleAt = Math.max(0, Math.min(SCALES.length - 1, i));
try { localStorage.setItem('site-scale', String(SCALES[scaleAt])); } catch (e) {}
applyScale();
try { window.dispatchEvent(new Event('resize')); } catch (e) {}
};
var mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
if (mq && mq.addEventListener) {
mq.addEventListener('change', function () {
if (state.ownLevel) return;
state.level = systemLevel();
apply();
if (window.SITE_ON_THEME) window.SITE_ON_THEME();
});
}
var root = document.documentElement;
root.classList.add('js');
var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!still) {
root.classList.add('motion');
if (!document.hidden && window.PerformanceObserver && PerformanceObserver.supportedEntryTypes &&
PerformanceObserver.supportedEntryTypes.indexOf('paint') >= 0 &&
!performance.getEntriesByType('paint').length) {
var beginEntry = function () {
painted.disconnect();
clearTimeout(paintLimit);
root.classList.remove('before-paint');
document.dispatchEvent(new Event('site-first-paint'));
};
var painted = new PerformanceObserver(beginEntry);
painted.observe({ type: 'paint', buffered: true });
root.classList.add('before-paint');
var paintLimit = setTimeout(beginEntry, 1600);
}
setTimeout(function () {
if (!root.classList.contains('motion-go')) root.classList.add('motion-fail');
}, 2500);
var crumbKey = 'site-crumb-target', returning = false;
try {
var pending = sessionStorage.getItem(crumbKey);
sessionStorage.removeItem(crumbKey);
if (pending) {
var crumb = JSON.parse(pending);
returning = crumb.path === location.pathname && Date.now() - crumb.time < 10000;
}
} catch (e) {}
document.addEventListener('click', function (e) {
if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
var link = e.target.closest && e.target.closest('.crumbs a');
if (!link || link.target || link.origin !== location.origin) return;
try {
sessionStorage.setItem(crumbKey, JSON.stringify({ path: link.pathname, time: Date.now() }));
} catch (err) {}
});
function fadeReturn() {
if (returning) root.classList.add('vt-nav', 'crumb-return');
}
if (!('onpagereveal' in window)) fadeReturn();
function pageLayer(e, name) {
if (!e.viewTransition) return;
root.classList.add(name);
function clear() { root.classList.remove(name); }
e.viewTransition.finished.then(clear, clear);
}
window.addEventListener('pageswap', function (e) {
root.classList.remove('vt-enter');
pageLayer(e, 'vt-leave');
});
window.addEventListener('pagereveal', function (e) {
root.classList.remove('vt-leave');
if (!e.viewTransition) { fadeReturn(); return; }
root.classList.add('vt-nav');
e.viewTransition.ready.catch(fadeReturn);
pageLayer(e, 'vt-enter');
});
}
})();
