'use strict';
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = {
  home: '<path d="M3 5h18v14H3zM3 12h18M12 5v14M7 8.5h1M16 8.5h1M7 15.5h1M16 15.5h1"/>', leaf: '<path d="M5 19C4 9 10 4 20 4c0 10-5 16-15 15ZM5 19 14 10"/>', cam: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  book: '<path d="M5 4h12l2 2v14H5zM9 4v16M12 9h4M12 13h4"/>', sos: '<path d="M12 3 2 20h20zM12 9v5M12 17h.01"/>', back: '<path d="M15 5l-7 7 7 7"/>', set: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  pot: '<path d="M4 11h16c0 5-3 8-8 8s-8-3-8-8ZM14 11l5-7"/>', basket: '<path d="M3 10h18l-2 9H5zM8 10l3-6M16 10l-3-6"/>', sick: '<path d="M10 4a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 9v7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>'
};
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

/* ---------- хранение: всё остаётся в телефоне ---------- */
let db, S = { me: null, have: [], checked: {}, herb: {}, sill: {}, jars: [], key: '', city: 0 }, PH = {}, urls = {};
const rq = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = m => db.transaction('kv', m).objectStore('kv');
async function openDB() {
  const r = indexedDB.open('aptekar', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); db = await rq(r);
  Object.assign(S, await rq(store().get('state')) || {}); PH = await rq(store().get('photos')) || {};
}
async function put(k, v) { try { await rq(store('readwrite').put(v, k)); return true; } catch { toast('Не удалось сохранить: мало места'); return false; } }
const save = () => put('state', S), savePh = () => put('photos', PH);
const myPhoto = id => PH[id] ? urls[id] ||= URL.createObjectURL(new Blob([PH[id]], { type: 'image/jpeg' })) : '';
async function shrink(file) { // пересохранение через canvas заодно стирает координаты из фото
  const u = URL.createObjectURL(file), im = new Image();
  try { im.src = u; await im.decode(); } finally { URL.revokeObjectURL(u); }
  const k = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  return await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85));
}
function pick(cb) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.style.display = 'none'; document.body.append(i); i.onchange = () => { if (i.files[0]) cb(i.files[0]); i.remove(); }; i.click(); }

/* ---------- общее ---------- */
const P = id => byId(PLANTS, id), X = id => byId(POISON, id), Rc = id => byId(RECIPES, id);
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2600); }
const go = h => { location.hash = h; };
const nm = id => P(id)?.ru || PANTRY[id], img = (id, n = 1) => `<img src="img/${id}-${n}.jpg" alt="${esc((P(id) || X(id)).ru)}" loading="lazy">`;
const top_ = t => `<div class="top"><button class="ic" data-a="back" aria-label="Назад">${ico('back')}</button><h1>${esc(t)}</h1></div>`;
const lin = (face, t) => `<div class="lin-row"><img src="art/${face}.webp" alt=""><div class="say">${t}</div></div>`;
const EV = { study: 'Есть исследования', trad: 'Традиция, доказательств мало', care: 'Просто уход', food: 'Еда, не лекарство' };
const ev = e => `<span class="ev ${e}">${EV[e]}</span>`;
const ul = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const pcard = p => `<button class="card ${p.lvl ? 'bad' : ''}" data-h="/${p.lvl ? 'x' : 'p'}/${p.id}"><i>${img(p.id)}</i><b lang="ru">${esc(p.ru)}</b><span lang="de">${esc(p.de)}</span></button>`;
const ritem = (r, sub) => { const k = S.me && risks(r, S.me).block.length; return `<button class="it" data-h="/r/${r.id}"><i>${r.ing.some(i => P(i[0])) ? img(r.ing.find(i => P(i[0]))[0]) : `<img src="art/calm.webp" alt="">`}</i><span><b>${esc(r.name)}</b><small>${k ? 'Тебе нельзя' : sub || KIND[r.kind] + ', ' + (r.time < 60 ? r.time + ' мин' : Math.round(r.time / 60 * 10) / 10 + ' ч')}</small></span></button>`; };
const gallery = p => `<div class="gal">${Array.from({ length: p.n }, (_, i) => `<i>${img(p.id, i + 1)}</i>`).join('')}</div>`;
const ck = (a, d, on, t, r = '') => `<button class="ck ${on ? 'on' : ''} ${r}" data-a="${a}" data-d="${d}" role="checkbox" aria-checked="${!!on}"><u>${on ? '✓' : ''}</u><span>${esc(t)}</span></button>`;
const MON = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
const day = d => new Date(d).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' });

