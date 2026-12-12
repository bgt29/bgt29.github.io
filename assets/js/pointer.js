(function () {
'use strict';
var root = document.documentElement;
document.addEventListener('pointerdown', function () {
root.classList.add('by-pointer');
}, true);
document.addEventListener('keydown', function (e) {
if (e.key === 'Tab' || /^(Arrow(Left|Right|Up|Down)|Home|End|PageUp|PageDown|F7)$/.test(e.key)) {
root.classList.remove('by-pointer');
}
}, true);
})();
