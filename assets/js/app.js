(function () {
'use strict';
var C = window.SITE_CONFIG;
if (!C) {
document.body.innerHTML = '<p style="padding:40px;font:16px sans-serif">' +
'Не найден assets/js/config.js</p>';
return;
}
var LANG = window.SITE_LANG || 'ru';
var T = window.SITE_T || function (v) { return v && typeof v === 'object' ? (v.ru || '') : (v || ''); };
var B = document.body;
var PAGE = B.getAttribute('data-page') || 'home';
if (!/^(portfolio|category|work|reviews|services|service|contacts|site|articles|article)$/.test(PAGE)) PAGE = 'home';
var ART = B.getAttribute('data-article') || '';
var CAT = B.getAttribute('data-cat') || '', WORK = B.getAttribute('data-work') || '';
var SVC = B.getAttribute('data-svc') || '';
function pathFor(lang, page) {
var p = '/';
if (page === 'portfolio') p = '/portfolio/';
else if (page === 'category') p = '/portfolio/' + CAT + '/';
else if (page === 'work') p = '/portfolio/' + CAT + '/' + WORK + '/';
else if (page === 'reviews') p = '/reviews/';
else if (page === 'services') p = '/services/';
else if (page === 'service') p = '/services/' + SVC + '/';
else if (page === 'contacts') p = '/contacts/';
else if (page === 'site') p = '/about-site/';
else if (page === 'articles' || page === 'article') {
var arts = (C.articles || {}).items || [];
var cur = arts.filter(function (a) { return a && a.id === ART; })[0];
if (page === 'article' && (lang !== 'en' || artHasEn(cur))) p = '/articles/' + ART + '/';
else if (lang !== 'en' || arts.some(artHasEn)) p = '/articles/';
}
return (lang === 'en' ? '/en' : '') + p;
}
var UI = {
ru: { page: 'Личная страница', links: 'Мои ссылки', now: 'Сейчас',
copy: 'Скопировать адрес', copied: 'Адрес скопирован', copyByHand: 'Скопируй адрес:',
copyNick: 'Скопировать ник', nickCopied: 'Ник скопирован',
policy: 'Конфиденциальность и куки',
bug: 'Нашли ошибку? Напишите мне', bugDraft: 'Нашёл ошибку на странице ',
bugTo: 'Нашли ошибку? Напишите в', bugOr: 'или',
reviews: 'Отзывы', reviewsAll: 'Все отзывы', reviewsMore: 'Отзывы на сайте',
reviewCase: 'К работе', reviewProjects: 'Проекты', reviewsCount: function (n) {
var k = n % 10, h = n % 100;
return n + (k === 1 && h !== 11 ? ' отзыв' : k >= 2 && k <= 4 && (h < 12 || h > 14) ? ' отзыва' : ' отзывов');
},
tabLinks: 'Ссылки', tabWorks: 'Портфолио', tabs: 'Разделы сайта', qr: 'QR-код сайта', aboutSite: 'О сайте',
services: 'Услуги', servicesHeading: 'Услуги и цены', deal: 'по договорённости', order: 'Как заказать',
write: 'Написать в Telegram', writeVk: 'Написать в ВК', writeMax: 'Написать в MAX', seller: 'Исполнитель', inn: 'ИНН', offer: 'Договор-оферта',
other: { code: 'EN', lang: 'en', title: 'English version' } },
en: { page: 'Personal page', links: 'My links', now: 'Now',
copy: 'Copy address', copied: 'Address copied', copyByHand: 'Copy the address:',
copyNick: 'Copy username', nickCopied: 'Username copied',
policy: 'Privacy & cookies',
bug: 'Found a bug? Let me know', bugDraft: 'Found a bug on the page ',
bugTo: 'Found a bug? Message me on', bugOr: 'or',
reviews: 'Reviews', reviewsAll: 'All reviews', reviewsMore: 'Reviews on this site',
reviewCase: 'See the work', reviewProjects: 'Projects', reviewsCount: function (n) { return n + (n === 1 ? ' review' : ' reviews'); },
tabLinks: 'Links', tabWorks: 'Portfolio', tabs: 'Site sections', qr: 'QR code of the site', aboutSite: 'About this site',
services: 'Services', servicesHeading: 'Services and prices', deal: 'by agreement', order: 'How to order',
write: 'Message me on Telegram', writeVk: 'Message me on VK', writeMax: 'Message me on MAX', seller: 'Contractor', inn: 'TIN', offer: 'Public offer (in Russian)',
other: { code: 'RU', lang: 'ru', title: 'Русская версия' } }
}[LANG];
var P = C.portfolio || {};
var HAS_WORKS = P.enabled !== false && ((P.items || []).length > 0 || P.showEmpty === true);
var HAS_REVIEWS = !!(C.reviews && C.reviews.enabled !== false && (C.reviews.items || []).length);
var HAS_SERVICES = !!(C.services && C.services.enabled !== false && (C.services.pages || []).length);
function asset(p) {
p = String(p || '');
return !p || /^([a-z]+:|\/)/i.test(p) ? p : '/' + p;
}
var ICONS = window.SITE_ICONS || {};
var ICONS_LINE = {
link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3A5 5 0 0 0 13.4 3.4l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7"/>',
arrow: '<path d="M5 12h13M12.5 6l6 6-6 6"/>',
copy: '<rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5.5 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v.5"/>',
check: '<path d="M4 12.5 9.5 18 20 7"/>',
cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx=".8"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
gpu: '<rect x="2.5" y="6" width="19" height="11" rx="2"/><circle cx="9" cy="11.5" r="3"/><circle cx="16" cy="11.5" r="1.6"/><path d="M5 17v2.5M8 17v2.5"/>',
board: '<rect x="4" y="3.5" width="16" height="17" rx="2"/><rect x="7" y="6.5" width="5" height="5" rx="1"/><path d="M15 6.5v8M7 15h5M7 17.5h9"/>',
ram: '<rect x="2.5" y="8" width="19" height="7" rx="1.2"/><path d="M6 11h2M10 11h2M14 11h2M5 15v2.5M9 15v2.5M15 15v2.5M19 15v2.5"/>',
drive: '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 7v10"/><circle cx="16.5" cy="12" r="1.3"/>',
fan: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="1.6"/><path d="M12 10.4c0-3 1-4.5 3.2-4.6M13.6 12c3 0 4.5 1 4.6 3.2M12 13.6c0 3-1 4.5-3.2 4.6M10.4 12c-3 0-4.5-1-4.6-3.2"/>',
power: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M13 8.5l-3 4h4l-3 4"/>',
tower: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M9 6h6M9 8.5h6"/><circle cx="12" cy="15" r="2.6"/>',
laptop: '<rect x="4.5" y="5" width="15" height="10.5" rx="1.6"/><path d="M2.5 19h19"/>',
search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4 20.5 20.5"/>',
camera: '<path d="M3.5 8.5a2 2 0 0 1 2-2h2.2l1.6-2.2h5.4l1.6 2.2h2.2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.6"/>',
article: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
post: '<rect x="4" y="3" width="16" height="18" rx="3"/><rect x="7" y="6" width="10" height="6.5" rx="1.2"/><path d="M7 15.5h10M7 18.2h6"/>',
lens: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M10.2 10.4a2.4 2.4 0 0 1 1.8-1"/>',
mic: '<rect x="9" y="3" width="6" height="11.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/>',
light: '<path d="M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.1V16h5v-.1c0-.8.4-1.6 1.1-2.1A6 6 0 0 0 12 3z"/>',
tripod: '<rect x="8" y="3" width="8" height="5" rx="1.2"/><path d="M12 8v4M12 12l-5.5 9M12 12l5.5 9M12 12v9"/>',
calc: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><rect x="8" y="5.5" width="8" height="4" rx=".8"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/>',
layers: '<path d="M12 3.5 21 8l-9 4.5L3 8z"/><path d="M3 12.5l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5"/>',
code: '<path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15"/>',
pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
cake: '<path d="M4.5 20.5h15v-6a2 2 0 0 0-2-2h-11a2 2 0 0 0-2 2z"/><path d="M4.5 16c1.5 1.2 3 1.2 4.5 0s3-1.2 4.5 0 3 1.2 4.5 0 1.5-1 1.5-1M12 12.5V9.5"/><path d="M12 7.5c-.9 0-1.4-.8-1-1.6L12 4l1 1.9c.4.8-.1 1.6-1 1.6z"/>',
cap: '<path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4M21.5 9.5v5"/>',
work: '<rect x="3" y="7.5" width="18" height="12" rx="2.5"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3 12.5h18"/>',
terminal: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="m7 10 3 2.5L7 15M12.5 15H17"/>',
qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.5v2.5M20 14v2.5M14 20h2.5M19.5 19.5h.5v.5"/>',
cup: '<path d="M4.5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M15.5 11.5h1.2a2.4 2.4 0 0 1 0 4.8h-1.5"/><path d="M8.5 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3"/>',
bread: '<path d="M5.2 18.8c-2.2-2.2.2-7 4.7-11.5s9.3-6.9 11.5-4.7-.2 7-4.7 11.5-9.3 6.9-11.5 4.7z"/><path d="M8.5 12.5l2 2M11.5 9.5l2 2M14.5 6.5l2 2"/>',
gamepad: '<path d="M7.5 7h9a5 5 0 0 1 5 5v.5a4.5 4.5 0 0 1-8 2.8l-.3-.3h-2.4l-.3.3a4.5 4.5 0 0 1-8-2.8V12a5 5 0 0 1 5-5z"/><path d="M7.5 10v4M5.5 12h4"/><circle cx="15.5" cy="11" r=".6"/><circle cx="17.5" cy="13" r=".6"/>',
sparkle: '<path d="M12 3.5l1.8 4.7 4.7 1.8-4.7 1.8L12 16.5l-1.8-4.7L5.5 10l4.7-1.8z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
video: '<rect x="3" y="6.5" width="13" height="11" rx="2.5"/><path d="M16 11l5-3v8l-5-3"/>',
more: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
chat: '<path d="M20.5 11.5a8.5 8.5 0 0 1-12.3 7.6L3.5 20.5l1.4-4.5a8.5 8.5 0 1 1 15.6-4.5z"/><path d="M8.5 11.5h7M8.5 14.5h4"/>',
shield: '<path d="M12 3l7 3v5.5c0 4.3-2.9 7.7-7 9.5-4.1-1.8-7-5.2-7-9.5V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
verified: '<circle cx="9" cy="8.5" r="3.5"/><path d="M3 19.5c.8-3 3.2-4.8 6-4.8 1.3 0 2.5.4 3.5 1.1"/><path d="M15 16l2 2 4-4"/>',
calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
out: '<path d="M7 17 17 7"/><path d="M8.5 7H17v8.5"/>',
browser: '<rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M3 9.5h18M6.5 7h.01M9 7h.01"/>',
megaphone: '<path d="M4 10v4h3l6 4.5v-13L7 10H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
bug: '<rect x="8" y="6" width="8" height="14" rx="4"/><path d="M12 11v9M8 13H4.5M19.5 13H16M8 17.5 5 19.5M16 17.5l3 2M8 9.5 5 7.5M16 9.5l3-2M10 6.5 9 4M14 6.5 15 4"/>'
};
function icon(name, size, cls) {
var attrs = (cls ? ' class="' + cls + '"' : '') +
' viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true"';
if (ICONS[name]) {
return '<svg' + attrs + ' fill="currentColor"><g>' + ICONS[name] + '</g></svg>';
}
return '<svg' + attrs + ' fill="none" stroke="currentColor" stroke-width="1.8"' +
' stroke-linecap="round" stroke-linejoin="round">' +
(ICONS_LINE[name] || ICONS_LINE.link) + '</svg>';
}
function normalizeIcons() {
var BOX = 24;
var TARGET = 20 * 20;
var list = document.querySelectorAll('.link__icon svg > g');
Array.prototype.forEach.call(list, function (g) {
var b;
try { b = g.getBBox(); } catch (e) { return; }
if (!b || !b.width || !b.height) return;
var k = Math.sqrt(TARGET / (b.width * b.height));
k = Math.min(k, BOX / b.width, BOX / b.height);
var dx = BOX / 2 - (b.x + b.width / 2) * k;
var dy = BOX / 2 - (b.y + b.height / 2) * k;
g.setAttribute('transform',
'translate(' + dx.toFixed(3) + ' ' + dy.toFixed(3) + ') scale(' + k.toFixed(4) + ')');
});
}
function esc(s) {
return String(s == null ? '' : s)
.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
.replace(/"/g, '&quot;');
}
function typo(s) {
return String(s == null ? '' : s)
.replace(/(^|[\s(«])([а-яё]{1,2})\s+/gi, '$1$2 ')
.replace(/\s+—/g, ' —');
}
function slot(n) { return document.querySelector('[data-bind="' + n + '"]'); }
function fill(n, html) { var el = slot(n); if (el) el.innerHTML = html; }
function setMeta(attr, key, val) {
var el = document.querySelector('meta[' + attr + '="' + key + '"]');
if (el) el.setAttribute('content', val);
}
function applyMeta() {
var m = C.meta || {}, h = C.hero || {};
var title = T(m.title) || T(h.name) || UI.page;
var desc = T(m.description) || T(h.bio).replace(/\n/g, ' ');
document.title = title;
setMeta('name', 'description', desc);
setMeta('property', 'og:title', title);
setMeta('property', 'og:description', desc);
setMeta('name', 'twitter:title', title);
setMeta('name', 'twitter:description', desc);
if (m.favicon) {
var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
'<text y=".9em" font-size="88">' + m.favicon + '</text></svg>';
var link = document.querySelector('link[rel="icon"]');
if (link) link.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
}
}
function initials(name) {
var parts = String(name || '').trim().split(/\s+/).slice(0, 2);
return parts.map(function (p) { return p.charAt(0); }).join('').toUpperCase() || '·';
}
function renderHero() {
var intro = document.querySelector('.intro');
if (!intro) return;
var h = C.hero || {};
var name = T(h.name);
var photo = asset(h.avatar);
var compact = PAGE !== 'home';
intro.classList.toggle('intro--compact', compact);
var ready = slot('avatar') && slot('avatar').querySelector('img');
if (!(photo && ready && ready.getAttribute('src') === photo)) {
fill('avatar', photo
? '<img src="' + esc(photo) + '" alt="' + esc(name) + '">'
: esc(initials(name)));
}
var box = slot('avatar');
var img = box && box.querySelector('img');
if (img) {
img.alt = compact ? '' : name;
img.onerror = function () { box.textContent = initials(name); };
if (img.complete && !img.naturalWidth) img.onerror();
}
qrButton();
renderHeroRating(intro);
if (compact) {
var heading = PAGE === 'services' ? UI.servicesHeading
: PAGE === 'portfolio' ? (T(P.title) || UI.tabWorks)
: (T((C.reviews || {}).title) || UI.reviews);
fill('name', esc(heading));
fill('status', esc(name));
['nick', 'about', 'role', 'bio'].forEach(function (key) { fill(key, ''); });
return;
}
fill('status', esc(T(h.status)));
fill('name', String(name).trim().split(/\s+/).map(function (w) {
return '<span class="name__line">' + esc(w) + '</span>';
}).join(' '));
fill('nick', esc(T(h.nick)));
fill('role', esc(T(h.role)));
fill('bio', String(T(h.bio)).split('\n').filter(function (s) { return s.trim(); })
.map(function (s) {
s = s.trim();
if (/\s·\s/.test(s)) {
var chips = s.split(/\s*·\s*/).filter(Boolean).map(function (c, i) {
var ic = (h.bioIcons || [])[i];
return '<span class="chip">' + (ic ? icon(ic, 16) : '') + esc(typo(c)) + '</span>';
});
return '<span class="bio__chips">' + chips.slice(0, -2).join('') +
'<span class="bio__chip-pair">' + chips.slice(-2).join('') + '</span></span>';
}
return '<span class="bio__line">' + esc(typo(s)) + '</span>';
}).join('') + (HAS_SERVICES || C.contacts
? '<span class="intro__actions">' +
(HAS_SERVICES ? '<a class="cta-btn intro__services" href="' + pathFor(LANG, 'services') + '">' +
esc(UI.servicesHeading) + icon('arrow', 16) + '</a>' : '') +
(C.contacts ? '<a class="cta-btn intro__contacts" href="' + pathFor(LANG, 'contacts') + '">' +
esc(T(C.contacts.title)) + '</a>' : '') +
'</span>'
: ''));
fill('about', aboutFacts(h));
}
function aboutFacts(h, profile) {
var items = [];
var city = T(h.city) || (profile ? T(C.contacts.city) : '');
if (city) items.push(['pin', city]);
var m = String(h.born || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (m) {
var y = +m[1], mo = +m[2], d = +m[3], now = new Date();
var age = now.getFullYear() - y - ((now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d)) ? 1 : 0);
var k = age % 10, hh = age % 100;
var yw = LANG === 'en' ? 'years old' : k === 1 && hh !== 11 ? 'год' : k >= 2 && k <= 4 && (hh < 12 || hh > 14) ? 'года' : 'лет';
var date = LANG === 'en' ? m[2] + '/' + m[3] + '/' + y : m[3] + '.' + m[2] + '.' + y;
items.push(['cake', date + ' · ' + age + ' ' + yw]);
}
if (T(h.education)) items.push(['cap', T(h.education)]);
if (T(h.work)) items.push(['work', T(h.work)]);
return items.map(function (it) {
var text = icon(it[0], 15) + '<span>' + esc(typo(it[1])) + '</span>';
return '<span class="about__item">' + text + '</span>';
}).join('');
}
var QR_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" ' +
'stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
'<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.6"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.6"/>' +
'<rect x="3.5" y="14" width="6.5" height="6.5" rx="1.6"/>' +
'<path d="M14 14h2.6v2.6M20.5 14v.01M14 20.5h.01M17.6 20.5h2.9v-2.9"/></svg>';
function qrButton() {
var intro = document.querySelector('.intro');
if (!intro) return;
var b = intro.querySelector('.intro__qr');
if (!b) {
intro.insertAdjacentHTML('afterbegin', '<button class="intro__qr" type="button">' + QR_ICON + '</button>');
b = intro.querySelector('.intro__qr');
}
b.setAttribute('aria-label', UI.qr);
b.setAttribute('title', UI.qr);
b.setAttribute('aria-haspopup', 'dialog');
}
function initQr() {
var b = document.querySelector('.intro__qr');
if (!b) return;
b.addEventListener('click', function () {
if (window.SITE_QR) { window.SITE_QR.open(); return; }
if (b.hasAttribute('data-loading')) return;
b.setAttribute('data-loading', '');
var s = document.createElement('script');
s.src = '/assets/js/qr.js';
s.onload = function () { b.removeAttribute('data-loading'); if (window.SITE_QR) window.SITE_QR.open(); };
s.onerror = function () { b.removeAttribute('data-loading'); };
document.body.appendChild(s);
});
}
var BRAND = {
max: 'linear-gradient(135deg, #00c6fb, #2066ff 50%, #863bfc)',
telegram: '#2aa3e0', instagram: 'linear-gradient(45deg, #f9a13a, #e1306c 55%, #833ab4)',
vk: '#0077ff', itd: '#1d1d1d', avito: '#00aaff', github: '#24292f', gitlab: '#fc6d26',
boosty: '#f15f2c', youtube: '#ff0033', x: '#111111', threads: '#111111', discord: '#5865f2',
tiktok: '#111111', twitch: '#9146ff', whatsapp: '#25d366', spotify: '#1db954',
linkedin: '#0a66c2', behance: '#1769ff', dribbble: '#ea4c89', habr: '#65a3be',
steam: '#171a21', epicgames: '#2a2a2a', xbox: '#107c10', playstation: '#0070d1', rockstar: '#111111'
};
function tile(l, big) {
var url = T(l.url), handle = T(l.handle);
var mail = /^mailto:/i.test(url);
var rel = l.sameAs === false ? 'noopener' : 'noopener me';
var cls = 'link tile' + (big ? ' tile--feat' : '');
var inner =
'<span class="link__icon" style="--brand: ' + (BRAND[l.icon] || 'var(--accent)') + '">' +
icon(l.icon, 24) + '</span>' +
'<span class="link__text">' +
'<span class="link__label">' + esc(T(l.label)) + '</span>' +
(handle ? '<span class="link__handle">' +
(mail ? esc(handle).replace('@', '@<wbr>') : esc(handle)) + '</span>' : '') +
'</span>';
if (!url && l.copy) {
var nick = T(l.copy);
return '<button class="' + cls + ' link--copy fade" type="button" data-copy="' + esc(nick) + '"' +
' data-copied="' + esc(UI.nickCopied) + '"' +
' aria-label="' + esc(UI.copyNick + ' ' + T(l.label) + ': ' + nick) + '" title="' + esc(UI.copyNick) + '">' +
inner + icon('copy', 18, 'link__arrow i-copy') + icon('check', 18, 'link__arrow i-done') + '</button>';
}
if (!mail && !l.copy) {
return '<a class="' + cls + ' fade" href="' + esc(url) + '"' +
' target="_blank" rel="' + rel + '">' + inner + icon('out', 18, 'link__arrow') + '</a>';
}
var address = mail ? url.replace(/^mailto:/i, '').split('?')[0] : T(l.copy);
var copyLabel = mail ? UI.copy : UI.copyNick;
return '<div class="link-wrap fade">' +
'<a class="' + cls + (mail ? ' link--mail' : '') + '" href="' + esc(url) + '"' +
' target="_blank" rel="' + rel + '">' + inner + '</a>' +
'<button class="link__copy" type="button" data-copy="' + esc(address) + '"' +
(mail ? '' : ' data-copied="' + esc(UI.nickCopied) + '"') +
' aria-label="' + esc(copyLabel + ' ' + address) + '" title="' + esc(copyLabel) + '">' +
icon('copy', 18, 'i-copy') + icon('check', 18, 'i-done') +
'</button>' +
'</div>';
}
function worksTile() {
if (!HAS_WORKS) return '';
var items = (P.items || []).slice().sort(function (a, b) {
return String(b.date || '').localeCompare(String(a.date || ''));
});
var photos = window.SITE_PHOTOS || {};
var cats = (P.categories || []).filter(function (c) {
var more = [].concat((c && c.more) || []).some(function (m) { return m && (T(m.url) || m.links); });
return c && c.id && (P.showEmpty === true || more ||
items.some(function (w) { return w.category === c.id; }));
});
var covers = window.SITE_TILE_COVERS(cats, items, LANG, photos);
return '<a class="tile tile--works fade" href="' + pathFor(LANG, 'portfolio') + '">' +
'<span class="tile__head"><span class="tile__title">' + esc(T(P.title) || UI.tabWorks) + '</span>' +
icon('arrow', 22) + '</span>' +
(covers.length
? '<span class="tile__covers">' + covers.map(function (c) {
var thumb = (window.SITE_TILE_PHOTOS || {})[c.thumb] || c.thumb;
return '<img src="' + esc(thumb) + '" alt="" width="' + c.tw + '" height="' + c.th + '">';
}).join('') + '</span>'
: '') +
'<span class="tile__chips">' + cats.map(function (c) {
return '<span class="chip">' + (c.icon ? icon(c.icon, 15) : '') + esc(T(c.name)) + '</span>';
}).join('') + '</span>' +
'</a>';
}
function renderLinks() {
var nav = slot('links');
if (nav) nav.setAttribute('aria-label', UI.links);
var html = '', open = false, groups = 0, artDone = false;
function close() { if (open) { html += '</div>'; open = false; } }
(C.links || []).forEach(function (l) {
if (l.group && !T(l.url)) {
if (groups === 1 && open) html += worksTile();
close();
if (groups === 2) { html += homeArticles(); artDone = true; }
groups++;
html += '<h2 class="links__group fade">' + esc(T(l.group)) + '</h2>';
return;
}
if (l.featured) return;
if (!open) { html += '<div class="bento">'; open = true; }
html += tile(l, false);
});
if (groups < 2) {
var works = worksTile();
if (works && !open) { html += '<div class="bento">'; open = true; }
html += works;
}
close();
if (!artDone) html += homeArticles();
fill('links', html);
if (window.SITE_SHELVES) window.SITE_SHELVES(slot('links'));
}
function artHasEn(a) { return !!(a && a.title && typeof a.title === 'object' && a.title.en); }
function artItems() {
return ((C.articles || {}).items || []).filter(function (a) {
return a && /^[a-z0-9][a-z0-9-]*$/.test(a.id || '') && (LANG !== 'en' || artHasEn(a));
}).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
}
function artCard(a, compact) {
var p = window.SITE_GALLERY(a, LANG, window.SITE_PHOTOS || {})[0];
var cls = compact ? 'work' : 'art-card', description = compact ? '' : T(a.description);
var dateCls = compact ? 'work__meta' : 'art-card__date';
return '<a class="' + cls + ' fade" href="' + (LANG === 'en' ? '/en' : '') + '/articles/' + esc(a.id) + '/">' +
'<span class="' + cls + '__cover' + (!p && !compact ? ' art-card__cover--empty' : '') + '">' +
(p ? '<img src="' + esc(p.thumb) + '" alt="" width="' + p.tw + '" height="' + p.th + '" loading="lazy" decoding="async">'
: icon('article', 40)) +
'</span><span class="' + cls + '__body">' +
(a.date ? '<span class="' + dateCls + '">' + esc(month(a.date)) + '</span>' : '') +
'<span class="' + cls + '__title">' + esc(typo(T(a.title))) + '</span>' +
(description ? '<span class="art-card__text">' + priceText(typo(description)) + '</span>' : '') +
'</span></a>';
}
function homeArticles() {
var list = artItems();
if (!list.length) return '';
var en = LANG === 'en';
return '<div class="shelf__head fade"><h2 class="links__group">' + esc(T((C.articles || {}).title) || (en ? 'Articles' : 'Статьи')) + '</h2>' +
'<a class="shelf__all" href="' + (en ? '/en' : '') + '/articles/">' + (en ? 'All articles' : 'Все статьи') +
'<span>' + list.length + '</span>' + icon('arrow', 15) + '</a></div>' +
'<div class="shelf__wrap fade"><div class="shelf__row">' +
list.slice(0, 8).map(function (a) { return artCard(a, true); }).join('') + '</div>' +
shelfArrow('prev', en ? 'Scroll back' : 'Пролистать назад') + shelfArrow('next', en ? 'Scroll forward' : 'Пролистать вперёд') + '</div>';
}
function shelfArrow(dir, label) {
return '<button class="shelf__nav shelf__nav--' + dir + '" type="button" aria-label="' + esc(label) + '">' +
'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor"' +
' stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
(dir === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg></button>';
}
function projectCard(p) {
var mark = p.logo === 'ebk'
? '<span class="ebk" role="img" aria-label="EBK KVN bot">' +
'<span class="ebk__layer ebk__chev"></span>' +
'<span class="ebk__layer ebk__name"></span>' +
'<span class="ebk__layer ebk__sub"></span>' +
'<span class="ebk__cursor"></span>' +
'</span>'
: '<span class="link__icon">' + icon(p.icon || 'link', 24) + '</span>';
var handle = T(p.handle), cta = T(p.cta);
var links = (p.links || []).filter(function (l) { return l && T(l.url); });
if (links.length) {
return '<div class="feat feat--multi fade">' + mark +
'<span class="feat__text">' +
'<span class="feat__title">' + esc(typo(T(p.title))) + '</span>' +
(handle ? '<span class="feat__sub">' + esc(typo(handle)) + '</span>' : '') +
'<span class="feat__btns">' + links.map(function (l, i) {
return '<a class="feat__cta' + (i ? ' feat__cta--ghost' : '') + '" href="' + esc(T(l.url)) + '" target="_blank" rel="noopener"' +
(T(l.label) ? ' aria-label="' + esc(T(l.label) + ': ' + T(l.text)) + '"' : '') + '>' +
(l.icon ? icon(l.icon, 15) : '') + '<span class="feat__addr">' + esc(T(l.text)) + '</span>' + icon('arrow', 15) + '</a>';
}).join('') + '</span>' +
'</span>' +
'</div>';
}
return '<a class="feat fade" href="' + esc(T(p.url)) + '" target="_blank" rel="noopener">' +
mark +
'<span class="feat__text">' +
'<span class="feat__title">' + esc(typo(T(p.title))) + '</span>' +
(handle ? '<span class="feat__handle">' + esc(handle) + '</span>' : '') +
(cta ? '<span class="feat__cta">' + esc(cta) + icon('arrow', 15) + '</span>' : '') +
'</span>' +
'</a>';
}
function renderProjects() {
var box = document.querySelector('[data-section="projects"]');
if (!box) return;
var pr = C.projects || {};
var feat = (C.links || []).filter(function (l) { return l.featured && T(l.url); });
var items = pr.enabled === false ? [] : (pr.items || []).filter(function (p) { return p && T(p.url); });
if (!feat.length && !items.length) { box.innerHTML = ''; box.hidden = true; return; }
if (T(pr.title)) box.setAttribute('aria-label', T(pr.title));
box.innerHTML = feat.map(function (l) { return tile(l, true); }).join('') +
items.map(projectCard).join('');
box.hidden = false;
}
function copyText(text, container) {
if (navigator.clipboard && window.isSecureContext) {
return navigator.clipboard.writeText(text);
}
return new Promise(function (ok, fail) {
var ta = document.createElement('textarea');
ta.value = text;
ta.setAttribute('readonly', '');
ta.style.position = 'fixed';
ta.style.opacity = '0';
(container || document.body).appendChild(ta);
ta.select();
var done = false;
try { done = document.execCommand('copy'); } catch (e) {}
ta.remove();
if (done) ok(); else fail();
});
}
function initCopy() {
document.addEventListener('click', function (e) {
var btn = e.target.closest && e.target.closest('[data-copy]');
if (!btn) return;
var text = btn.getAttribute('data-copy');
var hint = btn.querySelector('.link__handle') || btn.parentNode.querySelector('.link__handle');
copyText(text).then(function () {
if (hint && !hint.dataset.orig) hint.dataset.orig = hint.innerHTML;
if (hint) hint.textContent = btn.getAttribute('data-copied') || UI.copied;
btn.classList.add('is-done');
clearTimeout(btn._timer);
btn._timer = setTimeout(function () {
btn.classList.remove('is-done');
if (hint) hint.innerHTML = hint.dataset.orig;
}, 2200);
}, function () {
window.prompt(UI.copyByHand, text);
});
});
}
function initTap() {
if (!window.matchMedia || !matchMedia('(hover: none)').matches) return;
var SEL = '.more__btn, .feat--multi .feat__cta, .tile, .link-wrap, .work, .more, .feat, .cta-btn, .socials__item';
var el = null, on = 0, off = 0, x0 = 0, y0 = 0;
function clear() {
clearTimeout(on); clearTimeout(off);
if (el) el.classList.remove('is-tap', 'is-press');
el = null;
}
document.addEventListener('pointerdown', function (e) {
if (e.pointerType === 'mouse') return;
clear();
x0 = e.clientX; y0 = e.clientY;
var t = e.target.closest && e.target.closest(SEL);
if (t && t.parentNode.classList && t.parentNode.classList.contains('link-wrap')) t = t.parentNode;
if (!t || t.classList.contains('more--group') || t.classList.contains('work--group') ||
t.classList.contains('more--offer') || t.classList.contains('feat--multi')) return;
el = t;
on = setTimeout(function () { t.classList.add('is-press'); }, 70);
}, { passive: true });
document.addEventListener('pointerup', function () {
if (!el) return;
clearTimeout(on);
el.classList.remove('is-press');
el.classList.add('is-tap');
off = setTimeout(clear, 450);
}, { passive: true });
document.addEventListener('pointercancel', clear, { passive: true });
document.addEventListener('pointermove', function (e) {
if (el && Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 10) clear();
}, { passive: true });
document.addEventListener('scroll', function () { if (el) clear(); }, { passive: true, capture: true });
window.addEventListener('pageshow', clear);
}
document.addEventListener('touchstart', function () {}, { passive: true });
function initNoDrag() {
document.addEventListener('dragstart', function (e) {
var t = e.target;
if (t && t.closest && t.closest('a, img, svg')) e.preventDefault();
});
document.addEventListener('contextmenu', function (e) {
var t = e.target;
if (t && t.closest && t.closest('img, video, .gallery')) e.preventDefault();
});
}
var MONTHS = {
ru: ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август',
'сентябрь', 'октябрь', 'ноябрь', 'декабрь'],
en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
'September', 'October', 'November', 'December']
}[LANG];
function month(d) {
var m = /^(\d{4})-(\d{2})/.exec(d || '');
return m ? MONTHS[+m[2] - 1] + ' ' + m[1] : (d || '');
}
var STAR = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor">' +
'<path d="M12 2.6l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.3l-5.9 3.2 1.3-6.5L2.5 9.4l6.6-.8z"/></svg>';
function stars(n) { return '<span class="stars" aria-hidden="true">' + new Array((n || 5) + 1).join(STAR) + '</span>'; }
function ratingScore(score) {
return LANG === 'en' ? String(score).replace(',', '.') : score;
}
function renderHeroRating(intro) {
var old = intro.querySelector('.intro__rating');
if (old) old.remove();
if (PAGE !== 'reviews') return;
var r = (C.reviews || {}).rating || {};
if (!r.score) return;
var score = ratingScore(r.score);
var count = [UI.reviewsCount(r.count), T(r.where)].filter(Boolean).join(' ');
var inner = STAR + '<strong>' + esc(score) + '</strong><span>' + esc(count) + '</span>';
var url = T(r.url);
intro.insertAdjacentHTML('beforeend', url
? '<a class="intro__rating" href="' + esc(url) + '" target="_blank" rel="noopener">' + inner + '</a>'
: '<p class="intro__rating">' + inner + '</p>');
}
function reviewCard(i, link) {
var meta = [T(i.what), month(i.date)].filter(Boolean).join(' · ');
return '<figure class="rev fade">' + stars(5) +
'<blockquote class="rev__text">' + String(T(i.quote) || '').split(/\n+/).filter(function (x) { return x.trim(); })
.map(function (x) { return '<p>' + esc(typo(x.trim())) + '</p>'; }).join('') + '</blockquote>' +
'<figcaption class="rev__who"><span class="rev__name">' + esc(T(i.name)) + '</span>' +
(meta ? '<span class="rev__meta">' + esc(meta) + '</span>' : '') +
(link ? '<a class="rev__link" href="' + esc(link) + '">' + esc(UI.reviewCase) + icon('arrow', 15) + '</a>' : '') +
'</figcaption>' +
'</figure>';
}
function renderReviews() {
var R = C.reviews;
var box = document.querySelector('[data-section="reviews"]');
if (!box || !R || R.enabled === false || !(R.items || []).length) return;
var full = PAGE === 'reviews';
var pre = LANG === 'en' ? '/en' : '';
var r = R.rating || {}, url = T(r.url);
var title = T(R.title) || UI.reviews;
var badges = (r.badges || []).map(function (b) {
return '<li>' + (b && b.icon ? icon(b.icon, 16) : '') + esc(T(b)) + '</li>';
}).join('');
var head = full
? (badges ? '<ul class="rating__badges reviews__badges fade">' + badges + '</ul>' : '')
: r.score
? '<div class="rating fade">' +
'<div class="rating__score">' +
'<span class="rating__num">' + esc(ratingScore(r.score)) + '</span>' +
'<span class="rating__stars">' + stars(5) +
'<span class="rating__count">' + esc(UI.reviewsCount(r.count) + ' ' + T(r.where)) + '</span></span>' +
'</div>' +
'<ul class="rating__badges">' + badges + '</ul>' +
(url ? '<a class="rating__all" href="' + esc(url) + '" target="_blank" rel="noopener">' +
esc(T(R.all) || UI.reviewsAll) + icon('out', 16) + '</a>' : '') +
'</div>'
: '';
if (!full) {
var some = R.items.filter(function (i) { return i.home; });
if (!some.length) some = R.items.slice(0, 3);
box.innerHTML = '<h2 class="links__group fade">' + esc(title) + '</h2>' + head +
'<div class="revs">' + some.map(function (i) { return reviewCard(i); }).join('') + '</div>' +
'<a class="cta-btn reviews__more fade" href="' + pre + '/reviews/">' +
esc(UI.reviewsMore + ' ' + countAll(R)) + icon('arrow', 16) + '</a>';
box.hidden = false;
return;
}
var groups = R.groups || {};
var html = '';
Object.keys(groups).forEach(function (g) {
if (g === 'projects') return;
var list = R.items.filter(function (i) { return (i.group || 'build') === g; });
if (!list.length) return;
html += '<h2 class="links__group fade">' + esc(T(groups[g])) + '</h2>' +
'<div class="revs">' + list.map(function (i) { return reviewCard(i); }).join('') + '</div>';
});
var works = ((C.portfolio || {}).items || []).filter(function (w) { return w && w.review && T(w.review.text); });
if (works.length) {
html += '<h2 class="links__group fade">' + esc(T(groups.projects) || UI.reviewProjects) + '</h2>' +
'<div class="revs revs--wide">' + works.map(function (w) {
var rv = w.review;
return reviewCard({ name: rv.name, quote: rv.text, what: { ru: T(w.title), en: T(w.title) } },
pre + '/portfolio/' + w.category + '/' + w.id + '/');
}).join('') + '</div>';
}
box.innerHTML = head + html;
box.hidden = false;
}
function countAll(R) {
var n = R.items.length + ((C.portfolio || {}).items || []).filter(function (w) { return w && w.review; }).length;
return '(' + n + ')';
}
var SVC_PAGES = HAS_SERVICES ? C.services.pages.filter(function (p) { return p && p.id && p.listed !== false; }) : [];
function svcPath(id) { return (LANG === 'en' ? '/en' : '') + '/services/' + id + '/'; }
function keepNum(s) {
return String(s || '').replace(/(\d) (?=\d)/g, '$1 ').replace(/ (₽|%)/g, ' $1');
}
var usdRequest;
var usdCacheKey = 'site-usd-rub';
var usdRateUrl = 'https://www.cbr-xml-daily.ru/daily_json.js';
var usdFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
function usdBadge(rubles) {
return LANG === 'en' && Number.isSafeInteger(rubles) && rubles > 0
? ' <span class="svc-usd" data-usd-rubles="' + rubles + '" hidden></span>'
: '';
}
function priceText(price) {
var text = esc(price);
if (LANG !== 'en') return text;
return text.replace(/(?<![\d.,−-])(?<!\d[ \u00a0\u202f])(\d{1,3}(?:[, \u00a0\u202f]\d{3})+|\d+)[ \u00a0\u202f]*₽/gu,
function (amount, number) {
var badge = usdBadge(Number(number.replace(/[,\s]/g, '')));
return badge ? '<span class="svc-currency">' + amount + badge + '</span>' : amount;
});
}
function validUsd(record) {
return record && Number.isFinite(record.rate) && record.rate > 0 &&
Number.isFinite(record.date) && Math.abs(Date.now() - record.date) < 7 * 86400000;
}
function loadUsd() {
var cached;
try { cached = JSON.parse(localStorage.getItem(usdCacheKey)); } catch (_) {}
if (validUsd(cached) && Date.now() - cached.fetched >= 0 && Date.now() - cached.fetched < 6 * 3600000) {
return Promise.resolve(cached);
}
var controller = new AbortController();
var timeout = setTimeout(function () { controller.abort(); }, 3500);
return fetch(usdRateUrl, {
credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal
}).then(function (response) {
if (!response.ok) throw new Error('Exchange rate unavailable');
return response.json();
}).then(function (body) {
var usd = body.Valute && body.Valute.USD;
var record = usd && { rate: usd.Value / usd.Nominal, date: Date.parse(body.Date), fetched: Date.now() };
if (!validUsd(record)) throw new Error('Invalid exchange rate');
try { localStorage.setItem(usdCacheKey, JSON.stringify(record)); } catch (_) {}
return record;
}).catch(function () {
return validUsd(cached) ? cached : null;
}).finally(function () { clearTimeout(timeout); });
}
function updateUsdPrices() {
if (LANG !== 'en' || new URLSearchParams(location.search).has('prerender')) return;
if (!document.querySelector('[data-usd-rubles][hidden]')) return;
if (!usdRequest) usdRequest = loadUsd();
usdRequest.then(function (record) {
if (!record) return;
document.querySelectorAll('[data-usd-rubles][hidden]').forEach(function (node) {
var dollars = Number(node.dataset.usdRubles) / record.rate;
node.textContent = '(≈ ' + (dollars < 0.5 ? '<$1' : usdFormat.format(dollars)) + ')';
node.title = 'Approximate USD equivalent at the Bank of Russia rate. Price in RUB.';
node.hidden = false;
});
});
}
function svcPrice(p) {
var price = T(p.price), label = T(p.priceLabel);
return price ? keepNum(label ? label + ' ' + price : price) : '';
}
function serviceRowPrice(row, service) {
return T(row.basePrice && service ? service.price : row.price);
}
function shortRates(p) {
return (p.prices || []).flatMap(function (row) {
var label = T(row.shortLabel), price = serviceRowPrice(row, p);
return label && price ? [keepNum(label + ' ' + price)] : [];
});
}
function sellerName() {
var h = C.hero || {}, parts = String(T(h.name) || '').trim().split(/\s+/), pat = T(h.patronymic);
return parts.length === 2 ? parts[1] + ' ' + parts[0] + (pat ? ' ' + pat : '') : parts.join(' ');
}
function svcRows(items, service) {
return (items || []).map(function (i) {
var price = keepNum(serviceRowPrice(i, service));
var kind = !price ? ' svc__price--deal' : /[a-zа-яё]/i.test(price.replace(/^(от|from)\s/i, '')) ? ' svc__price--text' : '';
return '<li class="svc__row"><span class="svc__name">' + esc(keepNum(typo(T(i.name)))) + '</span>' +
'<span class="svc__price' + kind + '">' + priceText(price || UI.deal) + '</span></li>';
}).join('');
}
function svcNotes(notes) {
if (!(notes || []).length) return '';
return '<ul class="svc__notes">' + notes.map(function (n) {
return '<li>' + icon(n.icon || 'check', 16) + '<span>' + esc(keepNum(typo(T(n)))) + '</span></li>';
}).join('') + '</ul>';
}
function svcBadges() {
var S = C.services;
if (!(S.badges || []).length) return '';
return '<div class="rating svc-lead fade"><ul class="rating__badges">' + S.badges.map(function (b) {
return '<li>' + (b.icon ? icon(b.icon, 16) : '') + esc(T(b)) + '</li>';
}).join('') + '</ul></div>';
}
function askText(ask) {
var S = C.services || {};
if (typeof ask === 'string') {
if (ask === 'extra') return T((S.extra || {}).ask);
var pg = (S.pages || []).filter(function (x) { return x && x.id === ask; })[0];
return pg ? T(pg.ask) : '';
}
return T(ask);
}
function askUrl(url, ask) {
var t = askText(ask);
if (!url || !t || !/^https:\/\/t\.me\//i.test(url)) return url;
return url + (url.indexOf('?') < 0 ? '?' : '&') + 'text=' + encodeURIComponent(t);
}
function contactButtons(ask, tg, cls, vk) {
var S = C.services || {}, out = '';
if (S.orderUrl) {
out += '<a class="cta-btn cta-btn--tg' + (cls ? ' ' + cls : '') + '" data-contact-channel="telegram" href="' + esc(askUrl(S.orderUrl, ask)) + '" target="_blank" rel="noopener">' +
icon('telegram', 18) + '<span class="cta-long">' + esc(tg || UI.write) + '</span><span class="cta-short">Telegram</span></a>';
}
if (S.orderVk) {
out += '<a class="cta-btn cta-btn--vk" data-contact-channel="vk" href="' + esc(S.orderVk) + '" target="_blank" rel="noopener">' +
icon('vk', 18) + '<span class="cta-long">' + esc(vk || UI.writeVk) + '</span><span class="cta-short">' + (LANG === 'en' ? 'VK' : 'ВК') + '</span></a>';
}
var maxUrl = window.SITE_MAX_URL(C.links);
if (maxUrl) {
out += '<a class="cta-btn cta-btn--max" data-contact-channel="max" href="' + esc(maxUrl) + '" target="_blank" rel="noopener">' +
icon('max', 18) + '<span class="cta-long">' + esc(UI.writeMax) + '</span><span class="cta-short">MAX</span></a>';
}
return out ? '<div class="cta-row">' + out + '</div>' : '';
}
function svcExtra() {
var x = C.services.extra, url = askUrl(C.services.orderUrl, 'extra');
if (!x || !T(x.title)) return '';
var ex = (x.examples || []).map(function (e) { return T(e); }).filter(Boolean);
var vkX = C.services.orderVk;
if (vkX || window.SITE_MAX_URL(C.links)) {
return '<div class="svc-card svc-card--extra svc-card--static fade">' +
'<span class="svc-card__ic">' + icon('more', 24) + '</span>' +
'<span class="svc-card__body"><span class="svc-card__title">' + esc(T(x.title)) + '</span>' +
'<span class="svc-card__text">' + esc(typo(T(x.text))) + '</span>' +
(ex.length ? '<span class="svc-card__tags">' + ex.map(function (e) {
return '<span>' + esc(typo(e)) + '</span>';
}).join('') + '</span>' : '') +
(T(x.note) ? '<span class="svc-card__text">' + esc(typo(T(x.note))) + '</span>' : '') +
'<span class="svc-card__price svc-card__price--deal">' + esc(UI.deal) + '</span></span>' +
'</div>';
}
return '<a class="svc-card svc-card--extra fade" href="' + esc(url || '#') + '" target="_blank" rel="noopener">' +
'<span class="svc-card__ic">' + icon('more', 24) + '</span>' +
'<span class="svc-card__body"><span class="svc-card__title">' + esc(T(x.title)) + '</span>' +
'<span class="svc-card__text">' + esc(typo(T(x.text))) + '</span>' +
(ex.length ? '<span class="svc-card__tags">' + ex.map(function (e) {
return '<span>' + esc(typo(e)) + '</span>';
}).join('') + '</span>' : '') +
(T(x.note) ? '<span class="svc-card__text">' + esc(typo(T(x.note))) + '</span>' : '') +
'<span class="svc-card__price svc-card__price--deal">' + esc(UI.deal) + '</span></span>' +
icon('out', 18, 'svc-card__go') + '</a>';
}
function svcOrder(ask) {
var S = C.services;
if (!T(S.order) && !S.orderUrl) return '';
return '<h2 class="links__group fade">' + esc(UI.order) + '</h2>' +
'<div class="svc svc--order fade">' +
(T(S.order) ? '<p class="svc__order">' + esc(typo(T(S.order))) + '</p>' : '') +
contactButtons(ask || S.ask) +
'</div>';
}
function svcSeller() {
var sel = C.services.seller || {}, inn = String(sel.inn || '').replace(/\D/g, '');
var who = [sellerName(), T(sel.status), inn ? UI.inn + ' ' + inn : ''].filter(Boolean).join(', ');
return '<p class="svc__seller fade">' + esc(UI.seller) + ': ' + esc(who) +
' · <a href="/offer/' + (LANG === 'en' ? '?lang=en' : '') + '">' + esc(UI.offer) + '</a></p>';
}
function svcCard(p) {
var price = svcPrice(p), note = keepNum(T(p.priceNote)), includes = T(p.priceIncludes);
if (p.showCatalogRates) {
var rates = shortRates(p);
price = rates[0] || price;
note = rates.slice(1).join(' · ') || note;
}
return '<a class="svc-card fade" href="' + svcPath(p.id) + '">' +
'<span class="svc-card__ic">' + icon(p.icon || 'check', 24) + '</span>' +
'<span class="svc-card__body"><span class="svc-card__title">' + esc(typo(T(p.title))) + '</span>' +
(T(p.short) ? '<span class="svc-card__text">' + esc(keepNum(typo(T(p.short)))) + '</span>' : '') +
'<span class="svc-card__price' + (price ? '' : ' svc-card__price--deal') + '">' + priceText(price || UI.deal) +
(note ? '<span class="svc-card__price-note">' + priceText(note) + '</span>' : '') +
(includes ? '<span class="svc-price-includes">' + esc(includes) + '</span>' : '') + '</span></span>' +
icon('arrow', 18, 'svc-card__go') + '</a>';
}
function renderServices() {
var box = document.querySelector('[data-section="services"]');
if (!box || !HAS_SERVICES) return;
var sections = C.services.sections || [];
var sectionIds = sections.map(function (s) { return s.id; });
var jumps = [];
var groups = sections.map(function (s) {
var cards = SVC_PAGES.filter(function (p) { return p.section === s.id; }).map(svcCard).join('');
if (!cards) return '';
var id = 'services-' + esc(s.id);
jumps.push('<a class="svc-links__item" href="#' + id + '">' + esc(T(s.nav) || T(s.title)) + '</a>');
return '<section id="' + id + '" class="svc-group"><h2 class="links__group fade">' + esc(T(s.title)) +
'</h2><div class="svc-grid">' + cards + '</div></section>';
}).join('');
var rest = SVC_PAGES.filter(function (p) { return sectionIds.indexOf(p.section) < 0; }).map(svcCard).join('');
var nav = jumps.length > 1 ? '<nav class="svc-links svc-jumps" aria-label="' +
esc(LANG === 'en' ? 'Service categories' : 'Разделы услуг') + '">' + jumps.join('') + '</nav>' : '';
box.innerHTML = svcBadges() + nav +
groups + '<div class="svc-grid">' + rest + svcExtra() + '</div>' +
svcOrder() + svcSeller();
box.hidden = false;
}
function renderNow() {
var n = C.now;
if (!n || n.enabled === false) return;
var box = document.querySelector('[data-section="now"]');
if (box) box.hidden = false;
fill('now-title', esc(T(n.title) || UI.now));
fill('now-items', (n.items || []).map(function (i) {
return '<li>' + esc(T(i)) + '</li>';
}).join(''));
}
function renderFooter() {
var f = C.footer || {};
var text = T(f.text) || T((C.hero || {}).name);
var year = f.showYear === false ? '' : ' · ' + new Date().getFullYear();
var line = esc(text ? text + year : year.replace(/^ · /, ''));
var url = T(f.url);
if (url && line) {
line = '<a class="footer__main" href="' + esc(url) + '" target="_blank" rel="noopener me">' + line + '</a>';
}
var bug = T(f.bugUrl);
if (bug) {
var page = (T((C.meta || {}).url) || location.origin).replace(/\/+$/, '') + location.pathname;
var draft = UI.bugDraft + page + ' — ';
if (/^https:\/\/t\.me\//i.test(bug)) bug += (bug.indexOf('?') < 0 ? '?' : '&') + 'text=' + encodeURIComponent(draft);
else if (/^mailto:/i.test(bug)) bug += '?subject=' + encodeURIComponent(UI.bug) + '&body=' + encodeURIComponent(draft);
var vkBug = (C.services || {}).orderVk;
var maxBug = window.SITE_MAX_URL(C.links);
if (vkBug || maxBug) {
var channels = [['Telegram', bug], [LANG === 'en' ? 'VK' : 'ВК', vkBug], ['MAX', maxBug]]
.filter(function (item) { return item[1]; })
.map(function (item) { return '<a href="' + esc(item[1]) + '" target="_blank" rel="noopener">' + item[0] + '</a>'; });
var last = channels.pop();
line = '<span class="footer__bug footer__bug--two">' + icon('bug', 15) +
'<span>' + esc(UI.bugTo) + ' ' + channels.join(', ') + ' ' + esc(UI.bugOr) + ' ' + last + '</span></span>' + line;
} else {
line = '<a class="footer__bug" href="' + esc(bug) + '" target="_blank" rel="noopener">' +
icon('bug', 15) + esc(UI.bug) + '</a>' + line;
}
}
var more = [];
if (C.contacts) {
more.push('<a class="footer__contacts" href="' + pathFor(LANG, 'contacts') + '">' + esc(T(C.contacts.title)) + '</a>');
}
if (artItems().length) {
more.push('<a class="footer__articles" href="' + (LANG === 'en' ? '/en' : '') + '/articles/">' +
esc(T((C.articles || {}).title) || (LANG === 'en' ? 'Articles' : 'Статьи')) + '</a>');
}
if (C.siteInfo && C.siteInfo.enabled !== false) {
more.push('<a class="footer__about" href="' + (LANG === 'en' ? '/en' : '') + '/about-site/">' + esc(UI.aboutSite) + '</a>');
}
if ((C.analytics || {}).metrika || (C.analytics || {}).goatcounter) {
more.push('<a class="footer__policy" href="/privacy/' + (LANG === 'en' ? '?lang=en' : '') + '">' +
esc(UI.policy) + '</a>');
}
if (more.length) line += '<span class="footer__more">' + more.join('<span class="footer__dot" aria-hidden="true">·</span>') + '</span>';
fill('footer', line);
}
function renderLang() {
var a = slot('lang-switch');
if (!a) return;
if (!window.SITE_HAS_EN) { a.hidden = true; a.removeAttribute('href'); return; }
var o = UI.other;
a.hidden = false;
a.href = pathFor(o.lang, PAGE);
var selection = new URLSearchParams(location.search).get('selection');
if (PAGE === 'portfolio' && selection !== null) a.search = '?selection=' + encodeURIComponent(selection).replace(/%2C/g, ',');
a.hreflang = o.lang;
a.lang = o.lang;
a.title = o.title;
a.setAttribute('aria-label', o.title);
a.textContent = o.code;
}
var TAB_ORDER = ['home', 'portfolio', 'services', 'reviews'];
function renderTabs() {
var nav = slot('tabs');
if (!nav) return;
if (!(HAS_WORKS || HAS_REVIEWS || HAS_SERVICES) || PAGE === 'category' || PAGE === 'work' || PAGE === 'service' || PAGE === 'contacts' || PAGE === 'site' ||
PAGE === 'articles' || PAGE === 'article') { nav.hidden = true; nav.innerHTML = ''; return; }
var tab = function (key, label) {
var on = key === PAGE;
return '<a class="tabs__item' + (on ? ' is-on' : '') + '" href="' + pathFor(LANG, key) + '"' +
(on ? ' aria-current="page"' : '') + '>' + esc(label) + '</a>';
};
nav.setAttribute('aria-label', UI.tabs);
nav.classList.remove('has-pill', 'is-sliding');
var labels = {
home: UI.tabLinks,
portfolio: HAS_WORKS && (T(P.title) || UI.tabWorks),
services: HAS_SERVICES && (T(C.services.title) || UI.services),
reviews: HAS_REVIEWS && UI.reviews
};
nav.innerHTML = TAB_ORDER.filter(function (key) { return labels[key]; })
.map(function (key) { return tab(key, labels[key]); }).join('') +
'<span class="tabs__pill" aria-hidden="true"></span>';
var n = nav.querySelectorAll('.tabs__item').length;
nav.style.setProperty('--tabs', n);
nav.classList.toggle('tabs--4', n >= 4);
nav.hidden = false;
}
function initPill() {
var nav = slot('tabs');
if (!nav || nav.hidden) return;
var pill = nav.querySelector('.tabs__pill'), on = nav.querySelector('.tabs__item.is-on');
var items = nav.querySelectorAll('.tabs__item');
if (!pill || !on) return;
var cur = [].indexOf.call(items, on);
function fitTabs() {
if (!nav.classList.contains('tabs--4')) return;
nav.style.removeProperty('--tabs-fs');
var last = items[items.length - 1], ns = getComputedStyle(nav);
var over = function () {
return last.getBoundingClientRect().right >
nav.getBoundingClientRect().right - parseFloat(ns.borderRightWidth) - parseFloat(ns.paddingRight) + 0.5;
};
var fs = parseFloat(getComputedStyle(items[0]).fontSize), k = 0;
while (over() && fs > 10 && k++ < 24) {
fs -= 0.25;
nav.style.setProperty('--tabs-fs', fs + 'px');
}
}
fitTabs();
function place(el) {
pill.style.setProperty('--x', el.offsetLeft + 'px');
pill.style.setProperty('--w', el.offsetWidth + 'px');
}
function snap(el) {
nav.classList.add('no-anim');
place(el);
pill.getBoundingClientRect();
nav.classList.remove('no-anim');
}
place(on);
nav.classList.add('has-pill');
document.documentElement.classList.add('pill-ready');
function indexOf(url) {
if (!url) return -1;
var from;
try { from = new URL(url); } catch (e) { return -1; }
if (from.origin !== location.origin) return -1;
for (var k = 0; k < items.length; k++) if (items[k].pathname === from.pathname) return k;
return -1;
}
function cameFrom() {
try {
var a = window.navigation && window.navigation.activation;
if (a && a.navigationType === 'reload') return -1;
if (a && a.from && a.navigationType === 'traverse') return indexOf(a.from.url);
} catch (e) {}
return indexOf(document.referrer);
}
function reveal(e) {
var i = cameFrom();
if (i < 0 || i === cur || !items[i]) return;
if (!document.documentElement.classList.contains('motion')) return;
if (e && e.viewTransition) slideIn(i < cur ? 'tab-forward' : 'tab-back');
snap(items[i]);
nav.classList.add('is-sliding');
var go = function () {
place(on);
setTimeout(function () { nav.classList.remove('is-sliding'); }, 180);
};
if (window.requestAnimationFrame) requestAnimationFrame(function () { requestAnimationFrame(go); });
else go();
}
if ('onpagereveal' in window) window.addEventListener('pagereveal', reveal);
else reveal(null);
var again = function () {
fitTabs();
var now = nav.querySelector('.tabs__item.is-on');
if (now && !nav.classList.contains('is-sliding')) snap(now);
};
window.addEventListener('resize', again);
document.addEventListener('site-theme', again);
if (document.fonts) {
document.fonts.ready.then(again);
document.fonts.addEventListener('loadingdone', again);
}
}
function tabPageOf(pathname) {
for (var i = 0; i < TAB_ORDER.length; i++) {
var p = TAB_ORDER[i];
if (p === 'portfolio' && !HAS_WORKS) continue;
if (p === 'reviews' && !HAS_REVIEWS) continue;
if (p === 'services' && !HAS_SERVICES) continue;
if (pathFor(LANG, p) === pathname) return p;
}
return null;
}
var tabMeta, tabSchemas, schemaRequest;
function showTabSchema(data, page) {
if (document.head.querySelector('script[data-tab-meta]')) return;
if (tabSchemas) {
if (!tabSchemas[page]) return;
var node = document.createElement('script');
node.type = 'application/ld+json';
node.setAttribute('data-tab-meta', '');
node.textContent = tabSchemas[page];
data.before(node);
} else if (!schemaRequest) {
schemaRequest = fetch(data.dataset.schema).then(function (res) {
if (!res.ok) throw new Error('schema ' + res.status);
return res.json();
}).then(function (schemas) {
tabSchemas = schemas;
showTabSchema(data, PAGE);
}).catch(function () { schemaRequest = null; });
}
}
function showTabMeta(previous, page) {
var data = document.getElementById('tab-metadata');
if (!data) return;
if (!tabMeta) tabMeta = JSON.parse(data.textContent);
var current = document.head.querySelectorAll('[data-tab-meta]');
if (!tabMeta[previous]) {
tabMeta[previous] = Array.prototype.map.call(current, function (el) { return el.outerHTML; }).join('');
}
if (!tabMeta[page]) return;
var next = document.createElement('template');
next.innerHTML = tabMeta[page];
current.forEach(function (el) { el.remove(); });
data.before(next.content);
showTabSchema(data, page);
}
function movePill() {
var nav = slot('tabs'), pill = nav && nav.querySelector('.tabs__pill');
var on = nav && nav.querySelector('.tabs__item.is-on');
if (!pill || !on) return;
nav.classList.add('is-sliding');
pill.style.setProperty('--x', on.offsetLeft + 'px');
pill.style.setProperty('--w', on.offsetWidth + 'px');
clearTimeout(movePill.t);
movePill.t = setTimeout(function () { nav.classList.remove('is-sliding'); }, 180);
}
function showPage(page) {
showTabMeta(PAGE, page);
PAGE = page;
if (page === 'home') B.removeAttribute('data-page'); else B.setAttribute('data-page', page);
if (window.SITE_UTIL) window.SITE_UTIL.page = page;
renderHero();
var works = document.querySelector('[data-section="works"]');
if (works) {
if (works._favorites) { works._favorites(); works._favorites = null; }
works.innerHTML = '';
works.hidden = true;
}
var svc = document.querySelector('[data-section="services"]');
if (svc && page !== 'services') { svc.innerHTML = ''; svc.hidden = true; }
if (page === 'home') {
applyMeta();
var links = slot('links');
if (links) links.hidden = false;
renderProjects();
renderLinks();
normalizeIcons();
var now = document.querySelector('[data-section="now"]');
if (now && !now.querySelector('[data-bind="now-items"]')) {
now.innerHTML = '<h2 class="now__title" data-bind="now-title"></h2><ul class="now__list" data-bind="now-items"></ul>';
}
renderNow();
renderReviews();
} else {
clearHomeBlocks();
if (page === 'reviews') renderReviews();
if (page === 'services') renderServices();
if (page === 'portfolio' && window.SITE_RENDER_WORKS) window.SITE_RENDER_WORKS();
}
var nav = slot('tabs');
if (nav) {
Array.prototype.forEach.call(nav.querySelectorAll('.tabs__item'), function (a) {
var on = tabPageOf(a.pathname) === page;
a.classList.toggle('is-on', on);
if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
});
}
movePill();
renderFooter();
renderLang();
updateUsdPrices();
Array.prototype.forEach.call(document.querySelectorAll('.fade:not(.is-in)'), function (el) {
el.classList.add('is-in');
});
}
function slideIn(dir, wait) {
var root = document.documentElement;
clearTimeout(slideIn.t);
root.classList.remove('slide-r', 'slide-l', 'slide-wait');
if (!dir || !root.classList.contains('motion')) return;
root.classList.add(dir === 'tab-forward' ? 'slide-r' : 'slide-l');
if (wait) root.classList.add('slide-wait'); else slideDone();
}
function slideDone() {
var root = document.documentElement;
clearTimeout(slideIn.t);
slideIn.t = setTimeout(function () { root.classList.remove('slide-r', 'slide-l'); }, 500);
}
function slidePlay() {
var root = document.documentElement;
if (!root.classList.contains('slide-wait')) return;
root.classList.remove('slide-wait');
slideDone();
}
var vtNow = null, vtSeq = 0, swipeOut = '';
function switchTo(page, dir) {
var root = document.documentElement;
var out = swipeOut; swipeOut = '';
root.classList.add('vt-nav', 'motion-go', 'motion-done');
if (!document.startViewTransition || !root.classList.contains('motion')) {
clearSwipe(); showPage(page); slideIn(dir); return;
}
var n = ++vtSeq;
var go = function () {
if (n !== vtSeq) return;
clearSwipe();
slideIn();
showPage(page);
slideIn(dir, true);
};
var play = function () { if (n === vtSeq) slidePlay(); };
var done = function () {
if (n !== vtSeq) return;
vtNow = null;
slidePlay();
root.classList.remove('vt-tab', 'swipe-out-l', 'swipe-out-r');
};
root.classList.remove('swipe-out-l', 'swipe-out-r');
root.classList.add('vt-tab');
if (out) root.classList.add('swipe-out-' + out);
try {
var vt = vtNow = document.startViewTransition(go);
vt.ready.then(play, play);
vt.updateCallbackDone.catch(function () {});
vt.finished.then(done, done);
} catch (e) { vtNow = null; root.classList.remove('vt-tab', 'swipe-out-l', 'swipe-out-r'); clearSwipe(); showPage(page); slideIn(dir); }
}
window.addEventListener('scroll', function () {
if (vtNow && window.scrollY > 2) { try { vtNow.skipTransition(); } catch (e) {} }
}, { passive: true });
function announce(from) {
try { document.dispatchEvent(new CustomEvent('site-pageview', { detail: { from: from || '' } })); } catch (e) {}
}
function initSwitch() {
if (!window.history || !history.pushState) return;
var nav = slot('tabs');
if (!nav || nav.hidden || TAB_ORDER.indexOf(PAGE) < 0) return;
try { history.replaceState({ page: PAGE }, '', location.href); } catch (e) {}
function dirFor(a, b) { return TAB_ORDER.indexOf(b) > TAB_ORDER.indexOf(a) ? 'tab-forward' : 'tab-back'; }
function tabAtPoint(e) {
if (!vtNow || e.target !== document.documentElement || !e.detail) return null;
var tabs = nav.querySelectorAll('.tabs__item');
for (var i = 0; i < tabs.length; i++) {
var r = tabs[i].getBoundingClientRect();
if (e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom) return tabs[i];
}
return null;
}
document.addEventListener('click', function (e) {
if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
var a = (e.target.closest && e.target.closest('a[href]')) || tabAtPoint(e);
if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
if (a.origin !== location.origin || a.search || a.hash) return;
var page = tabPageOf(a.pathname);
if (!page) return;
if (page === 'portfolio' && PAGE === page && new URLSearchParams(location.search).has('selection')) return;
e.preventDefault();
var from = tabPageOf(location.pathname) || PAGE, prev = location.href;
if (page === from) return;
if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
history.pushState({ page: page }, '', a.href);
switchTo(page, dirFor(from, page));
announce(prev);
});
window.addEventListener('popstate', function () {
var page = tabPageOf(location.pathname);
if (!page || (page === PAGE && !vtNow)) return;
switchTo(page, dirFor(PAGE, page));
announce('');
});
}
var swipeEls = [];
function swipeTargets() {
return Array.prototype.filter.call(document.querySelectorAll(
'.top, [data-bind="links"], [data-section="works"], [data-section="reviews"], [data-section="now"], [data-section="services"]'), function (el) {
return !el.hidden && el.offsetParent !== null;
});
}
var swipeFrame = 0, swipeNext = 0;
function paintSwipe(dx, back) {
swipeEls.forEach(function (el) {
el.style.transition = back ? 'translate .4s var(--spring), opacity .3s ease' : 'none';
el.style.translate = dx ? dx.toFixed(1) + 'px 0' : '';
el.style.opacity = dx ? String(1 - Math.min(Math.abs(dx) / 320, .3)) : '';
});
}
function setSwipe(dx, back) {
swipeNext = dx;
if (back) { cancelAnimationFrame(swipeFrame); swipeFrame = 0; paintSwipe(dx, true); return; }
if (!swipeFrame) swipeFrame = requestAnimationFrame(function () { swipeFrame = 0; paintSwipe(swipeNext, false); });
}
function clearSwipe() {
clearTimeout(clearSwipe.t);
cancelAnimationFrame(swipeFrame); swipeFrame = 0;
swipeEls.forEach(function (el) { el.style.transition = el.style.translate = el.style.opacity = ''; });
swipeEls = [];
document.documentElement.classList.remove('swiping');
}
function initSwipe() {
if (!window.matchMedia || !matchMedia('(hover: none) and (pointer: coarse)').matches) return;
if (!window.history || !history.pushState) return;
var nav = slot('tabs');
if (!nav || nav.hidden || TAB_ORDER.indexOf(PAGE) < 0) return;
var EDGE = 24, LOCK = 10, COMMIT = 56;
var x0 = 0, y0 = 0, xs = 0, dx = 0, mode = 'no';
var track = [];
function tabLink(p) {
return Array.prototype.filter.call(nav.querySelectorAll('.tabs__item'), function (a) {
return tabPageOf(a.pathname) === p;
})[0] || null;
}
function order() { return TAB_ORDER.filter(function (p) { return tabLink(p); }); }
function blocked(t) {
for (var el = t; el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
if (el.matches('.panel, .term, dialog, .tabs, .gallery, input, textarea, select, [contenteditable]')) return true;
if (el.scrollWidth > el.clientWidth + 2) {
var ox = getComputedStyle(el).overflowX;
if (ox === 'auto' || ox === 'scroll') return true;
}
}
return false;
}
document.addEventListener('touchstart', function (e) {
mode = 'no';
if (e.touches.length !== 1 || TAB_ORDER.indexOf(PAGE) < 0) return;
var t = e.touches[0];
if (t.clientX < EDGE || t.clientX > window.innerWidth - EDGE || blocked(e.target)) return;
x0 = xs = t.clientX; y0 = t.clientY; dx = 0; mode = '';
track = [[e.timeStamp, t.clientX]];
}, { passive: true });
document.addEventListener('touchmove', function (e) {
if (mode === 'no' || e.touches.length !== 1) return;
var t = e.touches[0], mx = t.clientX - x0, my = t.clientY - y0;
track.push([e.timeStamp, t.clientX]);
while (track.length > 2 && e.timeStamp - track[0][0] > 100) track.shift();
if (mode === '') {
if (Math.abs(mx) < LOCK && Math.abs(my) < LOCK) return;
if (Math.abs(mx) < Math.abs(my) * 1.4) { mode = 'no'; return; }
mode = 'x'; x0 = t.clientX; mx = 0;
clearSwipe();
clearTimeout(slideIn.t);
document.documentElement.classList.remove('slide-r', 'slide-l', 'slide-wait');
swipeEls = swipeTargets();
document.documentElement.classList.add('swiping');
}
var list = order(), i = list.indexOf(PAGE);
var has = mx < 0 ? i >= 0 && i < list.length - 1 : i > 0;
if (has && mx && list[i + (mx < 0 ? 1 : -1)] === 'portfolio') warmUp();
dx = t.clientX - xs;
setSwipe(mx * (has ? .55 : .14), false);
}, { passive: true });
function end() {
if (mode !== 'x') { mode = 'no'; return; }
mode = 'no';
var list = order(), i = list.indexOf(PAGE);
var j = dx < 0 ? i + 1 : i - 1, a = list[j] && tabLink(list[j]);
var a0 = track[0], a1 = track[track.length - 1];
var v = a1 && a0 && a1[0] > a0[0] ? (a1[1] - a0[1]) / (a1[0] - a0[0]) : 0;
var fast = Math.abs(dx) > 24 && Math.abs(v) > .3 && (v < 0) === (dx < 0);
if (a && i >= 0 && (Math.abs(dx) > COMMIT || fast)) {
cancelAnimationFrame(swipeFrame); swipeFrame = 0;
paintSwipe(swipeNext, false);
swipeOut = dx < 0 ? 'l' : 'r';
a.click();
swipeOut = '';
} else {
setSwipe(0, true);
clearSwipe.t = setTimeout(clearSwipe, 460);
}
}
document.addEventListener('touchend', end, { passive: true });
document.addEventListener('touchcancel', function () {
if (mode === 'x') { setSwipe(0, true); clearSwipe.t = setTimeout(clearSwipe, 460); }
mode = 'no';
}, { passive: true });
}
var coversRequested = false;
function warmUp() {
if (coversRequested || !HAS_WORKS || PAGE === 'portfolio' || !window.SITE_RENDER_WORKS) return;
var c = navigator.connection;
if (c && (c.saveData || /(^|-)[23]g$/.test(c.effectiveType || ''))) return;
coversRequested = true;
window.SITE_RENDER_WORKS('warm');
}
function watchPortfolio() {
var path = pathFor(LANG, 'portfolio');
function onIntent(e) {
if (coversRequested) return;
var link = e.target.closest && e.target.closest('a[href]');
if (link && link.origin === location.origin && link.pathname === path) warmUp();
}
document.addEventListener('focusin', onIntent);
document.addEventListener('pointerover', onIntent, { passive: true });
document.addEventListener('pointerdown', onIntent, { passive: true });
}
function clearHomeBlocks() {
var list = ['[data-section="projects"]', '[data-bind="links"]', '[data-section="now"]'];
if (PAGE !== 'reviews') list.push('[data-section="reviews"]');
if (PAGE === 'category' || PAGE === 'work' || PAGE === 'service' || PAGE === 'contacts' || PAGE === 'site' ||
PAGE === 'articles' || PAGE === 'article') list.push('.intro');
list.forEach(function (s) {
var el = document.querySelector(s);
if (el) { el.innerHTML = ''; el.hidden = true; }
});
}
function initFade() {
var root = document.documentElement;
var items = document.querySelectorAll('.fade');
if (!root.classList.contains('motion')) {
Array.prototype.forEach.call(items, function (el) { el.classList.add('is-in'); });
return;
}
var vh = window.innerHeight || 800, vw = window.innerWidth || 400, last = 0;
var delays = Array.prototype.map.call(items, function (el) {
var r = el.getBoundingClientRect();
var d = r.top < vh ? Math.round(Math.max(0, r.top) / vh * 380 + Math.max(0, r.left) / vw * 70) : 0;
if (d > last) last = d;
return d;
});
Array.prototype.forEach.call(items, function (el, i) {
el.style.setProperty('--d', delays[i] + 'ms');
el.classList.add('is-in');
});
var done = false;
var show = function () {
if (done) return;
if (root.classList.contains('before-paint') && !document.hidden) {
document.addEventListener('site-first-paint', show, { once: true });
return;
}
done = true;
root.classList.add('motion-go');
setTimeout(function () { root.classList.add('motion-done'); }, last + 1000);
};
if (window.requestAnimationFrame) {
requestAnimationFrame(function () { requestAnimationFrame(show); });
}
setTimeout(show, 150);
}
if (PAGE === 'home' || PAGE === 'portfolio' || PAGE === 'reviews' || PAGE === 'services') renderHero();
renderTabs();
if (PAGE === 'home') {
applyMeta();
renderProjects();
renderLinks();
normalizeIcons();
renderNow();
renderReviews();
} else {
clearHomeBlocks();
if (PAGE === 'reviews') renderReviews();
if (PAGE === 'services') renderServices();
}
renderFooter();
renderLang();
initPill();
initCopy();
initTap();
initNoDrag();
initQr();
window.SITE_UTIL = { copyText: copyText, esc: esc, typo: typo, asset: asset, icon: icon, brand: BRAND, askUrl: askUrl, cta: contactButtons,
articles: artItems, artCard: artCard, aboutFacts: aboutFacts,
page: PAGE, cat: CAT, work: WORK, svcId: SVC, art: ART,
svc: { priceText: priceText, usdBadge: usdBadge, updateUsdPrices: updateUsdPrices, rows: svcRows, notes: svcNotes, order: svcOrder, seller: svcSeller, card: svcCard,
path: svcPath, keep: keepNum, price: svcPrice, shortRates: shortRates, review: reviewCard, deal: UI.deal } };
if (PAGE !== 'home' && window.SITE_RENDER_WORKS) window.SITE_RENDER_WORKS();
updateUsdPrices();
initFade();
initSwitch();
initSwipe();
if (HAS_WORKS && slot('tabs') && !slot('tabs').hidden) watchPortfolio();
})();