/* ---------- экраны ---------- */
function home() {
  const m = new Date().getMonth(), now = PLANTS.filter(p => p.m.includes(m + 1) && !p.stop), h = Object.keys(S.herb).length;
  const line = !now.length ? 'Зима. На улице пусто, но мята на подоконнике про это не знает.' : m === 2 || m === 3 || m === 4 ? 'Пошла черемша. И ландыш рядом. Каждый лист проверяем отдельно!' : 'Сезон открыт. Принесёшь траву, скажу, что из неё выйдет.';
  app.innerHTML = `<div class="hero"><h1>Аптекарь</h1><button class="ic" data-h="/set" aria-label="Настройки">${ico('set')}</button><img class="lin" src="art/lin.webp" alt="Аптекарь Линь"><div class="say">${line}</div></div>
  <div class="doors">${[['make', 'pot', 'Хочу сделать', 'Мазь, чай, полоскание'], ['have', 'basket', 'У меня есть', 'Что выйдет из того, что дома'], ['sick', 'sick', 'Мне плохо', 'Выбери, что беспокоит']].map(d => `<button class="door" data-h="/${d[0]}">${ico(d[1])}<span><b>${d[2]}</b><span>${d[3]}</span></span></button>`).join('')}</div>
  ${jars()}
  <h2>${now.length ? 'Собирают в ' + MON[m] : 'Зимой растёт дома'}</h2><div class="grid">${(now.length ? now : PLANTS.filter(p => p.home)).slice(0, 4).map(pcard).join('')}</div>
  <h2>Ещё в аптеке</h2>
  ${[['/sill', 'Вырасти сам', Object.keys(S.sill).length ? plural(Object.keys(S.sill).length, 'горшок', 'горшка', 'горшков') + ' на подоконнике' : 'Мята, мелисса, календула'], ['/herb', 'Мой гербарий', h ? `Найдено ${h} из ${PLANTS.length}` : 'Ящики пока закрыты'], ['/poison', 'Ядовитые растения', POISON.length + ' видов, которые легко перепутать'], ['/myth', 'Правда или миф', 'Лук в носках и другие советы']].map(x => `<button class="it" data-h="${x[0]}"><span><b>${x[1]}</b><small>${x[2]}</small></span></button>`).join('')}`;
}
const jars = () => S.jars.length ? `<h2>Мои баночки</h2>${S.jars.map((j, i) => { const left = Math.ceil((j.end - Date.now()) / 864e5); return `<div class="it"><span><b>${esc(Rc(j.id).name)}</b><small>${left > 0 ? `Сделано ${day(j.at)}, годится ещё ${plural(left, 'день', 'дня', 'дней')}` : 'Срок вышел, выброси'}</small></span><button class="ic" data-a="jar" data-d="${i}" aria-label="Убрать баночку">${ico('x')}</button></div>`; }).join('')}` : '';
let kind = '';
function make() {
  const a = RECIPES.filter(r => !kind || r.kind === kind);
  app.innerHTML = top_('Хочу сделать') + `<div class="chips"><button class="chip ${kind ? '' : 'on'}" data-a="kind" data-d="">Всё</button>${Object.entries(KIND).map(k => `<button class="chip ${kind === k[0] ? 'on' : ''}" data-a="kind" data-d="${k[0]}">${k[1]}</button>`).join('')}</div>${a.map(r => ritem(r)).join('')}`;
}
function have() {
  const used = [...new Set(RECIPES.flatMap(r => r.ing.map(i => i[0])))].sort((a, b) => nm(a).localeCompare(nm(b), 'ru')), { now, one } = fromHome(S.have);
  app.innerHTML = top_('У меня есть') + `<div class="chips wrap">${used.map(k => `<button class="chip ${S.have.includes(k) ? 'on' : ''}" data-a="have" data-d="${k}" aria-pressed="${S.have.includes(k)}">${esc(nm(k))}</button>`).join('')}</div>
  <button class="btn" data-h="/scan">Не знаю, что за трава. Сфотографировать</button>
  ${S.have.length ? `<h2>Можно сделать сейчас</h2>${now.map(r => ritem(r)).join('') || '<p class="dim">Пока ничего. Отметь ещё что-нибудь.</p>'}${one.length ? `<h2>Не хватает одного</h2>${one.map(([r, k]) => ritem(r, 'Добавь: ' + nm(k).toLowerCase())).join('')}` : ''}` : lin('calm', 'Отметь, что лежит на кухне. Посмотрим, что из этого выйдет.')}`;
}
function sick() { app.innerHTML = top_('Что беспокоит?') + SYMPTOMS.map(s => `<button class="door" style="margin-bottom:8px" data-h="/s/${s.id}"><span><b>${s.name}</b></span></button>`).join('') + '<p class="dim sm" style="margin-top:14px">Здесь только лёгкие недомогания. Беременным, маленьким детям и при тяжёлых болезнях сначала к врачу.</p>'; }
let red = {}, passed = '';
function symptom(id) {
  const s = byId(SYMPTOMS, id); if (!s) return go('/sick');
  if (red.id !== id) red = { id, on: [] };
  const on = red.on.map(i => s.red[i]), c = on.some(x => x[1] === '112') ? '112' : on.length ? 'doc' : '';
  if (passed === id && !c) {
    const a = RECIPES.filter(r => r.sym.includes(id)).sort((x, y) => S.me ? risks(x, S.me).block.length - risks(y, S.me).block.length : 0);
    const buy = id === 'muscle' ? '<div class="paper"><h3>При ушибе и растяжении</h3><p>Готовая мазь с арникой или окопником из аптеки, только на целую кожу. Дома такую не делай: растения ядовиты внутрь, а арника ещё и под охраной.</p></div>' : id === 'wetcough' ? '<div class="paper"><h3>Из аптеки</h3><p>Сироп с плющом (Efeu) изучен лучше домашних чаёв. Сам плющ не заваривай: он ядовит.</p></div>' : '';
    app.innerHTML = top_(s.name) + lin('calm', 'Это может облегчить симптомы. Болезнь оно не лечит, так что следи за собой.') + a.map(r => ritem(r)).join('') + buy + `<div class="danger"><h3>Когда к врачу</h3><p>${esc(DOC[{ drycough: 'cough', wetcough: 'cough', cold: 'cough', stress: 'sleep', mouth: 'throat', dry: 'skin' }[id] || id])}</p></div>`;
    return;
  }
  app.innerHTML = top_(s.name) + '<p>Сначала проверь, нет ли опасных признаков. Отметь всё, что подходит:</p>' + s.red.map((x, i) => ck('red', i, red.on.includes(i), x[0], 'r')).join('') +
    (c === '112' ? lin('worry', 'Травы тут не помогут. Звони прямо сейчас.') + '<a class="btn red" href="tel:112">Позвонить 112</a>' : c ? lin('worry', 'С этим нужен врач, а не чай. Рецепт я не дам.') + '<a class="btn red" href="tel:116117">Дежурный врач: 116117</a>' : '<button class="btn pri" data-a="pass">Ничего из этого нет</button>');
}
/* Анкета */
const me0 = () => S.me || { age: 0, risk: [] };
let draft = null, after = '';
function profile() {
  draft ||= structuredClone(me0());
  app.innerHTML = top_('Обо мне') + lin('calm', 'Одному трава помогает, другому вредит. Ответь честно, это останется в телефоне.') +
    `<label for="age">Возраст того, кто будет принимать</label><input id="age" type="number" inputmode="numeric" min="1" max="110" value="${draft.age || ''}"><h2>Есть что-то из этого?</h2>${Object.entries(RISK).map(([k, t]) => ck('risk', k, draft.risk.includes(k), t[0].toUpperCase() + t.slice(1), 'r')).join('')}<button class="btn pri" data-a="saveme">Сохранить</button>`;
}
function recipe(id) {
  const r = Rc(id); if (!r) return go('/make');
  if (!S.me) { after = '/r/' + id; draft = null; return profile(); }
  const k = risks(r, S.me);
  app.innerHTML = top_(r.name) + ev(r.ev) + (k.block.length ? `<div class="danger"><h3>Этот рецепт тебе не подходит</h3>${ul(k.block)}</div>${lin('worry', 'Нет-нет. Давай найдём другое.')}<button class="btn" data-h="/me">Изменить ответы о себе</button>` : '') +
    `<div class="paper"><h3>Что делает</h3><p>${esc(r.does)}</p><h3>Чего не делает</h3><p>${esc(r.not)}</p><h3>Когда к врачу</h3><p>${esc(r.doc)}</p></div>` +
    (k.block.length ? '' : `${k.warn.length ? `<div class="box">${ul(k.warn)}</div>` : ''}<h2>Что нужно${r.makes ? ', выйдет ' + r.makes : ''}</h2>
    ${r.ing.map(i => `<button class="it" ${P(i[0]) ? `data-h="/p/${i[0]}"` : 'data-a="none"'}><span><b>${esc(nm(i[0]))}${i[2] ? ' (по желанию)' : ''}</b><small>${esc(P(i[0]) ? P(i[0]).de + ', ' + P(i[0]).part : PANTRY_DE[i[0]])}</small></span><em>${esc(i[1])}</em></button>`).join('')}
    <h2>Как принимать</h2><p>${esc(r.dose)}</p>${r.store ? `<p class="dim">${esc(r.store)}</p>` : ''}${r.why ? `<p class="dim sm">${esc(r.why)}</p>` : ''}<button class="btn pri" data-a="start" data-d="${id}">Готовить по шагам</button>`) +
    `<p class="dim sm" style="margin-top:16px">Источник: ${esc(r.src || [...new Set(r.ing.map(i => P(i[0])?.src).filter(Boolean))].join(', ') || 'обычный уход, без лечебных обещаний')}. Дозы оттуда, а время настаивания обычное для домашнего чая, если источник его не называет.</p>`;
}
/* Откуда трава: собранную сначала проверяем */
const fresh = id => S.checked[id] && Date.now() - S.checked[id] < 864e5 * 2;
let origin = {};
function gate(id) {
  const r = Rc(id); if (!r || !S.me || risks(r, S.me).block.length) return go('/r/' + id);
  const herbs = r.ing.map(i => i[0]).filter(P); if (origin.id !== id) origin = { id };
  const ok = herbs.every(h => origin[h] === 'buy' || origin[h] === 'grow' || (origin[h] === 'wild' && !P(h).buy && !P(h).law && fresh(h)));
  if (!herbs.length) return go('/cook/' + id + '/0');
  app.innerHTML = top_('Откуда трава?') + herbs.map(h => { const p = P(h), w = origin[h] === 'wild'; return `<h2>${esc(p.ru)}</h2><div class="chips wrap">${[['buy', 'Купил'], ...(p.home ? [['grow', 'Вырастил']] : []), ['wild', 'Собрал сам']].map(o => `<button class="chip ${origin[h] === o[0] ? 'on' : ''}" data-a="orig" data-d="${h}:${o[0]}">${o[1]}</button>`).join('')}</div>` +
    (w && (p.buy || p.law) ? lin('worry', `Собранную не возьму. ${esc(p.law || 'Слишком легко ошибиться.')} ${esc(p.buy || '')}`) : w && !fresh(h) ? lin('worry', 'Сначала проверим, то ли это растение.') + `<button class="btn pri" data-h="/check/${h}">Проверить признаки</button>` : w ? '<p class="dim">Признаки проверены.</p>' : ''); }).join('') + `<button class="btn pri" data-h="/cook/${id}/0" ${ok ? '' : 'disabled'}>Дальше</button>`;
  if (ok) origin.ok = 1;
}
let wl; async function wake(on) { try { if (on && !wl && navigator.wakeLock) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => wl = null); } else if (!on && wl) await wl.release(); } catch { } }
function cook(id, n) {
  const r = Rc(id), herbs = r?.ing.some(i => P(i[0])); n = +n || 0;
  if (!r || !S.me || risks(r, S.me).block.length) return go('/r/' + id);
  if (herbs && !(origin.id === id && origin.ok)) return go('/gate/' + id);
  const s = r.steps[n], last = n >= r.steps.length - 1; wake(true);
  app.innerHTML = top_(r.name) + `<div class="prog"><i style="width:${(n + 1) / r.steps.length * 100}%"></i></div><div class="big"><span class="dim">Шаг ${n + 1} из ${r.steps.length}</span><p>${esc(s[0])}</p>${s[1] ? `<button class="btn" data-a="timer" data-d="${s[1]}">Таймер на ${s[1]} мин</button>` : ''}</div>
  <div class="row">${n ? `<button class="btn" data-a="step" data-d="${n - 1}">Назад</button>` : ''}<button class="btn pri" data-a="${last ? 'finish' : 'step'}" data-d="${last ? id : n + 1}">${last ? 'Готово' : 'Дальше'}</button></div>`;
}
/* Растения */
let q = '';
const plist = () => { const w = q.toLowerCase().replace(/ё/g, 'е'), f = p => !w || (p.ru + ' ' + p.de + ' ' + p.la).toLowerCase().replace(/ё/g, 'е').includes(w), a = PLANTS.filter(f), b = POISON.filter(f); return (a.length ? `<div class="grid">${a.map(pcard).join('')}</div>` : '') + (w && b.length ? `<h2>Ядовитые</h2><div class="grid">${b.map(pcard).join('')}</div>` : '') || '<p class="dim">Такого растения пока нет. Незнакомое не ешь и не заваривай.</p>'; };
function plants() { app.innerHTML = top_('Растения') + `<input id="q" type="search" placeholder="По-русски, по-немецки или на латыни" aria-label="Поиск" value="${esc(q)}"><button class="btn" data-h="/poison">Ядовитые растения</button><div id="res" style="margin-top:16px">${plist()}</div>`; }
function poison() { app.innerHTML = top_('Ядовитые') + lin('poison', 'О-о, моя любимая полка! Смотреть можно. Трогать нельзя.') + `<div class="grid">${POISON.map(pcard).join('')}</div>`; }
function plant(id) {
  const p = P(id); if (!p) return go('/plants'); const rs = RECIPES.filter(r => r.ing.some(i => i[0] === id));
  app.innerHTML = top_(p.ru) + gallery(p) + `<p><b lang="de">${esc(p.de)}</b><br><i class="dim" lang="la">${esc(p.la)}</i></p>${ev(p.ev)}<p style="margin-top:12px">${esc(p.what)}</p>
  ${p.law ? `<div class="danger"><h3>Не рвать</h3><p>${esc(p.law)}</p></div>` : ''}
  <div class="paper"><h3>Как узнать</h3>${ul(p.sign)}</div>
  ${p.look ? `<div class="danger"><h3>Опасные двойники</h3><p>${esc(p.tell)}</p><div class="grid">${p.look.map(X).map(pcard).join('')}</div></div>` : p.tell ? `<div class="box"><p>${esc(p.tell)}</p></div>` : ''}
  <div class="box"><h3 style="margin-bottom:8px">Кому нельзя и осторожно</h3>${ul(p.no)}</div>
  <p>${p.m.length ? `Часть: ${esc(p.part)}. Собирают в ${p.m.map(m => MON[m - 1]).join(', ')}.` : `Часть: ${esc(p.part)}.`}${p.buy ? ' Где взять: ' + esc(p.buy) + '.' : ''}</p>
  ${p.law || p.buy ? '' : `<div class="row"><button class="btn" data-h="/near/${id}">Где рядом</button><button class="btn" data-h="/check/${id}">Проверить находку</button></div>`}
  ${p.home ? `<button class="btn" data-a="sill" data-d="${id}">${S.sill[id] ? 'Уже на подоконнике' : 'Посадить дома'}</button>` : ''}
  ${rs.length ? `<h2>Что можно сделать</h2>${rs.map(r => ritem(r)).join('')}` : ''}<p class="dim sm" style="margin-top:16px">Источник: ${esc(p.src)}</p>`;
}
function bad(id) {
  const p = X(id); if (!p) return go('/poison');
  app.innerHTML = top_(p.ru) + gallery(p) + `<p><b lang="de">${esc(p.de)}</b><br><i class="dim" lang="la">${esc(p.la)}</i></p>
  <div class="danger"><h3>${['', 'Слабо ядовито', 'Ядовито', 'Смертельно опасно'][p.lvl]}</h3><p>Ядовито: ${esc(p.parts)}.</p><p>${esc(p.sym)}</p></div>${lin(p.lvl === 3 ? 'poison' : 'worry', p.lvl === 3 ? 'Красота какая! Только руки убери. Да, обе.' : 'Лучше обойди стороной.')}
  <div class="paper"><h3>Путают с тем, что похоже на</h3><p>${esc(p.as)}</p><h3>Как узнать</h3>${ul(p.sign)}</div><button class="btn red" data-h="/help">Кто-то съел? Помощь</button><p class="dim sm" style="margin-top:16px">Источник: ${esc(p.src)}</p>`;
}
/* Проверка признаков. PAIR: какой снимок сравнивать, чтобы листья стояли против листьев */
const PAIR = { chamomile: 3, valerian: 2, yarrow: 2, fennel: 2, rosemary: 2, cowslip: 3, mullein: 2, comfrey: 3, wildgarlic: 2, colchicum: 3, lily: 4, arum: 2, foxglove: 2, aethusa: 2, hemlock: 3, yew: 2 };
let chk = {};
function check(id) {
  const p = P(id); if (!p) return go('/plants'); if (chk.id !== id) chk = { id, on: [] };
  const tw = (p.look || []).map(X), need = [...p.sign, ...(tw.length ? ['Я сравнил с ядовитыми двойниками ниже, и это не они'] : []), 'Место чистое: не у дороги, без собак и опрыскивания'], all = chk.on.length === need.length;
  app.innerHTML = top_(p.ru + ': проверка') + lin('calm', 'Должно совпасть всё. Один признак мимо, и трава остаётся в лесу.') +
    (tw.length ? tw.map(t => `<div class="vs"><div><i>${img(id, PAIR[id] || 1)}</i><b>${esc(p.ru)}</b></div><div class="b"><i>${img(t.id, PAIR[t.id] || 1)}</i><b>${esc(t.ru)}, ядовито</b></div></div><p class="sm dim" style="margin-top:8px">${esc(t.sign.join('. '))}.</p>`).join('') + `<div class="danger"><p>${esc(p.tell)}</p></div>` : gallery(p)) +
    need.map((t, i) => ck('chk', i, chk.on.includes(i), t)).join('') + `<button class="btn pri" data-a="checked" data-d="${id}" ${all ? '' : 'disabled'}>Всё совпало</button><button class="btn" data-a="nope">Что-то не так</button><p class="dim sm" style="margin-top:12px">Эта проверка снижает риск, но не даёт гарантии. Лучше показать находку знающему человеку.</p>`;
}
/* Фото */
let scan = null;
function scanView() {
  let h = top_('Что это за трава?');
  if (!scan) h += lin('calm', 'Сними один лист или цветок крупно, при дневном свете.') + '<button class="btn pri" data-a="shoot">Сфотографировать</button>' + (S.key ? '<p class="dim sm" style="margin-top:12px">Фото уйдёт в сервис Pl@ntNet. Координаты из снимка удаляются.</p>' : '<div class="box"><p>Автоматическое распознавание пока не включено: нужен бесплатный ключ Pl@ntNet.</p><button class="btn" data-h="/set">Как включить</button></div><p>Без него можно сравнить самому: выбери, на что похоже.</p>');
  else {
    h += `<div class="gal"><i><img src="${scan.url}" alt="Твоё фото"></i></div>`;
    const c = scan.c, pc = x => Math.round(x * 100) + '%';
    if (scan.wait) h += '<p>Смотрю внимательно…</p>';
    else if (scan.err) h += `<div class="box"><p>${esc(scan.err)}</p></div>`;
    else if (c?.state === 'danger') h += lin('poison', 'О-о-о! Не трогай. Точнее, трогать буду я. В мечтах.') + `<div class="danger"><h3>Похоже на ядовитое: ${esc(c.poison.ru)}</h3><p>Сходство ${pc(c.score)}. Даже при малой вероятности не бери и вымой руки.</p><button class="btn" data-h="/x/${c.poison.id}">Посмотреть карточку</button></div>`;
    else if (c?.state === 'risky') h += lin('worry', 'В этой родне есть ядовитые. Оставь его.') + `<div class="danger"><p>Больше всего похоже на ${esc(c.top.name)} (${pc(c.top.score)}). Не собирать.</p></div>`;
    else if (c?.state === 'likely') h += lin('calm', `Похоже на то самое: ${esc(c.plant.ru.toLowerCase())}. Но фото ошибается, проверим руками.`) + `<p>Сходство ${pc(c.top.score)}.</p><button class="btn pri" data-h="/check/${c.plant.id}">Проверить признаки</button>`;
    else if (c?.state === 'unsure') h += lin('worry', `Может быть, ${esc(c.plant.ru.toLowerCase())}, но я не уверен. Не используй.`) + `<p>Сходство всего ${pc(c.top.score)}. Сними ещё раз: цветок, лист и стебель по отдельности.</p>`;
    else if (c?.state === 'other') h += lin('worry', 'Этого растения нет в моих ящиках. Значит, не едим и не варим.') + `<p>Похоже на ${esc(c.top.name)} (${pc(c.top.score)}).</p>`;
    else if (c) h += lin('worry', 'Не могу узнать. Значит, оставляем.');
    h += '<button class="btn" data-a="shoot">Другое фото</button>';
  }
  if (!S.key || scan?.err) h += `<h2>На что похоже?</h2><div class="grid">${PLANTS.filter(p => !p.law && !p.buy && !p.stop).map(p => `<button class="card" data-h="/check/${p.id}"><i>${img(p.id)}</i><b>${esc(p.ru)}</b></button>`).join('')}</div>`;
  app.innerHTML = h;
}
async function shoot(file) {
  let b; try { b = await shrink(file); } catch { return toast('Не получилось открыть фото'); }
  if (scan) URL.revokeObjectURL(scan.url); const me = scan = { url: URL.createObjectURL(b), blob: b, wait: !!S.key }; scanView(); if (!S.key) return;
  try {
    const f = new FormData(); f.append('images', b, 'plant.jpg'); f.append('organs', 'auto');
    const r = await fetch('https://my-api.plantnet.org/v2/identify/all?nb-results=10&api-key=' + encodeURIComponent(S.key), { method: 'POST', body: f, signal: AbortSignal.timeout(30000) });
    if (r.status === 404) me.c = { state: 'none' }; else if (r.status === 401 || r.status === 403) me.err = 'Ключ Pl@ntNet не подошёл. Проверь его в настройках.'; else if (r.status === 429) me.err = 'На сегодня бесплатные проверки закончились.'; else if (!r.ok) me.err = 'Сервис распознавания сейчас не отвечает.';
    else me.c = classify((await r.json()).results.map(x => ({ name: x.species.scientificNameWithoutAuthor, genus: x.species.genus?.scientificNameWithoutAuthor, score: x.score })));
  } catch { me.err = 'Нет связи. Сравни признаки сам, это работает без интернета.'; }
  me.wait = false; if (scan === me && location.hash === '#/scan') scanView();
}
/* Карта */
let map;
function near(id) {
  const p = P(id); if (!p || p.law || p.buy) return go('/p/' + id);
  app.innerHTML = top_(p.ru + ' рядом') + `<div id="nr">${lin('calm', 'Покажу, где это растение уже видели в радиусе 10 км.')}<p class="dim sm">Место округлится примерно до километра и уйдёт в базу GBIF, карту пришлёт OpenStreetMap.</p><button class="btn pri" data-a="locate" data-d="${id}">Найти рядом со мной</button></div><div class="box"><b>Правила сбора в Германии</b>${ul(['Для себя и немного: примерно пучок, который помещается между большим и указательным пальцем', 'Нельзя в заповедниках и нацпарках, а на частной земле нужно разрешение', 'Не у дорог, полей и собачьих троп'])}</div>`;
}
function locate(id) {
  const box = $('#nr'); if (!navigator.geolocation) return toast('Телефон не даёт место');
  box.innerHTML = '<p>Ищу…</p>';
  navigator.geolocation.getCurrentPosition(async g => {
    const la = +g.coords.latitude.toFixed(2), lo = +g.coords.longitude.toFixed(2);
    try { const y = new Date().getFullYear(), r = await fetch(`https://api.gbif.org/v1/occurrence/search?scientificName=${encodeURIComponent(P(id).la.replace('× ', ''))}&geoDistance=${la},${lo},10km&year=${y - 10},${y}&hasGeospatialIssue=false&occurrenceStatus=PRESENT&limit=300`, { signal: AbortSignal.timeout(25000) }); if (!r.ok) throw 0; places(id, g.coords, (await r.json()).results); }
    catch { if ($('#nr') === box) box.innerHTML = '<div class="box"><p>Карта не загрузилась. Для неё нужен интернет.</p></div>' + `<button class="btn" data-a="locate" data-d="${id}">Ещё раз</button>`; }
  }, e => { box.innerHTML = `<div class="box"><p>${e.code === 1 ? 'Нет доступа к месту. Разреши его для этого приложения в настройках телефона.' : 'Не удалось определить место.'}</p></div><button class="btn" data-a="locate" data-d="${id}">Ещё раз</button>`; }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
}
function places(id, c, a) {
  const box = $('#nr'); if (!box) return; const seen = new Set();
  a = a.filter(o => o.decimalLatitude && (o.coordinateUncertaintyInMeters || 0) <= 500).map(o => ({ la: o.decimalLatitude, lo: o.decimalLongitude, y: o.year, d: dist(c.latitude, c.longitude, o.decimalLatitude, o.decimalLongitude) })).sort((x, y) => x.d - y.d).filter(o => { const k = o.la.toFixed(3) + o.lo.toFixed(3); return !seen.has(k) && seen.add(k); }).slice(0, 60);
  if (!a.length) { box.innerHTML = lin('worry', 'В радиусе 10 км точных записей нет. Это не значит, что оно не растёт: просто никто не отметил.'); return; }
  box.innerHTML = `<div id="map"></div><p>Ближайшее место: ${a[0].d < 1 ? Math.round(a[0].d * 1000) + ' м' : a[0].d.toFixed(1).replace('.', ',') + ' км'}, записано в ${a[0].y} году. Всего на карте ${plural(a.length, 'место', 'места', 'мест')}.</p><p class="dim sm">Растения там может уже не быть. На месте всё равно проверь признаки.</p><button class="btn" data-h="/check/${id}">Нашёл! Проверить</button>`;
  map?.remove(); map = L.map('map').setView([c.latitude, c.longitude], 13);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap, данные GBIF' }).addTo(map);
  a.forEach(o => L.circleMarker([o.la, o.lo], { radius: 9, color: '#fff', weight: 2, fillColor: '#2c8a3e', fillOpacity: .95 }).addTo(map).bindPopup(`${esc(P(id).ru)}, ${esc(o.y)}`));
  L.circleMarker([c.latitude, c.longitude], { radius: 8, color: '#fff', weight: 3, fillColor: '#2f7de1', fillOpacity: 1 }).addTo(map).bindPopup('Ты здесь');
  map.fitBounds([[c.latitude, c.longitude], ...a.slice(0, 8).map(o => [o.la, o.lo])], { padding: [30, 30], maxZoom: 16 });
}
/* Гербарий и подоконник */
function herb() {
  const n = Object.keys(S.herb).length;
  app.innerHTML = top_('Мой гербарий') + (n ? `<p class="dim">Открыто ${n} из ${PLANTS.length} ящиков</p>` : lin('calm', 'Каждая проверенная находка откроет свой ящик.')) + `<div class="draw">${PLANTS.map(p => `<button class="dr ${S.herb[p.id] ? 'f' : ''}" data-h="${S.herb[p.id] ? '/h/' : '/p/'}${p.id}">${S.herb[p.id] ? (myPhoto(p.id) ? `<img src="${myPhoto(p.id)}" alt="">` : img(p.id)) : ''}<b lang="ru">${esc(p.ru).replace('челист', 'че&shy;лист')}</b></button>`).join('')}</div>`;
}
function herbOne(id) {
  const h = S.herb[id], p = P(id); if (!h) return go('/herb');
  app.innerHTML = top_(p.ru) + `<div class="gal"><i>${myPhoto(id) ? `<img src="${myPhoto(id)}" alt="Моя находка">` : img(id)}</i></div><p>Найдено ${day(h.at)}</p><label for="note">Где и что запомнилось</label><input id="note" data-d="${id}" maxlength="200" value="${esc(h.note || '')}"><button class="btn" data-a="herbpic" data-d="${id}">${myPhoto(id) ? 'Заменить фото' : 'Добавить своё фото'}</button><button class="btn" data-h="/p/${id}">Карточка растения</button>`;
}
function sill() {
  const a = PLANTS.filter(p => p.home), mine = a.filter(p => S.sill[p.id]), rest = a.filter(p => !S.sill[p.id]);
  app.innerHTML = top_('Вырасти сам') + lin('calm', 'Своя трава самая надёжная: точно знаешь, что посадил.') + mine.map(p => { const d = Math.floor((Date.now() - S.sill[p.id].w) / 864e5); return `<div class="box"><h3>${esc(p.ru)}</h3><p>${esc(p.grow)}</p><p class="dim">Полито ${d < 1 ? 'сегодня' : plural(d, 'день', 'дня', 'дней') + ' назад'}. Проверь пальцем: земля сухая на 2 см, значит пора.</p><div class="row"><button class="btn pri" data-a="water" data-d="${p.id}">Полил</button><button class="btn" data-a="unsill" data-d="${p.id}">Убрать</button></div></div>`; }).join('') +
    (rest.length ? `<h2>Можно посадить</h2>${rest.map(p => `<div class="it"><i>${img(p.id)}</i><span><b>${esc(p.ru)}</b><small>${esc(p.grow)}</small></span><button class="chip" data-a="sill" data-d="${p.id}">Посадить</button></div>`).join('')}` : '');
}
function help() {
  const c = POISON_CENTERS[S.city] || POISON_CENTERS[0];
  app.innerHTML = top_('Съел что-то не то') + `<div class="danger"><h3>Без сознания, задыхается, судороги</h3><a class="btn red" href="tel:112">Позвонить 112</a></div>
  <div class="danger"><h3>Токсикология, круглосуточно</h3><p>Звони сразу, даже если пока ничего не болит. Некоторые яды действуют через много часов.</p><a class="btn red" href="tel:${c[1].replace(/ /g, '')}">${c[0]}: ${c[1]}</a></div>
  <h2>Пока звонишь</h2>${ul(['Убери остатки растения изо рта', 'Дай полстакана воды без газа или чая, если человек в сознании', 'Сохрани растение или сфотографируй его'])}
  <h2>Нельзя</h2>${ul(['Вызывать рвоту', 'Давать молоко', 'Давать солёную воду', 'Давать уголь без совета врача или токсиколога'])}
  <h2>Что скажут спросить</h2>${ul(['Кто: возраст и вес', 'Что съел и сколько', 'Когда', 'Что с ним сейчас', 'Что уже сделали', 'Твоё имя и номер'])}
  <div class="paper"><h3>Сказать по-немецки</h3><p lang="de">Hallo, ich brauche Hilfe. Jemand hat eine giftige Pflanze gegessen.</p><p class="dim">Алло, мне нужна помощь. Человек съел ядовитое растение.</p></div>
  <h2>Мой центр</h2><p class="dim">Позвонить можно в любой.</p>${POISON_CENTERS.map((x, i) => ck('city', i, i === S.city, `${x[0]}, ${x[1]}`)).join('')}<p class="dim sm" style="margin-top:14px">Источники: BfR (22.07.2026), gesund.bund.de (07.10.2025)</p>`;
}
let my = { i: 0, ans: null, ok: 0 };
function myth() {
  const m = MYTHS[my.i];
  if (!m) { app.innerHTML = top_('Правда или миф') + lin(my.ok > MYTHS.length * .7 ? 'calm' : 'grump', `Угадано ${my.ok} из ${MYTHS.length}. ${my.ok > MYTHS.length * .7 ? 'Возьму тебя в ученики.' : 'Лук из носков вынь, и ещё раз.'}`) + '<button class="btn pri" data-a="again">Ещё раз</button>'; return; }
  app.innerHTML = top_('Правда или миф') + `<div class="prog"><i style="width:${my.i / MYTHS.length * 100}%"></i></div><div class="paper" style="padding:26px 18px"><p style="font:600 24px/1.3 var(--serif)">${esc(m[0])}</p></div>` + (my.ans === null ? '<div class="row"><button class="btn" data-a="ans" data-d="1">Правда</button><button class="btn" data-a="ans" data-d="0">Миф</button></div>' : `<h2>${my.ans === m[1] ? 'Верно' : 'Нет'}. Это ${m[1] ? 'правда' : 'миф'}</h2>${lin(m[1] ? 'calm' : 'grump', esc(m[2]))}<button class="btn pri" data-a="mnext">Дальше</button>`);
}
async function offline() { try { const c = await caches.open('apt-img'), n = (await c.keys()).length, N = [...PLANTS, ...POISON].reduce((s, p) => s + p.n, 0); const e = $('#off'); if (e) e.textContent = n >= N ? 'Всё загружено, без интернета работает.' : `Загружено ${n} из ${N} фото. Подержи приложение открытым.`; } catch { } }
function settings() {
  app.innerHTML = top_('Настройки') + `<button class="btn" data-h="/me">Обо мне: возраст, аллергии, лекарства</button><h2>Распознавание по фото</h2><p>Нужен бесплатный ключ: заведи аккаунт на <a href="https://my.plantnet.org" target="_blank" rel="noopener">my.plantnet.org</a>, скопируй ключ API и вставь сюда. До 500 проверок в день. В настройках ключа разреши адрес этого приложения.</p><label for="key">Ключ Pl@ntNet, хранится только в телефоне</label><input id="key" type="password" autocomplete="off" value="${esc(S.key)}"><button class="btn" data-a="key">Сохранить ключ</button>
  <h2>Без интернета</h2><p id="off" class="dim">Проверяю…</p><p class="dim">Интернет нужен только для карты и распознавания.</p>
  <h2>О приложении</h2><p>Это справочник, а не врач. Он не ставит диагноз и не заменяет лечение. Дозы взяты из монографий Европейского агентства по лекарствам, сведения о ядах из BfR и токсикологического центра в Бонне. Врач или аптекарь эти тексты пока не проверял.</p><p class="dim sm">Фото растений: свободные снимки iNaturalist (CC0) с подтверждённым видом. Аптекарь и аптека нарисованы нейросетью.</p>`; offline();
}

/* ---------- таймер ---------- */
let tm = null, ac;
function tick() { const e = $('#timer'); if (!tm) { e.hidden = true; return; } const l = Math.ceil((tm - Date.now()) / 1000); e.hidden = false; const end = l <= 0;
  if (end && !e.classList.contains('end')) { navigator.vibrate?.([300, 150, 300]); try { [0, .35, .7].forEach(t => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = .25; o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .2); }); } catch { } }
  e.classList.toggle('end', end); e.innerHTML = `<span>${end ? 'Время вышло' : 'Таймер'}</span><b>${end ? '0:00' : Math.floor(l / 60) + ':' + String(l % 60).padStart(2, '0')}</b><button class="ic" data-a="tstop" aria-label="Убрать таймер">${ico('x')}</button>`; }
