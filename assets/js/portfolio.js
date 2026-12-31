(function () {
'use strict';
function initShelves(root) {
Array.prototype.forEach.call((root || document).querySelectorAll('.shelf__wrap'), function (wrap) {
var row = wrap.querySelector('.shelf__row');
var prev = wrap.querySelector('.shelf__nav--prev'), next = wrap.querySelector('.shelf__nav--next');
if (!prev || !next) return;
if (wrap._shelf) return;
wrap._shelf = true;
wrap.classList.add('has-fade');
function sync() {
prev.hidden = row.scrollLeft <= 4;
next.hidden = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
wrap.classList.toggle('is-start', prev.hidden);
wrap.classList.toggle('is-end', next.hidden);
}
function step(dir) {
cancelAnimationFrame(glide);
var r = row.getBoundingClientRect(), k = row.clientWidth / Math.max(1, r.width);
var pad = parseFloat(getComputedStyle(row).paddingLeft) || 0;
var target = row.scrollLeft + dir * row.clientWidth * 0.9, best = target, bd = Infinity;
Array.prototype.forEach.call(row.children, function (c) {
var x = (c.getBoundingClientRect().left - r.left) * k + row.scrollLeft - pad;
if (Math.abs(x - target) < bd) { bd = Math.abs(x - target); best = x; }
});
row.scrollTo({ left: Math.max(0, best), behavior: 'smooth' });
}
prev.addEventListener('click', function () { step(-1); });
next.addEventListener('click', function () { step(1); });
var drag = null, moved = false, glide = 0;
row.addEventListener('pointerdown', function (e) {
if (e.pointerType !== 'mouse' || e.button !== 0) return;
cancelAnimationFrame(glide);
moved = false;
drag = { id: e.pointerId, x: e.clientX, left: row.scrollLeft, lx: e.clientX, t: e.timeStamp, v: 0,
k: row.clientWidth / Math.max(1, row.getBoundingClientRect().width) };
});
row.addEventListener('pointermove', function (e) {
if (!drag || e.pointerId !== drag.id) return;
var dx = e.clientX - drag.x;
if (!moved) {
if (Math.abs(dx) < 6) return;
moved = true;
try { row.setPointerCapture(e.pointerId); } catch (err) {}
wrap.classList.add('is-dragging');
}
row.scrollLeft = drag.left - dx * drag.k;
var dt = e.timeStamp - drag.t;
if (dt > 0) {
drag.v = .7 * ((e.clientX - drag.lx) * drag.k / dt) + .3 * drag.v;
drag.t = e.timeStamp; drag.lx = e.clientX;
}
});
function release(e) {
if (!drag || e.pointerId !== drag.id) return;
var d = drag, v = -d.v, last = performance.now();
drag = null;
wrap.classList.remove('is-dragging');
if (!moved || e.timeStamp - d.t > 90) return;
(function roll() {
glide = requestAnimationFrame(function () {
var now = performance.now(), dt = Math.min(32, now - last), max = row.scrollWidth - row.clientWidth;
last = now;
row.scrollLeft += v * dt;
v *= Math.pow(.996, dt);
if (Math.abs(v) > .03 && row.scrollLeft > 0 && row.scrollLeft < max) roll();
});
})();
}
row.addEventListener('pointerup', release);
row.addEventListener('pointercancel', release);
row.addEventListener('click', function (e) {
if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
}, true);
row.addEventListener('scroll', sync, { passive: true });
window.addEventListener('resize', sync);
sync();
});
}
window.SITE_SHELVES = initShelves;
window.SITE_RENDER_WORKS = function (mode) {
var box = document.querySelector('[data-section="works"]');
if (!box) return;
var C = window.SITE_CONFIG || {};
var P = C.portfolio || {};
var T = window.SITE_T;
var U = window.SITE_UTIL;
if (mode !== 'warm' && (U.page === 'reviews' || U.page === 'services')) return;
var esc = U.esc, typo = U.typo;
var LANG = window.SITE_LANG;
var PHOTOS = window.SITE_PHOTOS || {};
var PRE = LANG === 'en' ? '/en' : '';
var UI = {
ru: { portfolio: 'Портфолио', all: 'Все', photo: 'фото', more: 'Похожие работы',
prev: 'Пролистать назад', next: 'Пролистать вперёд',
prevPhoto: 'Предыдущее фото', nextPhoto: 'Следующее фото',
site: 'Открыть сайт', learn: 'Подробнее', path: 'Где вы на сайте',
tgPost: 'Пост в Telegram', igPost: 'Пост в Instagram', video: 'видео',
empty: 'Работы скоро появятся.', soon: 'Скоро здесь появятся работы',
services: 'Услуги', includes: 'Что входит', steps: 'Как проходит', prices: 'Цены',
terms: 'Условия', works: 'Работы', where: 'Где посмотреть', reviews: 'Отзывы',
allReviews: 'Все отзывы', faq: 'Частые вопросы', otherSvc: 'Другие услуги',
order: 'Цены и как заказать',
aboutSite: 'О сайте', siteFeatures: 'Что умеет', siteControls: 'Управление',
siteTech: 'Как устроен сайт',
months: ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль',
'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'] },
en: { portfolio: 'Portfolio', all: 'All', photo: 'photo', more: 'Similar work',
prev: 'Scroll back', next: 'Scroll forward',
prevPhoto: 'Previous photo', nextPhoto: 'Next photo',
site: 'Open website', learn: 'Learn more', path: 'You are here',
tgPost: 'Telegram post (in Russian)', igPost: 'Instagram post', video: 'video',
empty: 'Work coming soon.', soon: 'Work coming soon',
services: 'Services', includes: 'What’s included', steps: 'How it works', prices: 'Prices',
terms: 'Terms', works: 'Work', where: 'Where to see it', reviews: 'Reviews',
allReviews: 'All reviews', faq: 'Questions', otherSvc: 'Other services',
order: 'Prices and how to order',
aboutSite: 'About this site', siteFeatures: 'Features', siteControls: 'Controls',
siteTech: 'How it works',
months: ['January', 'February', 'March', 'April', 'May', 'June', 'July',
'August', 'September', 'October', 'November', 'December'] }
}[LANG];
function count(n) {
if (LANG === 'en') return n + (n === 1 ? ' work' : ' works');
var a = n % 10, b = n % 100;
var w = a === 1 && b !== 11 ? 'работа' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'работы' : 'работ';
return n + ' ' + w;
}
var cats = (P.categories || []).filter(function (c) { return c && c.id; });
var catName = {}, catMore = {}, catOrg = {};
cats.forEach(function (c) {
catName[c.id] = T(c.name);
catMore[c.id] = [].concat(c.more || []).filter(function (m) {
return m && (T(m.url) || (m.links || []).some(function (l) { return T(l.url); }));
});
catOrg[c.id] = c.org && T(c.org.text) ? c.org : null;
});
var items = (P.items || []).filter(function (w) { return w && w.id && catName[w.category]; })
.map(function (w, i) { return { w: w, i: i }; })
.sort(function (a, b) {
var da = String(a.w.date || ''), db = String(b.w.date || '');
if (da !== db) return da < db ? 1 : -1;
return a.i - b.i;
})
.map(function (x) { return x.w; });
function inCat(id) { return items.filter(function (w) { return w.category === id; }); }
function photosOf(w) { return window.SITE_GALLERY(w, LANG, PHOTOS); }
function candidates(photo) {
if (photo.src === photo.thumb || photo.w === photo.tw) return '';
return ' srcset="' + esc(photo.thumb) + ' ' + photo.tw + 'w, ' + esc(photo.src) + ' ' + photo.w + 'w"';
}
function shelfImage(photo) {
return (window.SITE_SHELF_PHOTOS || {})[photo.thumb] || [photo.thumb];
}
if (mode === 'warm') {
var firstCategory = cats.find(function (c) {
return inCat(c.id).some(function (w) { return photosOf(w).length; });
});
if (!firstCategory) return;
inCat(firstCategory.id).map(function (w) { return photosOf(w)[0]; }).filter(Boolean).slice(0, 2)
.forEach(function (cover) {
var img = new Image();
img.fetchPriority = 'low';
img.src = shelfImage(cover)[0];
if (img.decode) img.decode().catch(function () {});
});
return;
}
function isVideo(p) { return !!(p && p.video); }
var CAMERA_ICON = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor"' +
' stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="15" rx="3"/>' +
'<circle cx="12" cy="12.5" r="3.5"/><path d="M8 5l1.5-2h5L16 5"/></svg>';
var PLAY_ICON = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="currentColor">' +
'<path d="M8 5.5v13l10.5-6.5z"/></svg>';
function urlPortfolio() { return PRE + '/portfolio/'; }
function urlCat(id) { return PRE + '/portfolio/' + id + '/'; }
function urlWork(w) { return PRE + '/portfolio/' + w.category + '/' + w.id + '/'; }
function ctaFor(url, cat) {
var host = (/^https?:\/\/(?:www\.)?([^\/?#]+)/i.exec(url) || [])[1] || '';
if (/^(t\.me|telegram\.me)$/i.test(host)) return UI.tgPost;
if (/^instagram\.com$/i.test(host)) return UI.igPost;
return cat === 'sites' ? UI.site : UI.learn;
}
function when(date, full) {
var m = /^(\d{4})(?:-(\d{1,2}))?/.exec(String(date || ''));
if (!m) return '';
if (!full || !m[2]) return m[1];
var month = UI.months[+m[2] - 1];
return month ? month + ' ' + m[1] : m[1];
}
function arrow(dir, label, cls) {
return '<button class="' + cls + ' ' + cls + '--' + dir + '" type="button" aria-label="' + esc(label) + '">' +
'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor"' +
' stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
(dir === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg></button>';
}
var ART_UI = {
ru: { title: 'Статьи', useful: 'Полезное', all: 'Все статьи', more: 'Ещё статьи',
services: 'Услуги по теме', min: 'мин чтения', calculate: 'Рассчитать стоимость сборки',
source: 'Материал из моего Telegram-канала ·', post: 'пост',
sources: 'Собрано из постов моего Telegram-канала:' },
en: { title: 'Articles', useful: 'Useful reading', all: 'All articles', more: 'More articles',
services: 'Related services', min: 'min read', calculate: 'Calculate the build fee',
source: 'From my Telegram channel (in Russian) ·', post: 'post',
sources: 'Based on posts from my Telegram channel (in Russian):' }
}[LANG];
function articles() { return U.articles(); }
function artCard(a) { return U.artCard(a); }
var eagerLeft = 2;
function card(w, withText) {
var ph = photosOf(w), cover = ph[0];
var top = cover && eagerLeft > 0;
if (top) eagerLeft--;
var priority = top && U.page === 'portfolio' ? ' fetchpriority="high"' :
(top ? '' : ' loading="lazy" fetchpriority="low"');
var title = T(w.title), text = String(T(w.text) || '').replace(/\n+/g, ' ');
var org = w.team && catOrg[w.category];
var meta = [when(w.date), org && T(org.work)].filter(Boolean).join(' · ');
var image = cover ? shelfImage(cover) : null;
var hint = image && image[1] && /^[a-zA-Z0-9+/=]+$/.test(image[1])
? ' style="background-image:url(data:image/webp;base64,' + image[1] + ');background-size:cover"' : '';
return '<a class="work fade" data-work-id="' + esc(w.id) + '" href="' + urlWork(w) + '">' +
'<span class="work__cover"' + hint + '>' +
(cover
? '<img src="' + esc(withText ? cover.thumb : image[0]) + '"' +
(withText ? candidates(cover) + ' sizes="(max-width: 520px) 100vw, 260px"' : '') + ' alt="' + esc(title) + '"' +
' width="' + cover.tw + '" height="' + cover.th + '"' + priority + ' decoding="async">'
: U.icon('link', 28)) +
'</span>' +
(ph.length > 1 || isVideo(cover)
? '<span class="work__count" aria-label="' + ph.length + ' ' + (isVideo(cover) ? UI.video : UI.photo) + '">' +
(isVideo(cover) ? PLAY_ICON : CAMERA_ICON) + ph.length + '</span>'
: '') +
'<span class="work__body">' +
(meta ? '<span class="work__meta">' + esc(meta) + '</span>' : '') +
'<span class="work__title">' + esc(typo(title)) + '</span>' +
(withText && text ? '<span class="work__text">' + esc(typo(text)) + '</span>' : '') +
'</span>' +
'</a>';
}
function brandOf(m) { return (U.brand || {})[m.icon] || 'var(--accent)'; }
function socials(m) {
return '<span class="socials">' + m.links.filter(function (l) { return T(l.url); }).map(function (l) {
var label = T(l.label) || l.icon;
if (!l.icon) {
return '<a class="socials__item socials__item--text" href="' + esc(T(l.url)) + '" target="_blank" rel="noopener">' +
esc(label) + '</a>';
}
return '<a class="socials__item" href="' + esc(T(l.url)) + '" target="_blank" rel="noopener"' +
' style="--brand: ' + brandOf(l) + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' +
U.icon(l.icon, 24) + '</a>';
}).join('') + '</span>';
}
function moreCard(m) {
var sub = T(m.sub);
if (m.links) {
return '<div class="work work--more work--group fade">' +
'<span class="work__cover" style="--brand: ' + brandOf(m) + '">' + U.icon(m.icon, 46) + '</span>' +
'<span class="work__body">' +
'<span class="work__title">' + esc(typo(T(m.title))) + '</span>' +
(sub ? '<span class="work__sub">' + esc(typo(sub)) + '</span>' : '') +
socials(m) +
'</span>' +
'</div>';
}
return '<a class="work work--more fade" href="' + esc(U.askUrl(T(m.url), m.ask)) + '" target="_blank" rel="noopener">' +
'<span class="work__cover" style="--brand: ' + brandOf(m) + '">' + U.icon(m.icon, 46) + '</span>' +
'<span class="work__body">' +
'<span class="work__title">' + esc(typo(T(m.title))) + '</span>' +
(sub ? '<span class="work__sub">' + esc(typo(sub)) + '</span>' : '') +
'</span>' +
'</a>';
}
function moreBanner(m) {
var sub = T(m.sub);
if (m.links) {
return '<div class="more more--group">' +
'<span class="link__icon" style="--brand: ' + brandOf(m) + '">' + U.icon(m.icon, 24) + '</span>' +
'<span class="more__text">' +
'<span class="more__title">' + esc(typo(T(m.title))) + '</span>' +
(sub ? '<span class="more__sub">' + esc(typo(sub)) + '</span>' : '') +
socials(m) +
'</span>' +
'</div>';
}
var VKu = (C.services || {}).orderVk;
var maxUrl = window.SITE_MAX_URL(C.links);
if (m.offer && /t\.me\//.test(T(m.url))) {
var sv = ((C.services || {}).pages || []).filter(function (x) { return x && x.id === m.ask; })[0];
var ic = sv && sv.icon ? sv.icon : (m.ask === 'extra' ? 'more' : m.icon);
var title = T(m.title);
return '<div class="more more--offer">' +
'<span class="link__icon" style="--brand: var(--accent)">' + U.icon(ic, 24) + '</span>' +
'<span class="more__text">' +
'<span class="more__title">' + esc(typo(title)) + '</span>' +
(sub ? '<span class="more__sub">' + esc(typo(sub)) + '</span>' : '') +
'</span>' +
'<span class="more__btns">' +
'<a class="more__btn more__btn--tg" data-contact-channel="telegram" href="' + esc(U.askUrl(T(m.url), m.ask)) + '" target="_blank" rel="noopener"' +
' aria-label="' + esc((LANG === 'en' ? 'Message me on Telegram: ' : 'Написать в Telegram: ') + title) + '">' +
U.icon('telegram', 16) + 'Telegram</a>' +
(VKu ? '<a class="more__btn more__btn--vk" data-contact-channel="vk" href="' + esc(VKu) + '" target="_blank" rel="noopener"' +
' aria-label="' + esc((LANG === 'en' ? 'Message me on VK: ' : 'Написать в ВК: ') + title) + '">' +
U.icon('vk', 16) + (LANG === 'en' ? 'VK' : 'ВК') + '</a>' : '') +
(maxUrl ? '<a class="more__btn more__btn--max" data-contact-channel="max" href="' + esc(maxUrl) + '" target="_blank" rel="noopener"' +
' aria-label="' + esc((LANG === 'en' ? 'Message me on MAX: ' : 'Написать в MAX: ') + title) + '">' +
U.icon('max', 16) + 'MAX</a>' : '') +
'</span>' +
'</div>';
}
return '<a class="more" href="' + esc(U.askUrl(T(m.url), m.ask)) + '" target="_blank" rel="noopener">' +
'<span class="link__icon" style="--brand: ' + brandOf(m) + '">' + U.icon(m.icon, 24) + '</span>' +
'<span class="more__text">' +
'<span class="more__title">' + esc(typo(T(m.title))) + '</span>' +
(sub ? '<span class="more__sub">' + esc(typo(sub)) + '</span>' : '') +
'</span>' +
U.icon('out', 18, 'more__arrow') +
'</a>';
}
function orgLine(id, key) {
var o = catOrg[id];
var line = o && T(o[key || 'text']);
if (!line) return '';
var href = T(o.url), text = esc(typo(line));
return href
? '<a class="org" href="' + esc(href) + '" target="_blank" rel="noopener">' + text + U.icon('out', 14) + '</a>'
: '<p class="org">' + text + '</p>';
}
function offersOf(id) { return (catMore[id] || []).filter(function (m) { return m.offer; }); }
function linksOf(id) { return (catMore[id] || []).filter(function (m) { return !m.offer; }); }
var SVC_IDS = {};
if (C.services && C.services.enabled !== false) {
(C.services.pages || []).forEach(function (s) { if (s && s.id) SVC_IDS[s.id] = 1; });
}
function linked(m) { return m.offer && SVC_IDS[m.ask]; }
function orderLink(id, classes) {
var o = offersOf(id).filter(linked)[0];
return o ? '<a class="' + (classes || 'shelf__order') + '" href="' + U.svc.path(o.ask) + '">' +
esc(UI.order) + U.icon('arrow', 14) + '</a>' : '';
}
function subLine(id) {
var a = orderLink(id), org = orgLine(id);
return a ? '<div class="shelf__sub">' + a + org + '</div>' : org;
}
function orderEnd() {
var o = P.order || {};
if (!T(o.title)) return '';
return '<div class="works-end fade">' +
'<span class="link__icon" style="--brand: var(--accent)">' + U.icon('chat', 24) + '</span>' +
'<span class="works-end__text">' +
'<span class="works-end__title">' + esc(typo(T(o.title))) + '</span>' +
(T(o.sub) ? '<span class="works-end__sub">' + esc(typo(T(o.sub))) + '</span>' : '') +
'</span>' +
U.cta(o.ask) +
'</div>';
}
function shelfRow(id, title, allHref, allLabel, cards, sub) {
return '<section class="shelf fade" aria-labelledby="shelf-' + esc(id) + '">' +
'<div class="shelf__head">' +
'<h2 class="shelf__title" id="shelf-' + esc(id) + '">' +
(allHref ? '<a href="' + allHref + '">' + esc(title) + '</a>' : esc(title)) + '</h2>' +
(allHref
? '<a class="shelf__all" href="' + allHref + '">' + allLabel + U.icon('arrow', 15) + '</a>'
: '') +
'</div>' +
(sub || '') +
'<div class="shelf__wrap">' +
'<div class="shelf__row">' + cards + '</div>' +
arrow('prev', UI.prev, 'shelf__nav') + arrow('next', UI.next, 'shelf__nav') +
'</div>' +
'</section>';
}
function shelf(id, list, title, allHref, total, cat) {
var allLabel = esc(UI.all) + ' <span>' + (total || list.length) + '</span>';
var cards = list.map(function (w) { return card(w, false); }).join('') + (id === 'more' ? '' : linksOf(cat || id).map(moreCard).join(''));
return shelfRow(id, title, allHref, allLabel, cards, cat ? '' : subLine(id));
}
function crumbs(trail, current) {
var h = C.hero || {};
var av = U.asset(h.avatar);
return '<nav class="crumbs' + (current ? ' crumbs--section' : '') + ' fade" aria-label="' + esc(UI.path) + '">' +
'<a class="crumbs__me" href="' + PRE + '/" aria-label="' + esc(T(h.name)) + '">' +
(av ? '<img src="' + esc(av) + '" alt="" width="28" height="28">' : '') +
'<span>' + esc(T(h.name)) + '</span></a>' +
trail.map(function (c) {
return '<span class="crumbs__sep" aria-hidden="true">›</span><a href="' + esc(c.href) + '">' + esc(c.label) + '</a>';
}).join('') +
(current ? '<span class="crumbs__end"><span class="crumbs__sep" aria-hidden="true">›</span>' +
'<span class="crumbs__current" aria-current="page">' + esc(current) + '</span></span>' : '') +
'</nav>';
}
function pageModules(record) {
return (record.modules || []).map(function (block) {
var heading = T(block.title) || '', value = T(block.text) || '';
var label = heading ? '<h2>' + U.svc.priceText(heading) + '</h2>' : '';
var lines = String(value).split(/\r?\n/).filter(function (line) { return line.trim(); });
var body = '';
if (block.type === 'text') body = lines.map(function (line) { return '<p>' + U.svc.priceText(line) + '</p>'; }).join('');
if (block.type === 'list' && lines.length) body = '<ul>' + lines.map(function (line) { return '<li>' + U.svc.priceText(line) + '</li>'; }).join('') + '</ul>';
if (block.type === 'faq' && heading && value) return faqBlock([{q:block.title,a:block.text}]);
if (block.type === 'image' && /^\/?assets\/(?:img|portfolio|uploads)\/(?:[\w-]+\/)*[\w.-]+\.(?:png|jpe?g|webp|svg)$/i.test(block.image)) {
body = '<figure class="art__fig"><img loading="lazy" decoding="async" src="/' + esc(block.image.replace(/^\//,'')) + '" alt="' + esc(value || heading) + '"></figure>';
}
return body ? '<section class="art art__body">' + label + body + '</section>' : '';
}).join('');
}
function faqBlock(items) {
return '<div class="faq fade">' + items.map(function (item) {
return '<details class="faq__item"><summary class="faq__q"><span>' + esc(typo(T(item.q))) + '</span>' +
U.icon('arrow', 16, 'faq__mark') + '</summary>' +
'<p class="faq__a">' + U.svc.priceText(U.svc.keep(typo(T(item.a)))) + '</p></details>';
}).join('') + '</div>';
}
var portfolioName = T(P.title) || UI.portfolio;
var index = new Map(items.map(function (w) { return [w.id, w]; }));
var sharedIds = U.page === 'portfolio' ? new URLSearchParams(location.search).get('selection') : null;
if (sharedIds !== null) {
var selected = Array.from(new Set(sharedIds.split(',')))
.map(function (id) { return index.get(id); }).filter(Boolean);
var heading = LANG === 'en' ? 'Shared collection' : 'Подборка работ';
var allWorks = LANG === 'en' ? 'Full portfolio' : 'Все работы';
box.innerHTML = '<header class="pagehead fade"><h2 class="pagehead__title">' + heading + '</h2>' +
'<p class="pagehead__sub">' + (selected.length ? count(selected.length) :
(LANG === 'en' ? 'No projects found for this link.' : 'По этой ссылке работ не найдено.')) + '</p>' +
'<a class="shelf__order" href="' + urlPortfolio() + '">' + allWorks + U.icon('arrow', 16) + '</a></header>' +
'<div class="works__grid">' + selected.map(function (w) { return card(w, true); }).join('') + '</div>';
} else if (U.page === 'portfolio') {
var jumps = [];
var shelves = cats.map(function (c) {
var list = inCat(c.id);
if (!list.length && P.showEmpty !== true && !catMore[c.id].length) return '';
jumps.push('<a class="svc-links__item" href="#shelf-' + esc(c.id) + '">' + esc(catName[c.id]) + '</a>');
return list.length ? shelf(c.id, list, catName[c.id], urlCat(c.id)) : soonShelf(c.id, catName[c.id]);
}).join('');
var nav = jumps.length > 1 ? '<nav class="svc-links svc-jumps" aria-label="' +
(LANG === 'en' ? 'Portfolio categories' : 'Разделы портфолио') + '">' + jumps.join('') + '</nav>' : '';
var markup = shelves ? nav + shelves + orderEnd() : '<p class="works__empty fade">' + esc(UI.empty) + '</p>';
var existing = new Map();
box.querySelectorAll('a.work[data-work-id] .work__cover img').forEach(function (img) {
existing.set(img.closest('a.work').dataset.workId, img);
});
if (existing.size) {
var template = document.createElement('template');
template.innerHTML = markup;
var fragment = document.adoptNode(template.content);
if (document.documentElement.classList.contains('motion-fail') && box.getAnimations && box.animate) {
var resumeEntry = function (selector, property) {
var first = box.querySelector(selector);
if (!first) return;
var active = first.getAnimations().find(function (a) { return a.transitionProperty === property; });
if (!active || active.startTime == null || !active.effect || !active.effect.getKeyframes) return;
var frames = active.effect.getKeyframes(), timing = active.effect.getTiming();
fragment.querySelectorAll(selector).forEach(function (item) {
item.animate(frames, timing).startTime = active.startTime;
});
};
resumeEntry('.shelf.fade', 'translate');
resumeEntry('.shelf .work.fade', 'scale');
}
fragment.querySelectorAll('a.work[data-work-id] .work__cover img').forEach(function (img) {
var previous = existing.get(img.closest('a.work').dataset.workId);
if (previous && previous.getAttribute('src') === img.getAttribute('src') &&
!previous.hasAttribute('srcset') && previous.alt === img.alt &&
previous.getAttribute('loading') === img.getAttribute('loading') &&
previous.getAttribute('fetchpriority') === img.getAttribute('fetchpriority')) img.replaceWith(previous);
});
box.replaceChildren(fragment);
} else {
box.innerHTML = markup;
}
}
function soonShelf(id, title) {
var rest = catMore[id].filter(function (m) { return !linked(m); });
return '<section class="shelf fade" aria-labelledby="shelf-' + esc(id) + '">' +
'<div class="shelf__head"><h2 class="shelf__title" id="shelf-' + esc(id) + '">' + esc(title) + '</h2></div>' +
subLine(id) +
(rest.length ? rest.map(moreBanner).join('') :
'<div class="soon">' +
'<span class="soon__icon">' +
'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor"' +
' stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/>' +
'<path d="M12 7v5l3 2"/></svg>' +
'</span>' +
'<span class="soon__text">' + esc(UI.soon) + '</span>' +
'</div>') +
'</section>';
}
if (U.page === 'category') {
var cat = cats.filter(function (c) { return c.id === U.cat; })[0] || {};
var list = inCat(U.cat);
var about = T(cat.description);
box.innerHTML = crumbs([{ href: urlPortfolio(), label: portfolioName }]) +
'<header class="pagehead fade">' +
'<h1 class="pagehead__title">' + esc(catName[U.cat] || '') + '</h1>' +
'<p class="pagehead__sub">' + esc(count(list.length)) + '</p>' +
(about ? '<p class="pagehead__text">' + esc(typo(about)) + '</p>' : '') +
orgLine(U.cat) +
'</header>' +
offersOf(U.cat).map(moreBanner).join('') +
'<div class="works__grid">' + list.map(function (w) { return card(w, true); }).join('') +
linksOf(U.cat).map(moreCard).join('') + '</div>';
}
var PARTS = {
cpu:      { icon: 'cpu',    ru: 'Процессор',         en: 'Processor' },
gpu:      { icon: 'gpu',    ru: 'Видеокарта',        en: 'Graphics card' },
mb:       { icon: 'board',  ru: 'Материнская плата', en: 'Motherboard' },
ram:      { icon: 'ram',    ru: 'Память',            en: 'Memory' },
ssd:      { icon: 'drive',  ru: 'Накопитель',        en: 'Storage' },
cool:     { icon: 'fan',    ru: 'Охлаждение',        en: 'Cooling' },
psu:      { icon: 'power',  ru: 'Блок питания',      en: 'Power supply' },
case:     { icon: 'tower',  ru: 'Корпус',            en: 'Case' },
camera:   { icon: 'camera', ru: 'Камера',            en: 'Camera' },
platform: { icon: 'layers', ru: 'Платформа',         en: 'Platform' },
tech:     { icon: 'code',   ru: 'Технологии',        en: 'Technologies' }
};
function specsBlock(list) {
if (!list.length) return '';
return '<ul class="specs' + (list.length === 1 ? ' specs--one' : '') + '">' + list.map(function (s) {
var p = PARTS[s.part];
return p
? '<li class="specs__item"><span class="specs__ic">' + U.icon(p.icon, 22) + '</span>' +
'<span class="specs__txt"><span class="specs__k">' + esc(LANG === 'en' ? p.en : p.ru) + '</span>' +
'<span class="specs__v">' + U.svc.priceText(typo(s.name)) + '</span></span></li>'
: '<li class="specs__item specs__item--tag"><span class="specs__ic">' + U.icon('check', 15) + '</span>' +
'<span class="specs__v">' + U.svc.priceText(typo(s.name)) + '</span></li>';
}).join('') + '</ul>';
}
function reviewBlock(r) {
var text = r && T(r.text);
if (!text) return '';
var who = [T(r.role), T(r.source)].filter(Boolean).join(' · ');
return '<figure class="review">' +
'<svg class="review__mark" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" fill="currentColor">' +
'<path d="M4.6 18.3c-1-1.1-1.6-2.3-1.6-4.3 0-3.5 2.5-6.6 6-8.2l.9 1.4C6.6 9 6 11 5.7 12.4c.7-.4 1.6-.5 2.4-.4 2.2.2 3.9 2 3.9 4.3a4.4 4.4 0 0 1-4.4 4.4c-1.3 0-2.5-.6-3.1-1.4Zm10 0c-1-1.1-1.6-2.3-1.6-4.3 0-3.5 2.5-6.6 6-8.2l.9 1.4c-3.3 1.8-3.9 3.8-4.2 5.2.7-.4 1.6-.5 2.4-.4 2.2.2 3.9 2 3.9 4.3a4.4 4.4 0 0 1-4.4 4.4c-1.3 0-2.5-.6-3.1-1.4Z"/></svg>' +
'<blockquote class="review__text">' +
String(text).split(/\n+/).filter(function (s) { return s.trim(); })
.map(function (s) { return '<p>' + esc(typo(s.trim())) + '</p>'; }).join('') +
'</blockquote>' +
'<figcaption class="review__who">' +
'<span class="review__name">' + esc(T(r.name)) + '</span>' +
(who ? '<span class="review__role">' + esc(who) + '</span>' : '') +
'</figcaption>' +
'</figure>';
}
if (U.page === 'work') {
var w = items.filter(function (x) { return x.id === U.work; })[0];
if (!w) { box.innerHTML = '<p class="works__empty fade">' + esc(UI.empty) + '</p>'; box.hidden = false; return; }
var ph = photosOf(w), title = T(w.title);
var ratio = ph[0] ? Math.min(16 / 9, Math.max(3 / 4, ph[0].w / ph[0].h)) : 4 / 3;
var narrow = ph.length ? Math.min.apply(null, ph.map(function (p) { return p.w / p.h; })) : 4 / 3;
var ratioWide = narrow > 4 / 3 ? Math.min(16 / 9, narrow) : 4 / 3;
var specs = (w.specs || []).map(function (s) {
return s && s.part ? { part: PARTS[s.part] ? s.part : '', name: T(s.name) } : { part: '', name: T(s) };
}).filter(function (s) { return s.name; });
var stats = (w.stats || []).filter(function (s) { return s && T(s.value); });
var url = T(w.url);
var order = SVC_IDS[w.service]
? '<a class="cta-btn work-page__order" href="' + U.svc.path(w.service) + '">' +
esc(LANG === 'en' ? 'Order a similar website' : 'Заказать похожий сайт') + U.icon('arrow', 14) + '</a>'
: orderLink(w.category, 'cta-btn work-page__order');
var related = (C.services && C.services.pages || []).find(function (page) { return page.id === w.relatedService; });
var serviceLink = related ? '<a class="svc-links__item" href="' + U.svc.path(related.id) + '">' +
esc(T(related.title)) + U.icon('arrow', 15) + '</a>' : '';
var paired = order && url;
var external = url && url.charAt(0) !== '/';
var project = url
? '<a class="cta-btn' + (paired ? ' work-page__project--secondary' : '') +
'" href="' + esc(external ? url : PRE + url) + '"' + (external ? ' target="_blank" rel="noopener"' : '') + '>' +
esc(T(w.cta) || ctaFor(url, w.category)) + U.icon(paired && external ? 'out' : 'arrow', 16) + '</a>'
: '';
var selection = window.SiteRelated.select(w, items);
var matches = selection.matches;
var linked = selection.link;
var crossLink = linked ? '<a class="svc-links__item" href="' + esc(urlWork(linked)) + '">' +
esc(w.relatedLink[LANG] || T(linked.title)) + U.icon('arrow', 15) + '</a>' : '';
var media = ph.length
? '<div class="gallery fade" style="--r-phone:' + ratio.toFixed(4) + ';--r-wide:' + ratioWide.toFixed(4) + '">' +
'<div class="gallery__track" tabindex="0">' +
ph.map(function (p, i) {
var label = title + (ph.length > 1 ? ' — ' + (isVideo(p) ? UI.video : UI.photo) + ' ' + (i + 1) : '');
if (isVideo(p)) {
return '<figure class="gallery__slide"><video src="' + esc(p.video) + '" poster="' + esc(p.src) + '"' +
' width="' + p.w + '" height="' + p.h + '" controls playsinline preload="none"' +
' aria-label="' + esc(label) + '"></video></figure>';
}
return '<figure class="gallery__slide"><img src="' + esc(p.src) + '" alt="' +
esc(label) + '" width="' + p.w +
'" height="' + p.h + '"' + (i ? ' loading="lazy"' : '') + ' decoding="async"></figure>';
}).join('') +
'</div>' +
(ph.length > 1
? arrow('prev', UI.prevPhoto, 'gallery__nav') + arrow('next', UI.nextPhoto, 'gallery__nav') +
'<span class="gallery__count">1 / ' + ph.length + '</span>'
: '') +
'</div>'
: '';
var caseSummary = w.caseSummary;
var caseLabels = LANG === 'en' ? ['The task', 'What we did', 'Result'] : ['Задача', 'Что сделали', 'Результат'];
var markup = crumbs([
{ href: urlPortfolio(), label: portfolioName },
{ href: urlCat(w.category), label: catName[w.category] }
]) +
(caseSummary ? '' : media) +
'<article class="work-page fade">' +
'<p class="work-page__meta">' + esc([catName[w.category], when(w.date, true)].filter(Boolean).join(' · ')) + '</p>' +
'<h1 class="work-page__title">' + esc(typo(title)) + '</h1>' +
(w.team ? orgLine(w.category, 'work') : '') +
(stats.length
? '<ul class="stats" style="--n:' + Math.min(stats.length, 4) + ';--m:' + (stats.length > 3 ? 2 : stats.length) + '">' + stats.map(function (s) {
return '<li class="stats__item"><span class="stats__num">' + U.svc.priceText(T(s.value)) + '</span>' +
'<span class="stats__label">' + esc(typo(T(s.label) || '')) + '</span></li>';
}).join('') + '</ul>'
: '') +
(caseSummary ? '<dl class="work-page__summary">' + ['task', 'work', 'result'].map(function (key, i) {
return '<div><dt>' + esc(caseLabels[i]) + '</dt><dd>' + U.svc.priceText(typo(T(caseSummary[key]))) + '</dd></div>';
}).join('') + '</dl>' : '<div class="work-page__text">' +
String(T(w.text) || '').split(/\n+/).filter(function (s) { return s.trim(); })
.map(function (s) { return '<p>' + U.svc.priceText(typo(s.trim())) + '</p>'; }).join('') +
'</div>') +
(caseSummary ? media : '') +
(paired ? '' : order) +
specsBlock(specs) +
(paired ? '<div class="work-page__actions">' + order + project + serviceLink + '</div>' : '') +
pageModules(w) + reviewBlock(w.review) +
(paired ? '' : project + serviceLink) +
crossLink +
(catMore[w.category] || []).map(moreBanner).join('') +
'</article>' +
(matches.length
? shelf('more', matches, UI.more, urlCat(w.category), inCat(w.category).length, w.category)
: '');
var existing = new Map();
var prerender = new URLSearchParams(location.search).has('prerender');
if (!prerender) box.querySelectorAll('.gallery__slide img').forEach(function (img) {
existing.set(img.getAttribute('src'), img);
});
var template = document.createElement('template');
template.innerHTML = markup;
var fragment = document.adoptNode(template.content);
fragment.querySelectorAll('.gallery__slide img').forEach(function (img) {
var old = existing.get(img.getAttribute('src'));
if (!old || old.getAttribute('width') !== img.getAttribute('width') ||
old.getAttribute('height') !== img.getAttribute('height')) return;
existing.delete(img.getAttribute('src'));
if (old.alt !== img.alt) old.alt = img.alt;
old.parentElement.classList.remove('is-cur');
img.parentElement.replaceWith(old.parentElement);
});
box.replaceChildren(fragment);
}
if (U.page === 'service' && U.svc) {
var SV = C.services || {}, S2 = U.svc;
var pages = (SV.pages || []).filter(function (x) { return x && x.id; });
var sp = pages.filter(function (x) { return x.id === U.svcId; })[0];
if (!sp) { box.innerHTML = '<p class="works__empty fade">' + esc(UI.empty) + '</p>'; box.hidden = false; return; }
var choices = (sp.choices || []).map(function (id) {
return pages.find(function (page) { return page.id === id; });
}).filter(Boolean);
var head = function (t) { return '<h2 class="links__group fade">' + esc(t) + '</h2>'; };
var price = S2.price(sp), priceNote = S2.keep(T(sp.heroPriceNote || sp.priceNote)), priceIncludes = T(sp.priceIncludes);
var priceBadge = !price && choices.length ? '' : '<p class="svc-hero__price' + (price ? '' : ' svc-hero__price--deal') + '">' + S2.priceText(price || S2.deal) + '</p>';
if (priceNote) {
priceBadge = '<div class="svc-hero__pricing">' + priceBadge +
'<p class="svc-hero__price svc-hero__price--note">' + S2.priceText(priceNote) + '</p></div>';
}
var rates = S2.shortRates(sp);
if (rates.length) {
priceBadge = '<div class="svc-hero__pricing">' + rates.map(function (rate, i) {
return '<span class="svc-hero__price' + (i ? ' svc-hero__price--note' : '') + '">' + S2.priceText(rate) + '</span>';
}).join('') + '<a class="svc-price-jump" href="#prices">' +
esc(LANG === 'en' ? 'All prices' : 'Все цены') + '</a></div>';
}
var K = sp.calc;
var hasCalc = K && K.fixed && K.threshold;
var topEstimate = sp.id === 'pc-build' && hasCalc;
var lead = String(T(sp.lead) || '').split(/\n+/).filter(function (x) { return x.trim(); })
.map(function (x) { return '<p>' + esc(typo(x.trim())) + '</p>'; }).join('');
var brief = topEstimate ? T(sp.heroLead || sp.short) : '';
var summary = brief ? '<p>' + esc(typo(brief)) + '</p>' : lead;
var relatedPages = (sp.relatedServices || []).map(function (id) {
return pages.find(function (p) { return p.id === id; });
}).filter(Boolean);
var list = sp.workIds ? sp.workIds.map(function (id) {
return items.find(function (work) { return work.id === id; });
}).filter(Boolean) : (sp.cat ? inCat(sp.cat) : []);
var hero =
'<header class="svc-hero fade">' +
'<span class="svc-hero__ic">' + U.icon(sp.icon || 'check', 28) + '</span>' +
'<h1 class="svc-hero__title">' + esc(typo(T(sp.title))) + '</h1>' +
priceBadge +
(priceIncludes ? '<p class="svc-price-includes">' + esc(priceIncludes) + '</p>' : '') +
'<div class="svc-hero__lead">' + summary + '</div>' +
'<div class="svc-hero__actions">' +
U.cta(sp.id, null, topEstimate ? 'svc-estimate__go' : '') +
(list.length
? '<a class="svc-hero__jump" href="#shelf-svc">' +
esc(LANG === 'en' ? 'View projects' : 'Посмотреть работы') + U.icon('arrow', 17) + '</a>' : '') +
'</div>' +
(relatedPages.length ? '<div class="svc-links svc-hero__related">' + relatedPages.map(function (relatedPage) {
return '<a class="svc-links__item" href="' + S2.path(relatedPage.id) + '">' +
esc(T(relatedPage.title)) + U.icon('arrow', 15) + '</a>';
}).join('') + '</div>' : '') +
'</header>';
var notes = S2.notes(sp.notes), prices = '';
if ((sp.prices || []).length) {
prices = '<h2 id="prices" class="links__group fade">' + esc(UI.prices) + '</h2>' + '<div class="svc fade"><ul class="svc__list">' + S2.rows(sp.prices, sp) + '</ul>' +
(notes ? '<div class="svc__foot">' + notes + '</div>' : '') + '</div>';
} else if (notes) {
prices = head(UI.terms) + '<div class="svc fade"><div class="svc__foot svc__foot--only">' + notes + '</div></div>';
}
var calc = '';
if (hasCalc) {
var lab = esc(T(K.label)), calcTitle = head(T(K.title));
calc = (topEstimate ? '' : calcTitle) +
'<div id="calculator" class="svc-calc fade" data-calc="' + esc(sp.id) + '">' +
(topEstimate ? calcTitle : '') +
'<div class="svc-calc__in">' +
'<label class="svc-calc__label" for="calc-sum">' + lab + '</label>' +
'<span class="svc-calc__field"><input id="calc-sum" class="svc-calc__sum" disabled aria-describedby="calc-note" type="text" inputmode="numeric" autocomplete="off" size="1"' +
' value="' + esc(String(K.value || K.threshold)) + '"><span class="svc-calc__cur">₽</span></span>' +
'<input class="svc-calc__range" disabled type="range" aria-label="' + lab + '" min="0" max="1000" step="1" value="500">' +
'</div>' +
'<div class="svc-calc__out" aria-live="polite">' +
'<span class="svc-calc__label">' + esc(T(K.result)) + '</span>' +
'<span class="svc-calc__price"></span>' +
'<span id="calc-note" class="svc-calc__note"></span>' +
(topEstimate ? '' : U.cta(sp.id, T(K.button), 'svc-calc__go', T(K.buttonVk))) +
'</div>' +
(T(K.hint) ? '<p class="svc-calc__hint">' + esc(typo(T(K.hint))) + '</p>' : '') +
'</div>';
}
var html = crumbs([{ href: PRE + '/services/', label: T(SV.title) || UI.services }]);
if (topEstimate) {
html += '<div class="svc-estimate">' + hero + calc + '</div>' + prices;
if (lead && summary !== lead) {
html += '<div class="svc svc-lead svc-estimate__description fade"><div class="svc-hero__lead">' + lead + '</div></div>';
}
} else {
html += hero;
}
if (choices.length) {
html += '<div class="svc-grid">' + choices.map(S2.card).join('') + '</div>';
}
var nums = (sp.stats || []).filter(function (x) { return x && T(x.value); });
if (nums.length) {
html += '<ul class="stats svc-stats fade" style="--n:' + Math.min(nums.length, 4) + ';--m:' + (nums.length > 3 ? 2 : nums.length) + '">' +
nums.map(function (x) {
return '<li class="stats__item"><span class="stats__num">' + esc(T(x.value)) + '</span>' +
'<span class="stats__label">' + esc(typo(T(x.label) || '')) + '</span></li>';
}).join('') + '</ul>';
}
if ((sp.features || []).length) {
html += head(UI.includes) + '<div class="svc-feats">' + sp.features.map(function (f) {
return '<div class="svc-feat fade"><span class="svc-feat__ic">' + U.icon(f.icon || 'check', 22) + '</span>' +
'<span class="svc-feat__title">' + esc(typo(T(f.title))) + '</span>' +
'<span class="svc-feat__text">' + esc(S2.keep(typo(T(f.text)))) + '</span></div>';
}).join('') + '</div>';
}
if ((sp.steps || []).length) {
html += head(UI.steps) + '<ol class="svc-steps fade">' + sp.steps.map(function (st, i) {
return '<li class="svc-steps__item"><span class="svc-steps__num">' + (i + 1) + '</span>' +
'<span class="svc-steps__txt"><span class="svc-steps__title">' + esc(typo(T(st.title))) + '</span>' +
'<span class="svc-steps__text">' + esc(S2.keep(typo(T(st.text)))) + '</span></span></li>';
}).join('') + '</ol>';
}
var KIT = (sp.kit && typeof sp.kit === 'object') ? sp.kit : (SV.kit || {});
if (sp.kit && (KIT.items || []).length) {
if (!KIT.photo) {
html += head(T(KIT.title)) + '<ul class="specs fade">' + KIT.items.map(function (k) {
return '<li class="specs__item"><span class="specs__ic">' + U.icon(k.icon || 'check', 22) + '</span>' +
'<span class="specs__txt"><span class="specs__k">' + esc(typo(T(k.title))) + '</span>' +
'<span class="specs__v">' + esc(typo(T(k.text))) + '</span></span></li>';
}).join('') + '</ul>';
} else {
html += head(T(KIT.title)) + '<div class="svc-kit' + (KIT.photo ? '' : ' svc-kit--list') + ' fade">' +
(KIT.photo ? '<img class="svc-kit__photo" src="' + esc(U.asset(KIT.photo)) + '" alt="' + esc(T(KIT.alt)) + '" loading="lazy" width="1600" height="1200">' : '') +
'<ul class="svc-kit__list">' + KIT.items.map(function (k) {
return '<li><span class="svc-feat__ic">' + U.icon(k.icon || 'check', 20) + '</span>' +
'<span><span class="svc-kit__title">' + esc(typo(T(k.title))) + '</span>' +
'<span class="svc-kit__text">' + esc(typo(T(k.text))) + '</span></span></li>';
}).join('') + '</ul></div>';
}
}
if (!topEstimate) html += prices + calc;
var chans = [].concat(sp.links || []).reduce(function (all, id) { return all.concat(linksOf(id)); }, []);
if (list.length) {
html += shelf('svc', list, UI.works, sp.cat ? urlCat(sp.cat) : '', list.length, sp.cat || 'svc');
var inRow = linksOf(sp.cat);
chans = chans.filter(function (m) { return inRow.indexOf(m) < 0; });
}
if (chans.length) {
html += head(list.length ? UI.where : UI.works) +
(T(sp.workRole) ? '<p class="svc-work-role fade">' + esc(typo(T(sp.workRole))) + '</p>' : '') +
chans.map(moreBanner).join('');
}
var R = C.reviews || {}, revs = [];
if (sp.reviews && R.enabled !== false) {
var re = new RegExp(sp.reviews, 'i');
revs = (R.items || []).filter(function (r) { return r && r.what && (r.group || 'build') === 'build' && re.test(r.what.ru || T(r.what)); })
.map(function (r) { return S2.review(r); });
}
list.filter(function (w) { return w.review && T(w.review.text); }).forEach(function (w) {
revs.push(S2.review({ name: w.review.name, quote: w.review.text, what: { ru: T(w.title), en: T(w.title) } }, urlWork(w)));
});
if (revs.length) {
html += '<div class="svc-head fade"><h2 class="links__group">' + esc(UI.reviews) + '</h2>' +
'<a class="shelf__all" href="' + PRE + '/reviews/">' + esc(UI.allReviews) + U.icon('arrow', 15) + '</a></div>' +
'<div class="revs">' + revs.slice(0, 6).join('') + '</div>';
}
var useful = articles().filter(function (a) { return (a.services || []).indexOf(sp.id) >= 0; });
if (useful.length) {
var related = useful.slice(0, 3).map(function (a) { return U.artCard(a, true); }).join('');
html += shelfRow('useful', ART_UI.useful, PRE + '/articles/', esc(ART_UI.all), related);
}
if ((sp.faq || []).length) {
html += head(UI.faq) + faqBlock(sp.faq);
}
html += S2.order(sp.ask);
var rest = pages.filter(function (x) { return x.id !== sp.id && x.listed !== false && choices.indexOf(x) < 0 && relatedPages.indexOf(x) < 0; });
if (rest.length) {
html += head(UI.otherSvc) + '<div class="svc-links fade">' + rest.map(function (x) {
return '<a class="svc-links__item" href="' + S2.path(x.id) + '">' + U.icon(x.icon || 'check', 18) +
'<span>' + esc(typo(T(x.title))) + '</span></a>';
}).join('') + '</div>';
}
box.innerHTML = html + pageModules(sp) + S2.seller();
}
if (U.page === 'contacts' && C.contacts) {
var contact = C.contacts;
var mapLinks = [
[contact.yandexMapUrl, LANG === 'en' ? 'Yandex Maps' : 'Яндекс Карты'],
[contact.mapUrl, '2ГИС'],
[contact.googleMapUrl, LANG === 'en' ? 'Google Maps' : 'Google Карты']
].filter(function (link) { return link[0]; }).map(function (link) {
var label = LANG === 'en' && link[1] === '2ГИС' ? '2GIS' : link[1];
return '<a class="contact-text-link" href="' + esc(link[0]) + '" target="_blank" rel="noopener">' +
U.icon('out', 16) + '<span>' + esc(label) + '</span></a>';
}).join('');
var contactTitle = T(contact.title);
var contactPlace = [T(contact.city), T(contact.region), T(contact.country)].filter(Boolean).join(', ');
var serviceConfig = C.services || {};
var mail = (C.links || []).find(function (link) { return link && /^mailto:/i.test(T(link.url)); });
var profile = C.hero || {}, bio = T(contact.bio);
var avatar = U.asset(profile.avatar);
var nick = T(profile.nick), nickStory = T(contact.nickStory);
var contactLabel = LANG === 'en' ? 'Contact' : 'Контакты';
var freeTime = T(contact.freeTime);
var story = [['laptop', contact.pcStory], ['code', contact.codeStory], ['camera', contact.photoStory]]
.map(function (row) {
var text = T(row[1]);
return text ? '<p>' + U.icon(row[0], 20) + '<span>' + esc(typo(text)) + '</span></p>' : '';
}).join('');
var profileLinks = [
[P.enabled !== false && items.length, urlPortfolio(), portfolioName],
[articles().length, PRE + '/articles/', T((C.articles || {}).title) || ART_UI.title],
[C.reviews && C.reviews.enabled !== false && (C.reviews.items || []).length, PRE + '/reviews/', UI.reviews]
].filter(function (link) { return link[0]; }).map(function (link) {
return '<a href="' + link[1] + '">' + esc(link[2]) + U.icon('arrow', 14) + '</a>';
}).join('');
box.innerHTML = crumbs([], contactTitle) +
'<header class="svc-hero contact-profile fade">' +
(avatar ? '<img class="contact-profile__photo" src="' + esc(avatar) + '" alt="" width="180" height="180">' : '') +
'<div class="contact-profile__info">' +
'<div class="contact-profile__head"><h1>' + esc(T(profile.name) || contactTitle) + '</h1>' +
(nick ? '<span class="nick contact-profile__nick">' + esc(nick) + '</span>' : '') + '</div>' +
'<div class="about">' + U.aboutFacts(profile, true) + '</div>' +
(bio ? '<p class="contact-profile__bio">' + esc(typo(bio)) + '</p>' : '') +
'<div class="contact-profile__links"><a href="#contacts">' + esc(contactLabel) +
U.icon('arrow', 15) + '</a>' + profileLinks + '</div>' +
'</div>' +
'</header>' +
(story || nickStory || freeTime ? '<div class="contact-stories">' +
(story ? '<section class="contact-story fade"><h2>' + (LANG === 'en' ? 'My story' : 'Моя история') +
'</h2>' + story + '</section>' : '') +
(nickStory || freeTime ? '<div class="contact-aside fade">' +
(nickStory ? '<section class="contact-nickname">' +
'<button class="contact-baguette" type="button" aria-label="' + (LANG === 'en' ? 'Baguette' : 'Багет') + '"></button>' +
'<h2>' + (LANG === 'en' ? 'Why ' : 'Почему ') + esc(nick || (LANG === 'en' ? 'this nickname' : 'такой ник')) + '?</h2>' +
'<p>' + esc(typo(nickStory)) + '</p></section>' : '') +
(freeTime ? '<section class="contact-leisure"><h2>' + (LANG === 'en' ? 'Future plans' : 'Планы на будущее') +
'</h2><p>' + esc(typo(freeTime)) + '</p></section>' : '') +
'</div>' : '') +
'</div>' : '') +
'<section id="contacts" class="svc-hero contact-hero fade" tabindex="-1">' +
'<div class="contact-hero__details">' +
'<h2>' + esc(contactLabel) + '</h2>' +
'<div class="contact-hero__place">' + U.icon('pin', 17) + '<span>' + esc(contactPlace) + '</span></div>' +
'<p>' + esc(typo(T(serviceConfig.order))) + '</p>' +
'</div>' +
'<div class="contact-hero__actions">' +
U.cta(serviceConfig.ask) +
(mail ? '<div class="svc-links contact-links"><a class="contact-text-link" data-contact-channel="email" href="' + esc(T(mail.url)) + '">' +
U.icon('email', 16) + '<span>' + esc(T(mail.handle) || T(mail.label)) + '</span></a></div>' : '') +
'</div>' +
'</section>' +
'<div class="svc-feats contact-areas">' + contact.areas.map(function (area) {
return '<section class="svc-feat fade"><span class="svc-feat__ic">' + U.icon(area.icon, 22) + '</span>' +
'<h2 class="svc-feat__title">' + esc(T(area.title)) + '</h2>' +
'<p class="svc-feat__text">' + esc(typo(T(area.text))) + '</p>' +
(area.showMapLink && mapLinks ? '<div class="contact-map-links">' + mapLinks + '</div>' : '') + '</section>';
}).join('') + '</div>' +
'<div class="svc-head fade"><h2 class="links__group">' +
esc(LANG === 'en' ? 'What to include in your first message' : 'Что написать в первом сообщении') + '</h2>' +
(Object.keys(SVC_IDS).length ? '<a class="shelf__all" href="' + PRE + '/services/">' +
esc(LANG === 'en' ? 'All services' : 'Все услуги') + U.icon('arrow', 15) + '</a>' : '') + '</div>' +
'<div class="svc-feats contact-topics">' + contact.topics.map(function (topic) {
var links = topic.services.filter(function (item) { return SVC_IDS[item.id]; }).map(function (item) {
return '<a href="' + U.svc.path(item.id) + '">' + esc(T(item.label)) + U.icon('arrow', 14) + '</a>';
}).join('');
return '<section class="svc-feat fade"><span class="svc-feat__ic">' + U.icon(topic.icon, 22) + '</span>' +
'<h3 class="svc-feat__title">' + esc(T(topic.title)) + '</h3>' +
'<p class="svc-feat__text">' + esc(typo(T(topic.text))) + '</p>' +
(links ? '<div class="contact-topics__links">' + links + '</div>' : '') + '</section>';
}).join('') + '</div>' +
'<h2 class="links__group fade">' + esc(UI.faq) + '</h2>' + faqBlock(contact.faq);
}
if (U.page === 'site') {
var SI = C.siteInfo || {};
var siteTitle = T(SI.title) || UI.aboutSite;
var h2 = function (t, id) {
return '<h2 class="links__group fade"' + (id ? ' id="' + id + '"' : '') + '>' + esc(t) + '</h2>';
};
var jump = function (id, label) {
return '<a class="svc-hero__jump" href="#' + id + '">' + esc(label) + U.icon('arrow', 16) + '</a>';
};
var shortcuts = ((SI.controls || []).length ? jump('controls', UI.siteControls) : '') +
((SI.tech || []).length ? jump('technology', UI.siteTech) : '');
var tiles = function (list) {
return '<div class="svc-feats">' + list.map(function (f) {
var href = f.href ? f.href + (f.href === '/privacy/' && LANG === 'en' ? '?lang=en' : '') : '';
var inner = '<span class="svc-feat__ic">' + U.icon(f.icon || 'check', 22) + '</span>' +
'<span class="svc-feat__title">' + esc(typo(T(f.title))) + '</span>' +
'<span class="svc-feat__text">' + esc(typo(T(f.text))) + '</span>';
return href ? '<a class="svc-feat svc-feat--link fade" href="' + esc(href) + '">' + inner + '</a>'
: '<div class="svc-feat fade">' + inner + '</div>';
}).join('') + '</div>';
};
var sh = crumbs([], siteTitle) +
'<header class="svc-hero svc-hero--compact fade">' +
'<span class="svc-hero__ic">' + U.icon('code', 28) + '</span>' +
'<h1 class="svc-hero__title">' + esc(typo(siteTitle)) + '</h1>' +
(T(SI.lead) ? '<div class="svc-hero__lead"><p>' + esc(typo(T(SI.lead))) + '</p></div>' : '') +
(shortcuts ? '<nav class="site-shortcuts" aria-label="' +
(LANG === 'en' ? 'On this page' : 'На этой странице') + '">' + shortcuts + '</nav>' : '') +
'</header>';
if ((SI.features || []).length) sh += h2(UI.siteFeatures) + tiles(SI.features);
if ((SI.controls || []).length) {
sh += h2(UI.siteControls, 'controls') + '<ul class="site-keys fade">' + SI.controls.map(function (c) {
return '<li><span class="site-keys__k">' + esc(T(c.keys)) + '</span>' +
'<span class="site-keys__t">' + esc(typo(T(c.text))) + '</span></li>';
}).join('') + '</ul>';
}
if ((SI.eggs || []).length) {
sh += '<div class="faq site-egg-progress" data-site-egg-progress hidden>' +
'<details class="faq__item"><summary class="faq__q">' +
'<span data-egg-count></span>' + U.icon('arrow', 16, 'faq__mark') + '</summary>' +
'<div class="faq__a" data-egg-list></div></details></div>';
}
if ((SI.tech || []).length) sh += h2(UI.siteTech, 'technology') + tiles(SI.tech);
box.innerHTML = sh;
}
if (U.page === 'articles') {
var AR = C.articles || {};
var articlesTitle = T(AR.title) || ART_UI.title;
box.innerHTML = crumbs([], articlesTitle) +
'<header class="svc-hero svc-hero--compact fade">' +
'<span class="svc-hero__ic">' + U.icon('article', 28) + '</span>' +
'<h1 class="svc-hero__title">' + esc(typo(articlesTitle)) + '</h1>' +
(T(AR.lead) ? '<div class="svc-hero__lead"><p>' + esc(typo(T(AR.lead))) + '</p></div>' : '') +
'</header>' +
(articles().length ? '<div class="art-grid art-grid--list">' + articles().map(artCard).join('') + '</div>'
: '<p class="works__empty fade">' + esc(UI.empty) + '</p>');
}
if (U.page === 'article') {
var A = articles().filter(function (a) { return a.id === U.art; })[0];
if (!A) box.innerHTML = '<p class="works__empty fade">' + esc(UI.empty) + '</p>';
else {
var aph = photosOf(A), cov = aph[0];
var BODY = [].concat(T(A.body) || []);
var words = BODY.map(function (b) {
return typeof b === 'string' ? b : [T(b.h), T(b.note), (b.list || []).map(T).join(' '), T(b.caption)].join(' ');
}).join(' ').split(/\s+/).filter(Boolean).length;
var mins = Math.max(1, Math.round(words / 170));
var meta = [when(A.date, true), mins + ' ' + ART_UI.min].filter(Boolean).join(' · ');
var figure = function (p, cap, eager) {
return '<figure class="art__fig">' +
'<img src="' + esc(p.src) + '"' + candidates(p) +
' sizes="(max-width: 820px) 100vw, 780px" alt="' + esc(cap || T(A.title)) + '" width="' + p.w + '" height="' + p.h + '"' +
(eager ? '' : ' loading="lazy"') + ' decoding="async">' +
(cap ? '<figcaption>' + U.svc.priceText(typo(cap)) + '</figcaption>' : '') + '</figure>';
};
var body = BODY.map(function (b) {
if (typeof b === 'string' || (b && (b.ru || b.en))) return '<p>' + U.svc.priceText(typo(T(b))) + '</p>';
if (!b) return '';
if (b.h) return '<h2>' + U.svc.priceText(typo(T(b.h))) + '</h2>';
if (b.list) return '<ul>' + b.list.map(function (li) { return '<li>' + U.svc.priceText(typo(T(li))) + '</li>'; }).join('') + '</ul>';
if (b.photo) { var p = aph[b.photo - 1]; return p ? figure(p, T(b.caption), false) : ''; }
if (b.note) return '<aside class="art__note">' + U.icon('sparkle', 20) + '<p>' + U.svc.priceText(typo(T(b.note))) + '</p></aside>';
return '';
}).join('');
var src = [].concat(A.source || []).filter(Boolean);
var svcs = ((C.services || {}).pages || []).filter(function (x) { return x && (A.services || []).indexOf(x.id) >= 0; });
var calcService = U.svc && svcs.find(function (x) {
return x.id === A.calculator && x.calc && x.calc.fixed && x.calc.threshold;
});
var others = articles().filter(function (a) { return a.id !== A.id; }).slice(0, 2);
box.innerHTML = '<div class="art-wrap">' +
crumbs([{ href: PRE + '/articles/', label: T((C.articles || {}).title) || ART_UI.title }]) +
'<article class="art fade">' +
'<header class="art__head">' +
(meta ? '<p class="art__meta">' + esc(meta) + '</p>' : '') +
'<h1 class="art__title">' + esc(typo(T(A.title))) + '</h1>' +
(T(A.description) ? '<p class="art__lead">' + U.svc.priceText(typo(T(A.description))) + '</p>' : '') +
(calcService ? '<a class="cta-btn art__calculator" href="' + U.svc.path(calcService.id) + '#calculator">' +
esc(ART_UI.calculate) + U.icon('arrow', 16) + '</a>' : '') +
'</header>' +
(cov ? figure(cov, T(A.coverCaption) || '', true) : '') +
'<div class="art__body">' + body + '</div>' + pageModules(A) +
(src.length ? '<p class="art__source">' + U.icon('telegram', 16) + '<span>' +
esc(src.length > 1 ? ART_UI.sources : ART_UI.source) + ' ' + src.map(function (u, i) {
return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' +
esc(src.length > 1 ? ART_UI.post + ' ' + (i + 1) : ART_UI.post) + '</a>';
}).join(', ') + '</span></p>' : '') +
'</article>' +
(svcs.length ? '<h2 class="links__group fade">' + esc(ART_UI.services) + '</h2>' +
'<div class="svc-grid">' + svcs.map(U.svc.card).join('') + '</div>' : '') +
(others.length ? '<div class="shelf__head fade"><h2 class="links__group">' + esc(ART_UI.more) + '</h2>' +
'<a class="shelf__all" href="' + PRE + '/articles/">' + esc(ART_UI.all) + U.icon('arrow', 15) + '</a></div>' +
'<div class="art-grid art-grid--two">' + others.map(artCard).join('') + '</div>' : '') +
'</div>';
}
}
function initFavorites() {
if (new URLSearchParams(location.search).has('prerender')) return;
var preview = self !== top;
var en = LANG === 'en', name = en ? 'Favorites' : 'Избранное';
var icon = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 21 3.8 13C-2 7.1 5.5-.8 12 5.8 18.5-.8 26 7.1 20.2 13Z"/></svg>';
var prefix = 'kb-favorite:', saved = new Map();
var panel = document.createElement('dialog');
panel.className = 'fav-panel';
panel.setAttribute('aria-labelledby','fav-title');
panel.innerHTML = '<header><h2 id="fav-title">' + name + '</h2><button type="button" aria-label="' +
(en ? 'Close' : 'Закрыть') + '">×</button></header><p></p><div class="works__grid"></div>';
var grid = panel.querySelector('.works__grid');
var copy = document.createElement('button');
copy.type = 'button';
copy.className = 'cta-btn';
copy.innerHTML = U.icon('copy', 18) + '<span>' +
(en ? 'Copy collection link' : 'Скопировать ссылку на подборку') + '</span>';
grid.before(copy);
function sortedIds() {
return Array.from(saved.keys()).sort(function (a,b) { return saved.get(b)-saved.get(a); });
}
copy.onclick = async function () {
if (!saved.size) return;
var url = location.origin + urlPortfolio() + '?selection=' + sortedIds().map(encodeURIComponent).join(',');
try {
await U.copyText(url, panel);
announce(en ? 'Collection link copied' : 'Ссылка на подборку скопирована');
} catch (e) {
window.prompt(en ? 'Copy the collection link' : 'Скопируйте ссылку на подборку', url);
}
};
var launcher = document.createElement('button');
launcher.className = 'fav-open';
launcher.type = 'button';
launcher.innerHTML = icon + '<span>' + name + '</span><b></b>';
var intro = U.page === 'portfolio' && document.querySelector('.intro--compact');
var host = intro || (U.page === 'category' || U.page === 'work') && box.querySelector('.pagehead, .work-page');
var note = document.createElement('div');
note.className = 'fav-note';
note.setAttribute('role','status');
var timer;
function announce(message) {
clearTimeout(timer);
(panel.open ? panel : box).append(note);
note.textContent = message;
timer = setTimeout(function () { note.textContent = ''; }, 2500);
}
function updateButton(btn) {
var id = btn.dataset.favorite, on = saved.has(id);
var label = on ? (en ? 'Remove from favorites' : 'Убрать из избранного') :
(en ? 'Add to favorites' : 'Добавить в избранное');
btn.title = label;
btn.setAttribute('aria-label', label + ' · ' + T(index.get(id).title));
btn.setAttribute('aria-pressed', String(on));
}
function toggle(btn) {
var id = btn.dataset.favorite, k = prefix + id;
var on = btn.getAttribute('aria-pressed') !== 'true';
if (preview) {
if (on) saved.set(id,Date.now()); else saved.delete(id);
sync(); return;
}
try {
if (on) localStorage.setItem(k, String(Date.now()));
else localStorage.removeItem(k);
} catch (e) {
announce(en ? 'Browser storage unavailable. Favorites unchanged.' : 'Браузер запретил сохранение. Избранное не изменилось.');
return;
}
sync();
announce(on ? (en ? 'Saved to favorites' : 'Добавлено в избранное') :
(en ? 'Removed from favorites' : 'Убрано из избранного'));
}
function addButton(parent, id) {
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'fav-toggle';
btn.dataset.favorite = id;
btn.innerHTML = icon;
updateButton(btn);
btn.onclick = function () { toggle(btn); };
parent.append(btn);
}
function decorate(root) {
root.querySelectorAll('a.work[data-work-id]').forEach(function (link) {
var wrap = document.createElement('div');
wrap.className = 'fav-tile';
link.replaceWith(wrap);
wrap.append(link);
addButton(wrap, link.dataset.workId);
});
}
function showList() {
var focus = Array.from(grid.querySelectorAll('button')).indexOf(document.activeElement);
panel.querySelector('p').textContent = saved.size ?
(en ? 'Saved in this browser only.' : 'Список хранится только в этом браузере.') :
(en ? 'Tap the heart on a project to save it here.' : 'Нажмите на сердечко на карточке работы, чтобы сохранить её здесь.');
copy.hidden = !saved.size;
grid.innerHTML = sortedIds()
.map(function (id) { return card(index.get(id),false); }).join('');
grid.querySelectorAll('.fade').forEach(function (a) { a.classList.remove('fade'); });
decorate(grid);
var buttons = grid.querySelectorAll('button');
if (focus >= 0) (buttons[Math.min(focus,buttons.length-1)] || panel.querySelector('button')).focus();
}
function sync() {
var fresh = new Map();
try {
if (!preview) items.forEach(function (w) {
var stamp = Number(localStorage.getItem(prefix + w.id));
if (stamp > 0) fresh.set(w.id,stamp);
});
if (!preview) saved = fresh;
} catch (e) {   }
launcher.querySelector('b').textContent = saved.size;
launcher.title = name;
launcher.setAttribute('aria-label',name + ' · ' + saved.size);
launcher.classList.toggle('has-saved',saved.size > 0);
box.querySelectorAll('[data-favorite]').forEach(updateButton);
if (panel.open) showList();
}
decorate(box);
if (U.page === 'work' && index.has(U.work)) {
addButton(box.querySelector('.gallery') || box.querySelector('.work-page'), U.work);
}
if (!host && !box.querySelector('[data-favorite]')) return;
if (intro) intro.append(launcher);
else if (host) host.prepend(launcher);
else box.querySelector('.fav-tile')?.closest('.shelf')?.querySelector('.shelf__head')?.append(launcher);
box.append(panel);
launcher.onclick = function () { panel.showModal(); sync(); };
panel.querySelector('button').onclick = function () { panel.close(); };
panel.onclick = function (e) {
var r = panel.getBoundingClientRect();
if (e.target === panel && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) panel.close();
};
var events = new AbortController();
box._favorites = function () { events.abort(); launcher.remove(); clearTimeout(timer); };
window.addEventListener('storage',function (e) { if (!e.key || e.key.startsWith(prefix)) sync(); },{signal:events.signal});
window.addEventListener('pageshow',sync,{signal:events.signal});
sync();
}
box.hidden = false;
initFavorites();
initShelves(box);
initGallery();
initCalc();
function initCalc() {
var el = box.querySelector('[data-calc]');
if (!el) return;
var sp = ((C.services || {}).pages || []).filter(function (x) { return x && x.id === el.getAttribute('data-calc'); })[0];
var K = sp && sp.calc;
if (!K) return;
var sum = el.querySelector('.svc-calc__sum'), range = el.querySelector('.svc-calc__range');
var currency = el.querySelector('.svc-calc__cur');
var out = el.querySelector('.svc-calc__price'), note = el.querySelector('.svc-calc__note');
var links = box.querySelectorAll('.svc-estimate__go, .svc-calc__go, .svc--order .cta-btn--tg');
var originalLinks = Array.from(links, function (link) { return link.href; });
function updateLinks(text) {
links.forEach(function (link, i) {
link.href = text ? U.askUrl(C.services.orderUrl, { ru: text, en: text }) : originalLinks[i];
});
}
var EN = document.documentElement.lang === 'en';
var fmt = function (n) { return EN ? n.toLocaleString('en-US') + '\u00a0₽' : n.toLocaleString('ru-RU').replace(/\s/g, '\u00a0') + '\u00a0₽'; };
var digits = function (n) { return EN ? n.toLocaleString('en-US') : n.toLocaleString('ru-RU').replace(/\s/g, '\u00a0'); };
function show(n, changed) {
sum.removeAttribute('aria-invalid');
if (EN) currency.innerHTML = '₽' + U.svc.usdBadge(n);
var low = K.min && n < K.min;
if (low) n = K.min;
range.setAttribute('aria-valuetext', fmt(Math.min(hi, n)));
var price = n <= K.threshold ? K.fixed : Math.round(n * K.percent / 100);
out.innerHTML = U.svc.priceText(fmt(price));
U.svc.updateUsdPrices();
note.textContent = T(low && K.minNote ? K.minNote : n <= K.threshold ? K.fixedNote : K.percentNote);
if (changed) updateLinks(String(T(K.ask) || '').replace('{budget}', fmt(n)).replace('{price}', fmt(price)));
}
var lo = K.min || 10000, hi = K.max || 2000000, span = Math.log(hi / lo);
function toSum(pos) {
var v = lo * Math.exp(span * pos / 1000), st = v < 100000 ? 1000 : v < 500000 ? 5000 : 10000;
return Math.round(v / st) * st;
}
function toPos(n) { return n <= lo ? 0 : n >= hi ? 1000 : Math.round(1000 * Math.log(n / lo) / span); }
function parseBudget(value) {
var text = value.trim().replace(/\s*(?:₽|руб\.?|RUB)$/i, '').replace(/[\u00a0\u202f]/g, ' ');
var parts = /^(\d{1,15}|\d{1,3}([ ,.])\d{3}(?:\2\d{3}){0,3})(?:([.,])(\d{1,2}))?$/.exec(text);
if (!parts || (parts[2] && parts[2] === parts[3])) return null;
var rubles = Number(parts[1].replace(/[ ,.]/g, ''));
if (parts[4] && Number(parts[4][0]) >= 5) rubles++;
return rubles < 1e15 ? rubles : null;
}
var formatted = true;
function writeSum(n, left) {
formatted = true;
sum.value = digits(n);
if (left == null) return;
var pos = 0;
while (pos < sum.value.length && left > 0) {
if (/\d/.test(sum.value[pos])) left--;
pos++;
}
sum.setSelectionRange(pos, pos);
}
function fromSum(event) {
var raw = sum.value;
var editing = event && event.type === 'input';
var integerEdit = editing && formatted && (/^delete/.test(event.inputType) ||
(event.inputType === 'insertText' && /^\d$/.test(event.data)));
var text = integerEdit ? raw.replace(EN ? /,/g : /\u00a0/g, '') : raw;
var n = parseBudget(text);
if (n === null) {
formatted = false;
var empty = !text.trim();
if (!empty) sum.setAttribute('aria-invalid', 'true');
else sum.removeAttribute('aria-invalid');
currency.textContent = '₽';
out.textContent = '';
note.textContent = EN ? 'Enter a budget in rubles, e.g. 150,000.' : 'Укажите бюджет в рублях, например 150 000.';
range.value = 0;
range.setAttribute('aria-valuetext', fmt(lo));
updateLinks('');
return;
}
if (!editing && K.min && n < K.min) n = K.min;
if (!editing || integerEdit || /^\d+$/.test(raw)) {
var left = editing ? raw.slice(0, sum.selectionStart).replace(/\D/g, '').length : null;
writeSum(n, left);
} else formatted = false;
range.value = toPos(n);
show(n, !!event);
}
sum.addEventListener('input', fromSum);
sum.addEventListener('change', fromSum);
range.addEventListener('input', function () {
var n = toSum(+range.value);
writeSum(n);
show(n, true);
});
fromSum();
if (!new URLSearchParams(location.search).has('prerender')) {
sum.disabled = false;
range.disabled = false;
}
}
function lightSlide(img) {
var GW = 24, GH = 18;
var slide = img.closest('.gallery__slide');
if (!slide || !img.naturalWidth) return;
try {
var c = lightSlide.canvas || (lightSlide.canvas = document.createElement('canvas'));
c.width = GW; c.height = GH;
var ctx = c.getContext('2d', { willReadFrequently: true });
ctx.imageSmoothingQuality = 'high';
ctx.drawImage(img, 0, 0, GW, GH);
var d = ctx.getImageData(0, 0, GW, GH).data;
var tint = [0, 0, 0];
for (var i = 0; i < d.length; i += 4) {
var hi = Math.max(d[i], d[i + 1], d[i + 2]);
var weight = hi - Math.min(d[i], d[i + 1], d[i + 2]) + 3;
for (var j = 0; j < 3; j++) tint[j] += d[i + j] * weight;
}
var peak = Math.max.apply(null, tint) || 1;
tint = tint.map(function (v) { return 16 + 62 * v / peak; });
var avg = function (x0, x1, y0, y1) {
var r = 0, g = 0, b = 0, n = 0;
for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
var k = (y * GW + x) * 4; r += d[k]; g += d[k + 1]; b += d[k + 2]; n++;
}
r /= n; g /= n; b /= n;
var mix = Math.max(0, 1 - Math.max(r, g, b) / 55);
r += (tint[0] - r) * mix; g += (tint[1] - g) * mix; b += (tint[2] - b) * mix;
var top = Math.max(r, g, b, 1), m = top < 90 ? Math.min(1.6, 90 / top) : .95;
var grey = (r + g + b) / 3, sat = function (v) { return Math.max(0, Math.min(255, Math.round((grey + (v - grey) * 1.12) * m))); };
return 'rgb(' + sat(r) + ',' + sat(g) + ',' + sat(b) + ')';
};
var s = slide.style;
s.setProperty('--g-center', avg(7, 16, 5, 12));
s.setProperty('--g-lt', avg(0, 3, 0, 5));
s.setProperty('--g-lm', avg(0, 3, 6, 11));
s.setProperty('--g-lb', avg(0, 3, 12, 17));
s.setProperty('--g-rt', avg(20, 23, 0, 5));
s.setProperty('--g-rm', avg(20, 23, 6, 11));
s.setProperty('--g-rb', avg(20, 23, 12, 17));
s.setProperty('--g-tm', avg(8, 15, 0, 2));
s.setProperty('--g-bm', avg(8, 15, 15, 17));
slide.classList.add('is-lit');
} catch (e) {}
}
function initGallery() {
var g = box.querySelector('.gallery');
if (!g) return;
var track = g.querySelector('.gallery__track');
var counter = g.querySelector('.gallery__count');
var total = track.children.length;
var cur = 0, pos = 0, off = 0, busyUntil = 0, looped = false;
var videos = track.querySelectorAll('video');
var slides = track.children, shown = null;
function W() { return Math.max(1, track.clientWidth); }
function real(p) { return ((p - off) % total + total) % total; }
function lightAll() {
Array.prototype.forEach.call(track.querySelectorAll('.gallery__slide img'), function (img) {
var sl = img.closest('.gallery__slide');
if (sl.style.getPropertyValue('--g-center')) return;
if (img.complete && img.naturalWidth) lightSlide(img);
else img.addEventListener('load', function () { lightSlide(img); }, { once: true });
});
}
lightAll();
function ensureLoop() {
if (looped || total < 2) return;
looped = true;
var first = slides[0], last = slides[slides.length - 1];
var head = last.cloneNode(true), tail = first.cloneNode(true);
[head, tail].forEach(function (c) {
c.setAttribute('aria-hidden', 'true');
c.classList.remove('is-cur');
var im = c.querySelector('img');
if (im) { im.alt = ''; im.fetchPriority = 'auto'; im.loading = 'eager'; }
});
var x = track.scrollLeft;
track.insertBefore(head, first);
track.appendChild(tail);
off = 1; pos += 1;
track.scrollLeft = x + W();
shown = null;
lightAll();
show();
}
function warm(i) {
var img = slides[off + (i + total) % total].querySelector('img');
if (img && img.loading === 'lazy') img.loading = 'eager';
}
var net = navigator.connection;
var canReadAhead = total > 3 && !(net && (net.saveData || /2g|3g/.test(net.effectiveType)));
function ahead() { warm(cur + 2); warm(cur - 2); }
if (canReadAhead) g.addEventListener('pointerenter', ahead, { once: true });
function breath(sl) {
if (!sl || !sl.getAnimations) return null;
var list = sl.getAnimations({ subtree: true });
for (var i = 0; i < list.length; i++) if (list[i].animationName === 'gallery-breathe') return list[i];
return null;
}
var order = window.SITE_PHOTO_ORDER(w, LANG, PHOTOS);
var share = document.createElement('button');
share.type = 'button';
share.className = 'gallery__share';
share.title = LANG === 'en' ? 'Share photo' : 'Поделиться фото';
share.setAttribute('aria-label', share.title);
share.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m-5 5 5-5 5 5M5 12H4v9h16v-9h-1"/></svg>';
var note = document.createElement('span'), noteTimer;
note.className = 'gallery__note';
note.setAttribute('role', 'status');
if (!new URLSearchParams(location.search).has('prerender')) g.append(share, note);
share.addEventListener('click', async function () {
var url = location.origin + location.pathname + '#photo=' + order[cur];
if (navigator.share) {
try { await navigator.share({ title: document.title, url: url }); return; }
catch (err) { if (err.name === 'AbortError') return; }
}
try {
await navigator.clipboard.writeText(url);
note.textContent = LANG === 'en' ? 'Link copied' : 'Ссылка скопирована';
clearTimeout(noteTimer);
noteTimer = setTimeout(function () { note.textContent = ''; }, 2000);
} catch (err) {
window.prompt(LANG === 'en' ? 'Copy photo link' : 'Скопируйте ссылку на фото', url);
}
});
function openPhoto() {
var match = /^#photo=([1-9]\d*)$/.exec(location.hash);
if (!match) return;
var index = order.indexOf(Number(match[1]));
if (index < 0 || !ph[index] || isVideo(ph[index])) return;
busyUntil = 0;
cur = index;
pos = index + off;
track.scrollTo({ left: pos * W(), behavior: 'instant' });
show();
if (g.getBoundingClientRect().top > innerHeight / 3) g.scrollIntoView({ block: 'center', behavior: 'instant' });
}
window.addEventListener('hashchange', openPhoto);
function show() {
share.hidden = isVideo(ph[cur]);
if (counter) counter.textContent = (cur + 1) + ' / ' + total;
var now = slides[pos];
if (now && now !== shown) {
var a = breath(shown), b = breath(now);
if (a && b) { try { b.currentTime = a.currentTime; } catch (e) {} }
if (shown) {
shown.classList.remove('is-cur');
var prev = shown.querySelector('img');
if (prev) prev.fetchPriority = 'auto';
}
var active = now.querySelector('img');
if (active && !prerender) {
active.fetchPriority = 'high';
if (active.loading === 'lazy') active.loading = 'eager';
}
now.classList.add('is-cur');
shown = now;
warm(cur - 1); warm(cur + 1);
if (looped && canReadAhead) ahead();
}
Array.prototype.forEach.call(videos, function (v) {
if (!v.paused && v.closest('.gallery__slide') !== now) v.pause();
});
}
openPhoto();
show();
if (prerender) track.querySelectorAll('img[loading="lazy"]').forEach(function (img) {
function restore() { img.loading = 'lazy'; }
img.addEventListener('load', restore, { once: true });
img.addEventListener('error', restore, { once: true });
img.loading = 'eager';
if (img.complete) restore();
});
var steering = false;
function home() {
if (!looped || drag || steering) return;
var p = Math.round(track.scrollLeft / W());
if (Math.abs(track.scrollLeft - p * W()) > 2) return;
if (p === 0 || p === total + 1) {
pos = p === 0 ? total : 1;
track.scrollLeft = pos * W();
show();
}
}
function unwrap() {
if (!looped) return false;
var shift = pos >= total + 1 ? -total : pos <= 0 ? total : 0;
if (!shift) return false;
pos += shift;
track.scrollTo({ left: track.scrollLeft + shift * W(), behavior: 'instant' });
return true;
}
function go(dir) {
ensureLoop();
var jumped = unwrap();
pos = Math.max(0, Math.min(slides.length - 1, pos + dir));
cur = real(pos);
busyUntil = Date.now() + 700;
var run = function () { steering = false; track.scrollTo({ left: pos * W(), behavior: 'smooth' }); };
if (jumped) { steering = true; requestAnimationFrame(run); } else run();
show();
}
var settle = 0;
track.addEventListener('scroll', function () {
if (Date.now() >= busyUntil) {
pos = Math.round(track.scrollLeft / W());
cur = real(pos);
show();
}
clearTimeout(settle);
settle = setTimeout(home, 120);
}, { passive: true });
track.addEventListener('scrollend', function () { clearTimeout(settle); home(); });
window.addEventListener('resize', function () { track.scrollLeft = pos * W(); });
['pointerdown', 'wheel', 'touchstart', 'focusin'].forEach(function (t) {
g.addEventListener(t, ensureLoop, { passive: true });
});
var prev = g.querySelector('.gallery__nav--prev'), next = g.querySelector('.gallery__nav--next');
if (prev) prev.addEventListener('click', function () { go(-1); });
if (next) next.addEventListener('click', function () { go(1); });
track.addEventListener('keydown', function (e) {
if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
});
var drag = null;
track.addEventListener('pointerdown', function (e) {
if (e.pointerType !== 'mouse' || e.button !== 0 || total < 2) return;
if (e.target.closest && e.target.closest('video')) return;
ensureLoop();
unwrap();
drag = { id: e.pointerId, x: e.clientX, left: track.scrollLeft, lx: e.clientX, t: e.timeStamp, v: 0,
moved: false, start: pos, k: track.clientWidth / Math.max(1, track.getBoundingClientRect().width) };
});
track.addEventListener('pointermove', function (e) {
if (!drag || e.pointerId !== drag.id) return;
var dx = e.clientX - drag.x;
if (!drag.moved) {
if (Math.abs(dx) < 6) return;
drag.moved = true;
try { track.setPointerCapture(e.pointerId); } catch (err) {}
g.classList.add('is-dragging');
}
track.scrollLeft = drag.left - dx * drag.k;
var dt = e.timeStamp - drag.t;
if (dt > 0) { drag.v = .7 * ((e.clientX - drag.lx) / dt) + .3 * drag.v; drag.t = e.timeStamp; drag.lx = e.clientX; }
});
function drop(e) {
if (!drag || e.pointerId !== drag.id) return;
var d = drag; drag = null;
if (!d.moved) return;
var dx = e.clientX - d.x, fast = e.timeStamp - d.t < 90 && Math.abs(d.v) > .4;
var to = d.start;
if (dx < -track.clientWidth / 5 / d.k || (fast && d.v < 0)) to = d.start + 1;
else if (dx > track.clientWidth / 5 / d.k || (fast && d.v > 0)) to = d.start - 1;
pos = Math.max(0, Math.min(slides.length - 1, to));
cur = real(pos);
busyUntil = Date.now() + 700;
track.scrollTo({ left: pos * W(), behavior: 'smooth' });
show();
setTimeout(function () { if (!drag) g.classList.remove('is-dragging'); }, 650);
}
track.addEventListener('pointerup', drop);
track.addEventListener('pointercancel', drop);
}
};
})();
