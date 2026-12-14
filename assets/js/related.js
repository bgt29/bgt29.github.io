(function () {
'use strict';
const limit = 3;
function tags(row) {
return (row.relatedTags || []).map(t => t.trim().toLowerCase()).filter(Boolean);
}
function select(work, catalog) {
const matches = [];
const result = { matches, link: null };
if (work.relatedHidden) return result;
const excluded = new Set([work.id, ...(work.relatedExclude || [])]);
const byId = new Map();
for (const item of catalog) {
if (item.id && item.category && !excluded.has(item.id) && !byId.has(item.id)) byId.set(item.id, item);
}
const link = work.relatedLink && byId.get(work.relatedLink.id);
if (link && link.category !== work.category) result.link = link;
const topics = tags(work);
const wanted = new Set(topics);
const pins = work.relatedPins || [];
const ranked = [];
for (const item of byId.values()) {
if (item.category !== work.category) continue;
const pin = pins.indexOf(item.id);
const other = tags(item);
const shared = new Set(other.filter(t => wanted.has(t))).size;
if (pin < 0 && !shared) continue;
ranked.push({ item, order: pin < 0 ? limit : pin, primary: other[0] === topics[0], shared });
}
ranked.sort((a, b) => a.order - b.order || b.primary - a.primary || b.shared - a.shared ||
String(b.item.date || '').localeCompare(String(a.item.date || '')));
matches.push(...ranked.slice(0, limit).map(r => r.item));
return result;
}
window.SiteRelated = { select, limit };
})();
