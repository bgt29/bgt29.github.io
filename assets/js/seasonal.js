(function () {
'use strict';
var seasons = ['winter', 'spring', 'summer', 'autumn'];
var turn = Math.PI * 2;
function corner(season) {
var canvas = document.createElement('canvas');
canvas.className = 'season-corner';
var ratio = Math.min(window.devicePixelRatio || 1, 3);
canvas.width = Math.round(172 * ratio);
canvas.height = Math.round(132 * ratio);
var g = canvas.getContext('2d');
if (!g) return canvas;
g.scale(ratio, ratio);
g.lineCap = 'round';
function stroke(x, y, u, v, color, width) {
g.beginPath(); g.moveTo(x, y); g.lineTo(u, v);
g.strokeStyle = color; g.lineWidth = width; g.stroke();
}
function oval(x, y, rx, ry, angle, color) {
g.beginPath(); g.ellipse(x, y, rx, ry, angle, 0, turn);
g.fillStyle = color; g.fill();
}
function bauble(x, top, length, r, c1, c2) {
var y = top + length;
stroke(x, top, x, y - r, '#bb955b', 1);
var grad = g.createRadialGradient(x - r * .4, y - r * .5, 0, x, y, r);
grad.addColorStop(0, '#fff7df'); grad.addColorStop(.3, c1); grad.addColorStop(1, c2);
oval(x, y, r, r, 0, grad);
g.fillStyle = '#c1a16c'; g.fillRect(x - 2.5, y - r - 3, 5, 4);
oval(x - r * .3, y - r * .35, r * .12, r * .21, .5, '#fffbea');
}
function flower(x, y, size, color) {
for (var i = 0; i < 5; i++) {
var a = i * turn / 5;
oval(x + Math.cos(a) * size, y + Math.sin(a) * size, size, size * .64, a, color);
}
oval(x, y, size * .46, size * .46, 0, '#ebb75b');
}
var evergreen = season === 'winter';
for (var b = 0; b < 4; b++) {
var start = [[-10, 3], [15, 10], [38, 14], [63, 15]][b];
var end = [[25, 100], [82, 68], [117, 47], [159, 20]][b];
var dx = end[0] - start[0], dy = end[1] - start[1];
var angle = Math.atan2(dy, dx);
stroke(-3, -2, start[0], start[1], '#685b44', 3);
stroke(start[0], start[1], end[0], end[1], evergreen ? '#536552' : '#897154', 1.6);
var steps = evergreen ? 18 : 7;
for (var j = 0; j < steps; j++) {
var t = (j + .12) / steps, x = start[0] + t * dx, y = start[1] + t * dy;
for (var side = -1; side <= 1; side += 2) {
var a = angle + side * (.55 + .23 * Math.sin(j + b));
var length = (evergreen ? 19 : 11) * (1 - t * .63);
var u = x + Math.cos(a) * length, v = y + Math.sin(a) * length;
if (evergreen) {
stroke(x, y, u, v, ['#31716a', '#53938a', '#86afa1'][(j + b + side + 1) % 3], 1.35);
if ((j + side) % 5 === 0) stroke((x + u) / 2, (y + v) / 2, u, v, '#d4e8de', 1);
} else if (season === 'spring' && (j + side + b) % 3 === 0) {
flower(u, v, 3 + (j % 2), j % 2 ? '#e8a9b7' : '#f5d2cc');
} else {
var colors = season === 'autumn' ? ['#9f512f', '#d98741', '#d9ab50'] : ['#49806b', '#7fa574', '#a3b789'];
oval(u, v, length * .75, length * .28, a, colors[(j + b + 1 + side) % 3]);
if (season === 'summer' && j % 4 === 2 && side === 1) flower(u, v, 3, '#ffdfa1');
}
}
}
}
if (evergreen) {
bauble(48, 41, 48, 9, '#a9d3d4', '#38767d');
bauble(91, 32, 28, 6.5, '#f2cc83', '#a76c2d');
bauble(20, 55, 49, 11, '#dc7375', '#7a253a');
g.strokeStyle = '#ebc594'; g.lineWidth = 1.2;
[102, 106].forEach(function (y) {
g.beginPath(); g.moveTo(10, y); g.quadraticCurveTo(20, y + 5, 30, y); g.stroke();
});
g.save(); g.translate(42, 20); g.rotate(-.22);
g.fillStyle = '#a83b48';
g.fill(new Path2D('M0 0 Q-19 -16 -19 -5 Q-18 6 -2 2 Q-5 12 -14 17 L-8 16 -7 20 Q1 12 2 3 Q7 13 13 15 L12 10 17 11 Q9 4 3 1 Q18 5 20 -8 Q20 -15 0 0Z'));
g.strokeStyle = '#e49c91'; g.lineWidth = 1;
g.stroke(new Path2D('M-16 -7 Q-10 -6 -2 0 M3 0 Q12 -7 17 -8'));
oval(0, 1, 3.5, 3, -.2, '#ce6264'); g.restore();
}
return canvas;
}
function snowCrystal(shape) {
var canvas = document.createElement('canvas');
canvas.width = canvas.height = 96;
var g = canvas.getContext('2d');
if (!g) return canvas;
var arms = [
'M0 0V-19 M-6 -16L0 -10l6 -6 M-4 -19l4 5 4 -5 M-5 -9l5 4 5 -4',
'M0 0V-20 M0 -19l-3 4 3 5 3 -5Z M-7 -14l7 6 7 -6 M-5 -13v2l-3 -1 M5 -13v2l3 -1',
'M0 0V-20 M-7 -17l7 7 7 -7 M-7 -13v-4h4 M7 -13v-4H3 M-5 -10l5 4 5 -4'
];
var arm = new Path2D(arms[shape]);
var crystal = new Path2D();
var core = new Path2D();
for (var ray = 0; ray < 6; ray++) {
crystal.addPath(arm, new DOMMatrix().rotate(60 * ray));
var angle = ray * turn / 6;
var x = Math.sin(angle) * 5, y = -Math.cos(angle) * 5;
if (ray === 0) core.moveTo(x, y); else core.lineTo(x, y);
}
core.closePath(); crystal.addPath(core);
g.translate(48, 48); g.scale(2.2, 2.2);
g.lineJoin = g.lineCap = 'round';
g.strokeStyle = '#57849cab'; g.lineWidth = 2.7; g.stroke(crystal);
g.strokeStyle = '#edfaff'; g.lineWidth = 1.4; g.stroke(crystal);
return canvas;
}
function snowfall() {
var strong = Math.random() < .5;
function target() {
return (strong ? .68 : .04) + Math.random() * .27;
}
var from = target();
var to = from, start = 0, end = 0;
function strength() {
var now = performance.now();
if (now >= end) {
from = to;
strong = !strong;
to = target();
start = now;
end = now + 12000 + Math.random() * 14000;
}
var t = (now - start) / (end - start);
return from + (to - from) * t * t * (3 - 2 * t);
}
return function (flake, rank) {
function nextPass() {
var snow = strength();
flake.classList.toggle('snow-resting', rank > .24 + .76 * snow);
return .70 + .82 * snow + Math.random() * .18;
}
var initialRate = nextPass();
flake.addEventListener('animationiteration', function (event) {
if (event.animationName !== 'season-fall') return;
var rate = nextPass();
var fall = flake.getAnimations().find(function (a) { return a.animationName === 'season-fall'; });
if (fall) fall.updatePlaybackRate(rate / initialRate);
});
return initialRate;
};
}
function particles(season) {
var field = document.createElement('div');
field.className = 'season-field';
var total = season === 'winter' ? 44 : (season === 'summer' ? 14 : 20);
var startSnow = season === 'winter' ? snowfall() : null;
for (var i = 0; i < total; i++) {
var isCrystal = season === 'winter' && i % 3 === 0;
var p = document.createElement('i');
var small = Math.random(), seconds = (season === 'summer' ? 14 : 9) + small * 10;
p.className = 'season-particle';
var left = (i + Math.random()) / total * 100;
var size = 6 + small * 6;
if (isCrystal) {
var shape = Math.floor(i / 3) % 3;
p.dataset.crystal = ['fern', 'spear', 'star'][shape];
p.appendChild(snowCrystal(shape));
p.classList.add('season-crystal');
size = left < 22 || left > 78 ? 19 + small * 7 : 12 + small * 5;
seconds = 14 + small * 11;
} else if (season === 'winter') {
size = 1.5 + small * 2;
}
p.style.left = left.toFixed(2) + '%';
p.style.top = season === 'summer' ? (10 + Math.random() * 87) + '%' : '';
p.style.setProperty('--size', size + 'px');
p.style.setProperty('--sway', ((Math.random() - .5) * 90) + 'px');
var alpha = isCrystal ? .61 + Math.random() * .28 : .32 + Math.random() * .43;
p.style.setProperty('--alpha', alpha.toFixed(2));
if (startSnow) seconds /= startSnow(p, ((i * 17) % total + .5) / total);
p.style.animationDuration = seconds + 's';
p.style.animationDelay = -(Math.random() * seconds) + 's';
field.appendChild(p);
}
return field;
}
window.SITE_SEASONS = function (mode, onSeason) {
var manual = seasons.indexOf(mode) !== -1;
var layer = document.createElement('div');
layer.className = 'season-decor';
layer.setAttribute('aria-hidden', 'true');
document.body.appendChild(layer);
var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
var timer;
function refresh() {
clearTimeout(timer);
layer.classList.toggle('season-paused', document.hidden);
if (document.hidden) return;
var now = new Date();
var season = manual ? mode : seasons[Math.floor(((now.getMonth() + 1) % 12) / 3)];
if (season !== layer.dataset.season) {
layer.dataset.season = season;
if (onSeason) onSeason(season);
layer.replaceChildren(corner(season));
}
var field = layer.querySelector('.season-field');
if (reduce.matches && field) field.remove();
if (!reduce.matches && !field) layer.appendChild(particles(season));
if (!manual) {
var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
timer = setTimeout(refresh, next - now + 100);
}
}
refresh();
reduce.addEventListener('change', refresh);
document.addEventListener('visibilitychange', refresh);
return function () {
clearTimeout(timer);
reduce.removeEventListener('change', refresh);
document.removeEventListener('visibilitychange', refresh);
layer.remove();
};
};
})();
