// node tools/check.js : данные и правила безопасности
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..');
const c = vm.createContext({ console }); vm.runInContext(['plants.js', 'recipes.js', 'logic.js'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n') + ';this.X={PLANTS,POISON,RECIPES,SYMPTOMS,RISK,KIND,PANTRY,DOC,risks,classify,fromHome,dist,plural}', c);
const { PLANTS, POISON, RECIPES, SYMPTOMS, RISK, KIND, PANTRY, risks, classify, fromHome, dist, plural } = c.X; let n = 0, bad = 0;
const ok = (v, t) => { n++; if (!v) { bad++; console.log('ОШИБКА:', t); } }, P = id => PLANTS.find(p => p.id === id), X = id => POISON.find(p => p.id === id);
const ids = [...PLANTS, ...POISON].map(p => p.id); ok(new Set(ids).size === ids.length, 'повтор id');
for (const p of [...PLANTS, ...POISON]) { for (let i = 1; i <= p.n; i++) ok(fs.existsSync(path.join(root, `img/${p.id}-${i}.jpg`)), `нет фото ${p.id}-${i}`); ok(!fs.existsSync(path.join(root, `img/${p.id}-${p.n + 1}.jpg`)), 'лишнее фото ' + p.id); ok(p.sign.length > 0 && p.src && p.de && p.la, 'поля ' + p.id); }
for (const p of PLANTS) { for (const l of p.look || []) ok(X(l), `${p.id}: двойник ${l}`); ok(!p.look || p.tell, p.id + ': нет отличий'); ok(!p.home || p.grow, p.id + ': нет ухода'); }
for (const r of RECIPES) {
  ok(KIND[r.kind] && r.does && r.not && r.doc && r.dose && r.steps.length, 'поля ' + r.id);
  for (const k of [...r.av || [], ...r.mild || []]) ok(RISK[k], r.id + ' риск ' + k); for (const s of r.sym) ok(SYMPTOMS.some(x => x.id === s), r.id + ' симптом ' + s);
  for (const i of r.ing) { const p = P(i[0]); ok(p || PANTRY[i[0]], r.id + ' продукт ' + i[0]); if (!p) continue;
    ok(!p.stop, `${r.id}: запрещённое растение ${p.id}`); ok(r.age >= p.age || r.id === 'x', `${r.id}: возраст ${r.age} < ${p.age}`);
    if (p.fam) ok(r.av?.includes(p.fam), `${r.id}: нет аллергии ${p.fam}`); if (p.no.some(t => /^Беременность/.test(t))) ok(r.av?.includes('preg'), r.id + ': нет беременности');
    if (p.no.some(t => /водить/.test(t))) ok(r.drive, r.id + ': нет про вождение'); if (p.no.some(t => /аспирин/.test(t))) ok(r.av.includes('aspirin'), r.id + ': аспирин'); }
  if (r.ing.some(i => ['honey', 'wax'].includes(i[0]))) ok([...r.av, ...r.mild || []].includes('bee'), r.id + ': аллергия на пчелиное');
}
for (const s of SYMPTOMS) { ok(RECIPES.some(r => r.sym.includes(s.id)), 'нет рецептов ' + s.id); ok(s.red.length > 1, 'мало вопросов ' + s.id); }
const R = id => RECIPES.find(r => r.id === id), a = { age: 30, risk: [] };
ok(risks(R('saltsage'), { age: 16, risk: [] }).block.length === 1, 'шалфей до 18'); ok(!risks(R('saltsage'), a).block.length, 'шалфей взрослому'); ok(risks(R('honeytea'), { age: 0, risk: [] }).block.length, 'мёд младенцу');
ok(risks(R('chamtea'), { age: 30, risk: ['aster'] }).block.length, 'ромашка при аллергии'); ok(risks(R('minttea'), { age: 30, risk: ['reflux'] }).block.length, 'мята при изжоге'); ok(risks(R('melissatea'), { age: 30, risk: ['meds'] }).warn.length === 2, 'мелисса и лекарства');
const C = (...x) => classify(x.map(([name, score]) => ({ name, score })));
ok(C(['Allium ursinum', .85], ['Convallaria majalis', .05]).state === 'danger', 'ландыш на 5% важнее черемши'); ok(C(['Allium ursinum', .95], ['Convallaria majalis', .01]).state === 'likely', 'черемша 95%'); ok(C(['Allium ursinum', .4]).state === 'unsure', 'черемша 40%');
ok(C(['Aconitum lycoctonum', .5]).poison?.id === 'aconite', 'другой аконит'); ok(C(['Sambucus nigra', .9]).state === 'likely', 'чёрная бузина'); ok(C(['Sambucus ebulus', .9]).state === 'danger', 'травянистая бузина'); ok(C(['Atropa bella-donna', .9]).state === 'danger', 'белладонна синоним');
ok(C(['Mentha × piperita', .9]).plant?.id === 'peppermint', 'мята со знаком ×'); ok(C(['Oenanthe crocata', .1], ['Foeniculum vulgare', .8]).state === 'risky', 'омежник'); ok(C(['Bellis perennis', .9]).state === 'other', 'чужое'); ok(classify([]).state === 'none', 'пусто');
for (const p of POISON) ok(C([p.la, .5]).state === 'danger', 'яд не узнан ' + p.id); for (const p of PLANTS) ok(['likely'].includes(C([p.la, .9]).state), `полезное ${p.id}: ${C([p.la, .9]).state}`);
ok(fromHome(['calendula', 'oil']).one.some(x => x[0].id === 'calsalve' && x[1] === 'wax'), 'не хватает воска'); ok(fromHome(['thyme']).now.some(r => r.id === 'thymetea'), 'мёд по желанию');
ok(Math.abs(dist(52.52, 13.4, 52.53, 13.4) - 1.11) < .02, 'расстояние'); ok(plural(21, 'день', 'дня', 'дней') === '21 день' && plural(12, 'день', 'дня', 'дней') === '12 дней', 'склонение');
console.log(`${n - bad} из ${n} проверок, рецептов ${RECIPES.length}, растений ${PLANTS.length}, ядовитых ${POISON.length}`); process.exit(bad ? 1 : 0);
