#!/usr/bin/env node
/* Prueba de AE_SAVE (sin navegador): migración de claves viejas, «Continuar campaña» hasta el nivel 22 y opciones globales. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'ae_save.js'), 'utf8');
function mk(initial) {
  const store = Object.assign({}, initial);
  const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const win = { localStorage: ls }; win.window = win; vm.createContext(win); vm.runInContext(src, win); return { S: win.AE_SAVE, store };
}
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) fails++; };
// 1. instalación nueva
let { S } = mk({});
ok(S.next() === '1' && !S.started(), 'partida nueva: continuar -> misión 1 (prólogo)');
// 2. migración de claves viejas
({ S } = mk({ nilo_gfx: JSON.stringify({ q: 'baja', sens: 1.4, vol: .5 }), nilo_high: '1234', tokovsky21: '1', cielo23: '1', quedaron25: '1', bastion26: '1', fiordo28: '1', nachtfall30: '1', golfo32: '1', martillo38: '1', rompeolas_vgai: '1', bastion_vgai: '1', doslunas21: '1', ps2fog20: 'light', cielo23cp: '3' }));
ok(S.opts().q === 'baja' && S.opts().sens === 1.4 && S.opts().vol === .5, 'migra nilo_gfx (calidad, sensibilidad, volumen)');
ok(S.data.high === 1234, 'migra el récord (nilo_high)');
const d = S.data.campaign.done; ok(['11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21'].every(k => d[k]), 'migra las 11 misiones terminadas (11 a 21)');
ok(S.data.campaign.cpMax['12'] === '3' && S.cpMax('12') === '3', 'migra el punto de control alcanzado de la misión 12 (cpMax)');
ok(S.cp('12') === '' && !S.data.campaign.cp['12'], 'el punto de control elegido arranca vacío = desde el principio');
S.cp('12', '4'); ok(S.cp('12') === '4' && S.data.campaign.cp['12'] === '4', 'recuerda el punto de control elegido (campaign.cp)'); S.cp('12', ''); ok(S.cp('12') === '', 'volver a «desde el principio» borra la elección');
ok(S.opts().ps2fog === 'light', 'migra ps2fog20');
ok(S.next() === '21.1', 'guardado viejo con 11…21 hechos: continuar -> 21/1 (no vuelve al prólogo)');
// 3. «Continuar campaña» conoce todos los niveles hasta el 22
({ S } = mk({}));
const seq = []; for (let i = 0; i < 30; i++) { const n = S.next(); if (!n) break; seq.push(n); S.complete(n); }
ok(seq.join(',') === '1,2,3,4,5,6,7,8,9,11,10,12,13,14,15,16,17,19,18,20,21,21.1,22', 'orden de campaña completo: ' + seq.join(','));
ok(S.next() === null, 'campaña completa -> next() = null');
// 4. aplicar opciones globales a las claves del motor
({ S, store: global.__st } = mk({}));
{ const m = mk({}); m.S.setQuality('ultrabaja'); m.S.setOpt('sens', 1.7); m.S.setOpt('vol', .3); m.S.complete('12'); m.S.apply();
  const g = JSON.parse(m.store.nilo_gfx);
  ok(g.q === 'ultrabaja' && g.res === .35 && g.detail === 0, 'apply(): preset ultrabaja -> nilo_gfx (res .35, detail 0)');
  ok(g.sens === 1.7 && g.vol === .3, 'apply(): sensibilidad y volumen -> nilo_gfx');
  ok(m.store.cielo23 === '1', 'apply(): misión 12 terminada -> clave vieja cielo23');
  m.store.nilo_gfx = JSON.stringify(Object.assign(g, { vol: .9 })); m.S.pull(); ok(m.S.opts().vol === .9, 'pull(): lo que se cambió dentro del juego vuelve al guardado unificado'); }
// 5. persiste con versión
{ const m = mk({}); m.S.complete('1'); const j = JSON.parse(m.store.aethrion_save_v1); ok(j.v === 1 && j.campaign.done['1'] === 1, 'guardado versionado (aethrion_save_v1, v=1)'); }
console.log(fails ? `\n${fails} fallas` : '\nAE_SAVE: todo OK'); process.exit(fails ? 1 : 0);
