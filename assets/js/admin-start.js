(function () {
'use strict';
if (self !== top) {
document.body.replaceChildren();
return;
}
try { localStorage.setItem('kb-editor-browser', '1'); } catch (_) {}
const modules = document.getElementById('editor-modules');
for (const source of modules.content.querySelectorAll('script[src]')) {
const script = document.createElement('script');
script.async = false;
script.src = source.src;
script.onerror = function () {
document.body.textContent = 'Не удалось загрузить редактор. Обновите страницу.';
document.body.hidden = false;
};
document.head.appendChild(script);
}
modules.remove();
})();
