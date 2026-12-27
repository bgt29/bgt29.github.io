(function () {
'use strict';
var A = (window.SITE_CONFIG || {}).analytics || {};
var ID = String(A.metrika || '').replace(/\D/g, '');
var KEY = 'cookie-consent';
var EN = window.SITE_LANG === 'en';
var tr = window.SITE_T || function (v) { return v && typeof v === 'object' ? (v.ru || '') : (v || ''); };
var POLICY = EN ? '/privacy/?lang=en' : '/privacy/';
var UI = EN ? {
text: 'With your consent, I use cookies and Yandex Metrica to measure site activity.',
more: 'Details', yes: 'Accept', no: 'Decline', region: 'Cookie notice',
stateYes: 'counter allowed', stateNo: 'counter denied',
stateNone: 'you haven’t decided yet — the counter is off'
} : {
text: 'С вашего согласия куки и Яндекс.Метрика помогают измерять посещения и действия на сайте.',
more: 'Подробнее', yes: 'Принять', no: 'Отказаться', region: 'Уведомление о куки',
stateYes: 'счётчик разрешён', stateNo: 'счётчик запрещён',
stateNone: 'вы ещё не решили — счётчик выключен'
};
var TEXT = tr(A.text) || UI.text;
var onPolicy = !!document.querySelector('[data-consent-page]');
window.SITE_CONSENT = { enabled: !!ID, get: get };
document.documentElement.setAttribute('data-metrika', ID ? 'on' : 'off');
if (!ID) return;
var temporaryChoice = null;
function get() {
if (temporaryChoice !== null) return temporaryChoice;
try { return localStorage.getItem(KEY); } catch (e) { return null; }
}
function save(v) {
try { localStorage.setItem(KEY, v); temporaryChoice = null; } catch (e) { temporaryChoice = v; }
}
var loaded = false;
function editorBrowser() {
try {
return Object.keys(localStorage).some(function (key) { return key.indexOf('kb-editor-') === 0; });
} catch (_) { return true; }
}
function cleanAddress(value) {
if (!value) return '';
try {
var url = new URL(value, location.href);
if (!/^https?:$/.test(url.protocol)) return '';
return url.origin + (url.origin === location.origin ? url.pathname : '/');
} catch (_) { return ''; }
}
function sendView(from) {
if (!loaded || get() !== 'yes' || !window.ym || editorBrowser()) return;
window.ym(+ID, 'hit', cleanAddress(location.href), {
title: document.title, referer: cleanAddress(from)
});
}
document.addEventListener('site-pageview', function (e) {
sendView(e.detail && e.detail.from);
});
document.addEventListener('click', function (e) {
if (!loaded || get() !== 'yes' || !window.ym || editorBrowser() ||
!/^(www\.)?kirillbuldakov\.ru$/i.test(location.hostname)) return;
var link = e.target.closest && e.target.closest('a[data-contact-channel]');
if (!link) return;
var channel = link.getAttribute('data-contact-channel');
if (['telegram', 'vk', 'max', 'email'].indexOf(channel) < 0) return;
window.ym(+ID, 'reachGoal', 'contact_' + channel, { page: location.pathname });
});
function loadMetrika() {
if (loaded || get() !== 'yes' || editorBrowser()) return;
if (document.prerendering) {
document.addEventListener('prerenderingchange', loadMetrika, { once: true });
return;
}
loaded = true;
window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
window.ym.l = +new Date();
var s = document.createElement('script');
s.async = true;
s.src = 'https://mc.yandex.ru/metrika/tag.js';
document.head.appendChild(s);
window.ym(+ID, 'init', {
defer: true,
clickmap: false,
trackLinks: false,
accurateTrackBounce: true,
webvisor: false
});
sendView(document.referrer);
}
function clearMetrika() {
var parts = location.hostname.split('.');
var domains = [''];
for (var i = 0; i < parts.length - 1; i++) domains.push('; domain=.' + parts.slice(i).join('.'));
document.cookie.split(';').forEach(function (c) {
var name = c.split('=')[0].trim();
if (name.indexOf('_ym') !== 0) return;
domains.forEach(function (d) {
document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
});
});
try {
Object.keys(localStorage).forEach(function (k) {
if (k.indexOf('_ym') === 0) localStorage.removeItem(k);
});
} catch (e) {}
}
function decide(v) {
var was = get();
save(v);
if (v === 'yes') loadMetrika();
if (v === 'no' && was === 'yes') {
clearMetrika();
if (loaded) { location.reload(); return; }
}
showState();
}
function showState() {
var v = get();
Array.prototype.forEach.call(document.querySelectorAll('[data-bind="consent-state"]'), function (el) {
el.textContent = v === 'yes' ? UI.stateYes : v === 'no' ? UI.stateNo : UI.stateNone;
if (v === 'yes' && editorBrowser()) {
el.textContent = EN ? 'Metrica is off in this browser to protect local data' :
'Метрика отключена в этом браузере для защиты локальных данных';
}
el.setAttribute('data-state', v || 'none');
});
Array.prototype.forEach.call(document.querySelectorAll('.choice [data-consent]'), function (b) {
b.disabled = b.getAttribute('data-consent') === v;
});
}
function banner() {
var box = document.createElement('div');
box.className = 'cookie';
box.setAttribute('role', 'region');
box.setAttribute('aria-label', UI.region);
box.innerHTML =
'<p class="cookie__text">' + String(TEXT).replace(/</g, '&lt;') +
' <a href="' + POLICY + '">' + UI.more + '</a></p>' +
'<div class="cookie__actions">' +
'<button class="cookie__btn cookie__btn--main" type="button" data-consent="yes">' + UI.yes + '</button>' +
'<button class="cookie__btn" type="button" data-consent="no">' + UI.no + '</button>' +
'</div>';
document.body.appendChild(box);
return box;
}
function hide(box) {
box.classList.add('is-out');
setTimeout(function () { box.remove(); }, 320);
}
document.addEventListener('click', function (e) {
var btn = e.target.closest && e.target.closest('[data-consent]');
if (!btn) return;
decide(btn.getAttribute('data-consent'));
var box = btn.closest('.cookie');
if (box) hide(box);
});
function syncConsent() {
var value = get();
if (value === 'yes' && !editorBrowser()) loadMetrika();
else if (loaded) { clearMetrika(); location.reload(); return; }
showState();
var box = document.querySelector('.cookie:not([data-season-offer])');
if (value === 'yes' || value === 'no') {
if (box) hide(box);
} else if (!onPolicy && !box) banner();
}
window.addEventListener('storage', function (e) {
if (e.storageArea !== localStorage ||
(e.key !== KEY && e.key !== null && e.key.indexOf('kb-editor-') !== 0)) return;
temporaryChoice = null;
syncConsent();
});
window.addEventListener('pageshow', function (e) { if (e.persisted) syncConsent(); });
syncConsent();
})();