setInterval(() => tm && tick(), 500);

/* ---------- действия ---------- */
const tog = (a, x) => { const i = a.indexOf(x); i < 0 ? a.push(x) : a.splice(i, 1); };
const keep = f => { const y = scrollY; f(); scrollTo(0, y); };
const A = {
  back: () => history.length > 1 ? history.back() : go('/'), none: () => {},
  kind: d => { kind = d; make(); }, have: d => { tog(S.have, d); save(); keep(have); },
  red: d => { tog(red.on, +d); passed = ''; keep(() => symptom(red.id)); }, pass: () => { passed = red.id; symptom(red.id); scrollTo(0, 0); },
  risk: d => { draft.age = +$('#age').value || 0; tog(draft.risk, d); keep(profile); },
  saveme: () => { const a = Math.floor(+$('#age').value); if (!(a >= 1 && a <= 110)) return toast('Впиши возраст'); S.me = { age: a, risk: draft.risk }; draft = null; save(); toast('Сохранено'); const h = after; after = ''; if (h && location.hash === '#' + h) route(); else A.back(); },
  start: d => { origin = {}; go(Rc(d).ing.some(i => P(i[0])) ? '/gate/' + d : `/cook/${d}/0`); },
  orig: d => { const [h, o] = d.split(':'); origin[h] = o; delete origin.ok; keep(() => gate(origin.id)); },
  step: d => { const [, , id] = location.hash.split('/'); location.replace(`#/cook/${id}/${d}`); },
  timer: d => { try { ac ||= new (window.AudioContext || webkitAudioContext)(); ac.resume(); } catch { } tm = Date.now() + d * 6e4; $('#timer').classList.remove('end'); tick(); }, tstop: () => { tm = null; tick(); },
  finish: d => { const r = Rc(d); if (r.keep) { S.jars.unshift({ id: d, at: Date.now(), end: Date.now() + r.keep * 864e5 }); save(); } wake(false); location.replace('#/'); toast(r.keep ? 'Готово! Баночка на полке, срок записан' : 'Готово!'); },
  jar: d => { S.jars.splice(+d, 1); save(); keep(home); },
  chk: d => { tog(chk.on, +d); keep(() => check(chk.id)); }, nope: () => { chk = {}; toast('Правильно. Оставь его, руки помой'); go('/'); },
  checked: async d => { S.checked[d] = Date.now(); S.herb[d] ||= { at: Date.now() }; if (scan?.blob && !PH[d]) { PH[d] = await scan.blob.arrayBuffer(); savePh(); } scan = null; chk = {}; if (!S.have.includes(d)) S.have.push(d); save(); toast('Ящик открыт!'); if (origin.id && Rc(origin.id).ing.some(i => i[0] === d)) location.replace('#/gate/' + origin.id); else location.replace('#/h/' + d); },
  shoot: () => pick(shoot), locate, herbpic: d => pick(async f => { try { PH[d] = await (await shrink(f)).arrayBuffer(); } catch { return toast('Не получилось открыть фото'); } if (urls[d]) URL.revokeObjectURL(urls[d]); delete urls[d]; await savePh(); herbOne(d); }),
  sill: d => { S.sill[d] ||= { at: Date.now(), w: Date.now() }; save(); toast('Стоит на подоконнике'); go('/sill'); if (location.hash === '#/sill') sill(); }, water: d => { S.sill[d].w = Date.now(); save(); keep(sill); }, unsill: d => { delete S.sill[d]; save(); keep(sill); },
  city: d => { S.city = +d; save(); keep(help); }, ans: d => { my.ans = +d; if (my.ans === MYTHS[my.i][1]) my.ok++; myth(); }, mnext: () => { my.i++; my.ans = null; myth(); }, again: () => { my = { i: 0, ans: null, ok: 0 }; myth(); },
  key: () => { S.key = $('#key').value.trim(); save(); toast(S.key ? 'Ключ сохранён' : 'Ключ убран'); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a],[data-h]'); if (!b || b.disabled) return; if (b.dataset.h) return go(b.dataset.h); A[b.dataset.a]?.(b.dataset.d); });
document.addEventListener('input', e => { if (e.target.id === 'q') { q = e.target.value.trim(); $('#res').innerHTML = plist(); } if (e.target.id === 'note') { S.herb[e.target.dataset.d].note = e.target.value; save(); } });
document.addEventListener('dblclick', e => e.preventDefault());
const V = { '': home, make, have, sick, s: symptom, me: profile, r: recipe, gate, cook, plants, poison, p: plant, x: bad, check, scan: scanView, near, herb, h: herbOne, sill, help, myth, set: settings };
const NAV = [['', 'home', 'Аптека'], ['plants', 'leaf', 'Растения'], ['scan', 'cam', 'Проверить'], ['herb', 'book', 'Гербарий'], ['help', 'sos', 'Помощь']];
function route() {
  const [, v = '', a, b] = location.hash.split('/'); if (map) { map.remove(); map = null; } if (v !== 'cook') wake(false); if (v !== 'me' && v !== 'r') draft = null; if (v === 'sick') { red = {}; passed = ''; }
  $('#nav').innerHTML = NAV.map(n => `<button class="${n[0] === v ? 'on' : ''} ${n[0] === 'help' ? 'sos' : ''}" data-h="/${n[0]}" ${n[0] === v ? 'aria-current="page"' : ''}>${ico(n[1])}${n[2]}</button>`).join('');
  (V[v] || home)(a, b); scrollTo(0, 0);
}
addEventListener('hashchange', route);
(async () => {
  try { await openDB(); } catch { toast('Память телефона недоступна, записи не сохранятся'); }
  route(); navigator.storage?.persist?.();
  if ('serviceWorker' in navigator && !location.search.includes('nosw')) { try { await navigator.serviceWorker.register('sw.js'); (await navigator.serviceWorker.ready).active.postMessage('pics'); } catch { } }
})();
