'use strict';
/* Правила безопасности отдельно от экранов, чтобы их можно было проверять: node tools/check.js */
const byId = (a, id) => a.find(x => x.id === id);
/* Роды с опасными видами, которых нет в справочнике */
const RISKY = ['Oenanthe', 'Senecio', 'Mercurialis', 'Paris', 'Solanum', 'Bryonia', 'Rhododendron', 'Ranunculus', 'Anemone', 'Anemonoides', 'Narcissus', 'Lupinus', 'Chaerophyllum', 'Euphorbia', 'Thuja', 'Phytolacca', 'Prunus', 'Ligustrum', 'Lantana', 'Delphinium', 'Consolida', 'Galanthus', 'Polygonatum', 'Actaea', 'Lonicera', 'Viburnum', 'Cytisus', 'Robinia', 'Wisteria', 'Aristolochia', 'Tanacetum', 'Heliotropium', 'Echium', 'Pulmonaria', 'Tussilago', 'Petasites'];
/* Что мешает: block закрывает рецепт, warn только предупреждает */
function risks(r, me) {
  const block = [], warn = [], has = me.risk || [];
  if (me.age < r.age) block.push(r.age >= 18 ? 'Это средство только с 18 лет' : `Это средство с ${r.age} лет`);
  for (const k of r.av || []) if (has.includes(k)) block.push('Нельзя: ' + RISK[k]);
  for (const k of r.mild || []) if (has.includes(k)) warn.push('Осторожно: ' + RISK[k] + '. Спроси врача или аптекаря');
  if (has.includes('meds')) warn.push('Ты принимаешь лекарства. Покажи рецепт аптекарю: травы могут менять их действие');
  if (r.drive) warn.push('После него может клонить в сон: не садись за руль, самокат и велосипед');
  if (me.age < 18) warn.push('Готовь вместе со взрослым и расскажи родителям, что собираешься принимать');
  return { block, warn };
}
/* Что можно сделать из того, что есть. Необязательные продукты не считаются нехваткой */
function fromHome(have) {
  const now = [], one = [];
  for (const r of RECIPES) {
    const miss = r.ing.filter(i => !i[2] && !have.includes(i[0])).map(i => i[0]);
    if (!miss.length) now.push(r); else if (miss.length === 1 && r.ing.some(i => have.includes(i[0]))) one.push([r, miss[0]]);
  }
  return { now, one };
}
/* Ответ распознавания → danger | likely | unsure | other | none. Любая заметная вероятность яда важнее первого места */
function classify(res) {
  const n = s => String(s || '').replace('×', 'x').replace(/\s+/g, ' ').replace(/ x /, ' ').trim().toLowerCase();
  const a = (res || []).map(x => ({ name: x.name, sp: n(x.name), genus: n(x.genus || String(x.name).split(' ')[0]), score: +x.score || 0 })).sort((x, y) => y.score - x.score);
  if (!a.length) return { state: 'none' };
  const syn = { 'atropa bella-donna': 'atropa belladonna', 'senecio jacobaea': 'jacobaea vulgaris', 'rosmarinus officinalis': 'salvia rosmarinus', 'matricaria recutita': 'matricaria chamomilla', 'platanus hispanica': 'platanus acerifolia', 'anemone nemorosa': 'anemonoides nemorosa', 'thevetia peruviana': 'cascabela thevetia', 'aloe barbadensis': 'aloe vera', 'cynara scolymus': 'cynara cardunculus', 'bryonia cretica': 'bryonia dioica' };
  for (const x of a) x.sp = syn[x.sp] || x.sp;
  const crop = x => CROPS.find(p => n(p.la) === x.sp), known = x => PLANTS.some(p => n(p.la) === x.sp) || crop(x);
  const poison = x => POISON.find(p => n(p.la) === x.sp) || !known(x) && POISON.find(p => n(p.la).split(' ')[0] === x.genus); // хорошо известный вид не отвечает за ядовитую родню
  const bad = a.filter(x => x.score >= .03).map(x => [poison(x), x]).find(x => x[0]);
  const top = a[0], plant = PLANTS.find(p => n(p.la) === top.sp);
  if (bad) return { state: 'danger', poison: bad[0], score: bad[1].score, kin: n(bad[0].la) !== bad[1].sp, top, plant };
  if (a.some(x => x.score >= .03 && !known(x) && RISKY.some(g => n(g) === x.genus))) return { state: 'risky', top, plant };
  if (plant && top.score >= .6) return { state: 'likely', plant, top };
  if (plant) return { state: 'unsure', plant, top };
  return { state: crop(top) ? 'crop' : 'other', crop: crop(top), top };
}
const dist = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const plural = (n, a, b, c) => n + ' ' + (n % 100 > 10 && n % 100 < 15 ? c : n % 10 === 1 ? a : n % 10 > 1 && n % 10 < 5 ? b : c);
