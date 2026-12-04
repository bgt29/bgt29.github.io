window.AdminData = (function () {
'use strict';
function parse(source) {
var pos = 0, originals = new WeakMap();
var trivia = /(?:\s+|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/)*/y;
var token = /'(?:\\[\s\S]|[^'\\\r\n])*'|"(?:\\[\s\S]|[^"\\\r\n])*"|[A-Za-z_$][\w$]*|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}[\]:,;=.+]/y;
function fail() { throw new Error('Не удалось прочитать конфиг, строка ' + (source.slice(0,pos).split('\n').length) + '.'); }
function scan() {
trivia.lastIndex = pos; trivia.exec(source); pos = trivia.lastIndex;
var start = pos; token.lastIndex = pos;
var hit = token.exec(source);
if (!hit && pos !== source.length) fail();
if (hit) pos = token.lastIndex;
return {text:hit ? hit[0] : '', start:start, end:pos};
}
var next = scan();
function take(expected) {
if (expected !== undefined && next.text !== expected) fail();
var t = next; next = scan(); return t;
}
function quoted(t) { return /^[\x22\x27]/.test(t); }
function decode(s) {
return s.slice(1,-1).replace(/\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|\r?\n|[\s\S])/g,function (_,esc) {
if (/^[ux].+/.test(esc)) return String.fromCharCode(parseInt(esc.slice(1),16));
var codes = {n:'\n',r:'\r',t:'\t',b:'\b',f:'\f',v:'\v','0':'\0','\n':'','\r\n':''};
return Object.hasOwn(codes,esc) ? codes[esc] : esc;
});
}
function value() {
var t = take(), s = t.text, n = {start:t.start,end:t.end};
if (s === '{' || s === '[') {
var array = s === '[', close = array ? ']' : '}';
n.value = array ? [] : Object.create(null);
n.children = Object.create(null); originals.set(n.value,n);
while (next.text !== close) {
var k = array ? n.value.length : take().text;
if (!array) {
k = quoted(k) ? decode(k) : k;
if (Object.hasOwn(n.children,k) || ['__proto__','constructor','prototype'].includes(k)) fail();
take(':');
}
var child = value(); n.children[k] = child; n.value[k] = child.value;
if (next.text !== ',') break;
take(',');
}
n.end = take(close).end;
} else if (quoted(s)) {
n.value = decode(s);
while (next.text === '+') {
take('+'); var part = take(); if (!quoted(part.text)) fail();
n.value += decode(part.text); n.end = part.end;
}
} else if (/^(true|false|null|-?\d)/.test(s) && /^(?:true|false|null|-?\d.*)$/.test(s)) n.value = JSON.parse(s);
else fail();
return n;
}
['window','.','SITE_CONFIG','='].forEach(take);
var root = value(); if (next.text === ';') take(';'); if (next.text) fail();
if (!root.value || !root.value.services || !Array.isArray(root.value.links)) throw new Error('Файл не содержит данные сайта.');
function write(v, old) {
if (v === null || typeof v !== 'object') return old && v === old.value ? source.slice(old.start,old.end) : JSON.stringify(v);
var orig = originals.get(v);
if (!orig) return JSON.stringify(v,null,2);
var keys = Object.keys(v), prev = Object.keys(orig.children);
if (keys.length !== prev.length || keys.some(function(k,i){return k !== prev[i];})) {
var items = keys.map(function(k){return (Array.isArray(v)?'':JSON.stringify(k)+': ') + write(v[k],orig.children[k]);});
return (Array.isArray(v)?'[\n':'{\n') + items.join(',\n') + (Array.isArray(v)?'\n]':'\n}');
}
var cursor = orig.start, chunks = [];
keys.forEach(function(k){var child=orig.children[k]; chunks.push(source.slice(cursor,child.start),write(v[k],child));cursor=child.end;});
return chunks.join('') + source.slice(cursor,orig.end);
}
return {config:root.value, text:function(){return source.slice(0,root.start)+write(root.value,root)+source.slice(root.end);}};
}
return {parse:parse};
})();
