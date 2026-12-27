(function () {
'use strict';
var lang = String(document.documentElement.lang || 'ru').slice(0, 2).toLowerCase();
if (lang !== 'en') lang = 'ru';
function t(v) {
if (v && typeof v === 'object' && !Array.isArray(v)) {
var s = v[lang];
return s != null && s !== '' ? s : (v.ru != null ? v.ru : '');
}
return v == null ? '' : v;
}
var english = (window.SITE_CONFIG || {}).english;
window.SITE_PHOTO_ORDER = function (record, language, galleries) {
var separate = language === 'en' && galleries[record.id + '-en'];
var photos = separate || galleries[record.id] || [];
var order = separate ? record.galleryOrderEn : record.galleryOrder;
var numbers = photos.map(function (_, i) { return i + 1; });
if (Array.isArray(order)) {
var used = new Set(order.filter(function (n) { return Number.isInteger(n) && n > 0 && n <= photos.length; }));
return Array.from(used).concat(numbers.filter(function (n) { return !used.has(n); }));
}
var first = record.previewPhoto - 1;
if (first > 0 && photos[first]) {
numbers[0] = first + 1;
numbers[first] = 1;
}
return numbers;
};
window.SITE_GALLERY = function (record, language, galleries) {
var originals = (language === 'en' && galleries[record.id + '-en']) || galleries[record.id] || [];
return window.SITE_PHOTO_ORDER(record, language, galleries).map(function (n) {
var photo = originals[n - 1];
return (record.galleryEdits && record.galleryEdits[photo.jpg || photo.src]) || photo;
});
};
window.SITE_TILE_COVERS = function (categories, items, language, galleries) {
var covers = [];
categories.some(function (cat) {
items.some(function (work) {
if (work.category !== cat.id) return false;
var cover = window.SITE_GALLERY(work, language, galleries)[0];
if (!cover || !cover.thumb) return false;
covers.push(cover);
return true;
});
return covers.length === 3;
});
return covers;
};
window.SITE_LANG = lang;
window.SITE_T = t;
window.SITE_MAX_URL = function (links) {
var profile = (links || []).find(function (link) { return link.short === 'max' && link.icon === 'max'; });
return profile ? t(profile.url) : '';
};
window.SITE_HAS_EN = !!(english && english.enabled !== false);
})();
