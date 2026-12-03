/* Automatiske tester av pakkesjekken (regelmotoren i src/rules.js).
 * Kjør: node --test tests/
 * Hver regel R1–R15 testes på tre måter: den slår til når den skal, den slår ikke til når den ikke skal,
 * og forslaget den gir, løser problemet. I tillegg testes alle pakkemalene og alt eget utstyr.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../src/rules.js');
const { USES, PRODUCTS, ALTERNATIVES } = require('../src/data.js');

const L = (items) => Object.entries(items).map(([id, q]) => ({ id, q }));
const own = (id, q = 1) => ({ id, q, owned: true });
const rules = (lines, use, owned = [], resolved = {}) => R.evaluate(lines, { use, owned: new Set(owned), resolved }).map(f => f.rule);
const find = (lines, use, rule, owned = []) => R.evaluate(lines, { use, owned: new Set(owned) }).find(f => f.rule === rule);
const covered = new Set();
function fires(lines, use, rule, owned = []) {
  const f = find(lines, use, rule, owned);
  assert.ok(f, `${rule} skulle slått til`);
  covered.add(rule);
  return f;
}
function silent(lines, use, rule, owned = []) { assert.ok(!rules(lines, use, owned).includes(rule), `${rule} skulle ikke slått til`); }
function fixSolves(lines, use, rule, owned = []) {
  const f = fires(lines, use, rule, owned);
  assert.ok(f.fix, `${rule} skulle hatt et forslag`);
  const after = R.applyFix(lines, f.fix);
  silent(after, use, rule, owned);
  return after;
}
const LEVELS_BAD = f => f.level === 'feil' || f.level === 'advarsel';

test('R1: XLR-mikrofon uten lydkort eller mikser', () => {
  const lines = L({ dynmic: 1, xlr3: 1, arm: 1 });
  const f = fires(lines, 'stream', 'R1');
  assert.equal(f.level, 'feil');
  assert.equal(f.fix.id, 'iface2');
  fixSolves(lines, 'stream', 'R1');
  assert.equal(fires(L({ vocmic: 1, xlr6: 1, micst: 1, pa10: 1, spkcab: 1 }), 'live', 'R1').fix.id, 'mix6', 'på scene foreslås mikser');
  silent(L({ dynmic: 1, iface2: 1, xlr3: 1, arm: 1 }), 'stream', 'R1');
  silent(L({ usbmic: 1, arm: 1 }), 'stream', 'R1');
  silent([own('egen_iface'), { id: 'dynmic', q: 1 }, { id: 'xlr3', q: 1 }, { id: 'arm', q: 1 }], 'stream', 'R1');
});

test('R2: én XLR-kabel per mikrofon og scenemonitor', () => {
  const lines = L({ dynmic: 2, iface2: 1, xlr3: 1, desk: 2 });
  const f = fires(lines, 'pod', 'R2');
  assert.equal(f.fix.q, 1);
  fixSolves(lines, 'pod', 'R2');
  const stage = L({ vocmic: 2, mix12: 1, xlr6: 2, micst: 2, pa12: 2, spkcab: 2, smon: 2 });
  assert.equal(fires(stage, 'live', 'R2').fix.q, 2, 'scenemonitorene trenger også XLR-kabel');
  silent(L({ dynmic: 2, iface2: 1, xlr3: 2, desk: 2 }), 'pod', 'R2');
  silent(L({ usbmic: 1, arm: 1 }), 'stream', 'R2');
});

test('R3: nok mikrofoninnganger', () => {
  const lines = L({ dynmic: 3, iface2: 1, xlr3: 3, desk: 3 });
  const f = fires(lines, 'pod', 'R3');
  assert.equal(f.level, 'feil');
  assert.equal(f.fix.type, 'swap');
  const after = fixSolves(lines, 'pod', 'R3');
  assert.ok(after.some(l => l.id === 'podmix') && !after.some(l => l.id === 'iface2'), 'lydkortet byttes ut');
  assert.equal(fires(L({ vocmic: 6, mix6: 1, xlr6: 6, micst: 6 }), 'live', 'R3').fix.id, 'mix12');
  assert.equal(fires(L({ condmic: 3, iface2: 1, xlr3: 3, micst: 3 }), 'studio', 'R3').fix.id, 'iface4');
  assert.equal(fires(L({ dynmic: 6, iface4: 1, xlr3: 6, desk: 6 }), 'pod', 'R3').fix, null, 'ingen pakke-del har plass til seks: ingen gjetting');
  silent(L({ dynmic: 2, iface2: 1, xlr3: 2, desk: 2 }), 'pod', 'R3');
  silent([own('egen_iface'), ...L({ dynmic: 4, xlr3: 4, desk: 4 })], 'pod', 'R3');
  // Funnet i den KI-simulerte gjennomgangen (D3): DI-boksene bruker også innganger på mikseren.
  const band = L({ vocmic: 4, mix6: 1, xlr6: 4, micst: 4, di: 2, pa12: 2, spkcab: 2 });
  const f2 = fires(band, 'live', 'R3');
  assert.match(f2.text, /4 mikrofoner og 2 DI-bokser trenger 6 innganger/);
  assert.equal(f2.fix.id, 'mix12');
  silent(L({ vocmic: 2, mix6: 1, xlr6: 2, micst: 2, di: 2, pa10: 2, spkcab: 2 }), 'live', 'R3');
});

test('R4: mikrofon med lav utgang trenger inline-forsterker', () => {
  const lines = L({ bcmic: 1, iface2: 1, xlr3: 1, armhd: 1 });
  assert.equal(fires(lines, 'stream', 'R4').level, 'advarsel');
  fixSolves(lines, 'stream', 'R4');
  const two = L({ bcmic: 2, iface2: 1, xlr3: 2, arm: 2 });
  assert.equal(fires(two, 'pod', 'R4').fix.q, 2, 'én forsterker per mikrofon');
  silent(L({ bcmic: 1, inamp: 1, iface2: 1, xlr3: 1, armhd: 1 }), 'stream', 'R4');
  silent(L({ dynmic: 1, iface2: 1, xlr3: 1, arm: 1 }), 'stream', 'R4');
});

test('R5: kundens egen XLR-mikrofon må kontrolleres (streaming og podkast)', () => {
  const lines = [own('egen_xlrmic'), ...L({ iface2: 1, xlr3: 1, arm: 1 })];
  const f = fires(lines, 'stream', 'R5', ['xlrmic']);
  assert.equal(f.level, 'kontroller');
  assert.ok(f.escalate, 'går til selger');
  assert.ok(f.fix.optional, 'forsterkeren er et valg, ikke en automatisk endring');
  assert.equal(R.status(R.evaluate(lines, { use: 'stream', owned: new Set(['xlrmic']) })), 'kontroller', 'ukjent vises aldri som godkjent');
  assert.equal(R.status(R.evaluate(lines, { use: 'stream', owned: new Set(['xlrmic']), resolved: { R5: 'selger' } })), 'ok', 'selgeren kan godkjenne');
  silent([...lines, { id: 'inamp', q: 1 }], 'stream', 'R5', ['xlrmic']);
  silent([own('egen_xlrmic'), ...L({ mix6: 1, xlr6: 1, micst: 1 })], 'live', 'R5', ['xlrmic']);
  silent(L({ dynmic: 1, iface2: 1, xlr3: 1, arm: 1 }), 'stream', 'R5');
});

test('R6: nok hodetelefonutganger', () => {
  const lines = L({ dynmic: 2, iface2: 1, xlr3: 2, desk: 2, hp: 2 });
  fires(lines, 'pod', 'R6');
  fixSolves(lines, 'pod', 'R6');
  silent(L({ dynmic: 4, podmix: 1, xlr3: 4, arm: 4, hp: 4 }), 'pod', 'R6');
  silent(L({ dynmic: 1, iface2: 1, xlr3: 1, arm: 1, hp: 1 }), 'stream', 'R6');
  silent([own('egen_iface'), ...L({ dynmic: 2, xlr3: 2, desk: 2, hp: 2 })], 'pod', 'R6');
});

test('R7: PA-høyttalere trenger lydkilde', () => {
  const lines = L({ pa10: 2, spkcab: 2, spkst: 2 });
  assert.equal(fires(lines, 'live', 'R7').level, 'feil');
  fixSolves(lines, 'live', 'R7');
  fires([own('egen_spk')], 'live', 'R7');
  silent(L({ pa10: 2, mix6: 1, spkcab: 2 }), 'live', 'R7');
  silent(L({ pa10: 2, djctrl4: 1, moncab: 1, djhp: 1 }), 'dj', 'R7');
});

test('R8: én signalkabel per PA-høyttaler', () => {
  const lines = L({ pa12: 2, mix6: 1, spkcab: 1 });
  assert.equal(fires(lines, 'live', 'R8').fix.id, 'spkcab');
  fixSolves(lines, 'live', 'R8');
  const dj = L({ djctrl4: 1, pa10: 2, djhp: 1 });
  assert.equal(fires(dj, 'dj', 'R8').fix.id, 'moncab', 'DJ får kabelpar');
  fixSolves(dj, 'dj', 'R8');
  silent(L({ pa12: 2, mix6: 1, spkcab: 2 }), 'live', 'R8');
});

test('R9: scenemonitorer krever monitorutganger', () => {
  const lines = L({ vocmic: 2, mix6: 1, xlr6: 4, micst: 2, pa10: 2, spkcab: 2, smon: 2 });
  const f = fires(lines, 'live', 'R9');
  assert.equal(f.level, 'feil');
  const after = fixSolves(lines, 'live', 'R9');
  assert.ok(after.some(l => l.id === 'mix12') && !after.some(l => l.id === 'mix6'));
  silent(L({ vocmic: 2, mix12: 1, xlr6: 4, micst: 2, pa10: 2, spkcab: 2, smon: 2 }), 'live', 'R9');
  silent([own('egen_iface'), ...L({ vocmic: 2, xlr6: 4, micst: 2, pa10: 2, spkcab: 2, smon: 2 })], 'live', 'R9', ['iface']);
});

test('R10: studiomonitorer og aktive høyttalere trenger kabler', () => {
  const studio = L({ iface2: 1, condmic: 1, xlr3: 1, micst: 1, mon5: 1 });
  assert.equal(fires(studio, 'studio', 'R10').fix.id, 'moncab');
  fixSolves(studio, 'studio', 'R10');
  assert.equal(fires(L({ djctrl: 1, pcspk: 1, hp: 1 }), 'dj', 'R10').fix.id, 'rcacab');
  silent(L({ djctrl: 1, pcspk: 1, rcacab: 1, hp: 1 }), 'dj', 'R10');
});

test('R11: hver mikrofon trenger stativ', () => {
  const lines = L({ vocmic: 4, mix12: 1, xlr6: 4, micst: 2 });
  assert.equal(fires(lines, 'live', 'R11').fix.q, 2);
  fixSolves(lines, 'live', 'R11');
  assert.equal(fires(L({ usbmic: 1 }), 'stream', 'R11').fix.id, 'arm');
  assert.equal(fires(L({ dynmic: 1, iface2: 1, xlr3: 1 }), 'pod', 'R11').fix.id, 'desk');
  silent([own('egen_stand'), ...L({ usbmic: 1 })], 'stream', 'R11');
});

test('R12: utstyr som krever PC, når kunden ikke har PC', () => {
  const lines = L({ usbmic: 1, arm: 1 });
  const f = fires(lines, 'stream', 'R12');
  assert.equal(f.level, 'info');
  assert.equal(R.status([f]), 'ok', 'info stopper ikke kjøpet');
  silent(lines, 'stream', 'R12', ['pc']);
  silent(L({ pa10: 2, mix6: 1, spkcab: 2, vocmic: 1, xlr6: 1, micst: 1 }), 'live', 'R12');
});

test('R13: kundens eget lydkort eller mikser må kontrolleres', () => {
  const lines = [own('egen_iface'), ...L({ condmic: 1, xlr3: 1, micst: 1 })];
  const f = fires(lines, 'studio', 'R13', ['iface']);
  assert.equal(f.level, 'kontroller');
  assert.match(f.text, /48 V/, 'nevner fantommating når kondensatormikrofonen trenger det');
  const live = [own('egen_iface'), ...L({ vocmic: 2, xlr6: 4, micst: 2, smon: 2 })];
  assert.match(fires(live, 'live', 'R13', ['iface']).text, /monitorutganger/);
  silent(L({ condmic: 1, iface2: 1, xlr3: 1, micst: 1 }), 'studio', 'R13');
});

test('R14: kundens egne høyttalere må kontrolleres', () => {
  const lines = [own('egen_spk'), ...L({ mix6: 1, vocmic: 2, xlr6: 2, micst: 2, spkcab: 2 })];
  const f = fires(lines, 'live', 'R14', ['spk']);
  assert.equal(f.level, 'kontroller');
  assert.ok(f.escalate);
  silent(L({ mix6: 1, vocmic: 2, xlr6: 2, micst: 2, pa10: 2, spkcab: 2 }), 'live', 'R14');
});

test('R15: DJ-kontroller trenger hodetelefoner', () => {
  const lines = L({ djctrl: 1, pcspk: 1, rcacab: 1 });
  assert.equal(fires(lines, 'dj', 'R15').fix.id, 'djhp');
  fixSolves(lines, 'dj', 'R15');
  silent([own('egen_hp'), ...lines], 'dj', 'R15');
});

test('alle 15 pakkemalene henger sammen uten feil eller advarsler', () => {
  for (const [key, use] of Object.entries(USES)) {
    use.levels.forEach((lv, i) => {
      const lines = R.fromTemplate(lv.items);
      for (const id of Object.keys(lv.items)) assert.ok(PRODUCTS[id], `${key}/${lv.n}: ukjent produkt ${id}`);
      const bad = R.evaluate(lines, { use: key, owned: new Set(['pc']) }).filter(LEVELS_BAD);
      assert.deepEqual(bad.map(f => f.rule), [], `${key}/${lv.n}`);
      const missing = R.chain(lines, { use: key, owned: new Set(['pc']) }).flatMap(r => r.nodes).filter(n => n.status === 'mangler');
      assert.deepEqual(missing.map(n => n.label), [], `${key}/${lv.n}: koblingsskjemaet viser brudd`);
    });
  }
});

test('nivåene blir dyrere oppover, og hvert nivå forklarer hva man får mer', () => {
  for (const [key, use] of Object.entries(USES)) {
    const t = use.levels.map(lv => R.total(R.fromTemplate(lv.items)));
    assert.ok(t[0] < t[1] && t[1] < t[2], `${key}: ${t.join(' < ')}`);
    for (let i = 1; i < 3; i++) assert.ok(R.levelDiff(R.fromTemplate(use.levels[i - 1].items), R.fromTemplate(use.levels[i].items)).length > 0);
  }
});

test('eget utstyr: alle kombinasjoner gir en pakke uten feil eller advarsler', () => {
  const OWN_FOR = { stream: ['pc', 'hp', 'xlrmic', 'usbmic', 'iface', 'stand'], pod: ['pc', 'hp', 'xlrmic', 'iface', 'stand'], studio: ['pc', 'hp', 'xlrmic', 'iface', 'spk', 'stand', 'instr'], live: ['xlrmic', 'iface', 'spk', 'stand', 'instr'], dj: ['pc', 'hp', 'spk'] };
  let n = 0;
  for (const [use, opts] of Object.entries(OWN_FOR)) {
    for (let mask = 0; mask < (1 << opts.length); mask++) {
      const owned = new Set(opts.filter((_, i) => mask & (1 << i)));
      if (owned.has('xlrmic') && owned.has('usbmic')) continue; // veiviseren lar deg bare velge én av dem
      for (let lv = 0; lv < 3; lv++) {
        const lines = R.buildPackage(use, lv, owned);
        const F = R.evaluate(lines, { use, owned });
        assert.deepEqual(F.filter(LEVELS_BAD).map(f => f.rule), [], `${use}/${lv} med ${[...owned].join(',')}`);
        // ukjent utstyr skal alltid til kontroll, aldri vises som godkjent
        const unknown = lines.filter(l => l.owned && R.product(l.id).unknown);
        if (unknown.some(l => l.id === 'egen_iface' || l.id === 'egen_spk')) assert.equal(R.status(F), 'kontroller', `${use}/${lv} ${[...owned]}`);
        n++;
      }
    }
  }
  assert.equal(n, 744, `testet ${n} pakker`);
});

test('eget utstyr trekkes fra prisen', () => {
  const none = R.total(R.buildPackage('stream', 1, new Set()));
  const withMic = R.total(R.buildPackage('stream', 1, new Set(['xlrmic'])));
  const withHp = R.total(R.buildPackage('stream', 1, new Set(['hp'])));
  assert.equal(none - withMic, PRODUCTS.dynmic.p);
  assert.equal(none - withHp, PRODUCTS.hp.p);
  const pod = R.buildPackage('pod', 1, new Set(['hp']));
  assert.equal(pod.find(l => l.id === 'hp').q, 1, 'bare én av to hodetelefoner trekkes fra');
});

test('Henrik: streaming, har PC og XLR-mikrofon, budsjett 6 000 kr', () => {
  const owned = new Set(['pc', 'xlrmic']);
  const pr = R.proposals('stream', owned, 6000);
  assert.equal(pr.merged, 1, 'Start og Anbefalt blir like og slås sammen');
  assert.deepEqual(pr.shown.map(p => p.name), ['Anbefalt', 'Pluss']);
  assert.equal(pr.recommended, 1);
  assert.equal(pr.overBudget, false);
  const lines = pr.all[1].lines;
  assert.ok(lines.some(l => l.id === 'iface2') && lines.some(l => l.id === 'xlr3'));
  assert.deepEqual(R.evaluate(lines, { use: 'stream', owned }).map(f => f.rule), ['R5']);
});

test('budsjett under den rimeligste pakken gir aldri en blindvei', () => {
  const pr = R.proposals('live', new Set(), 5000);
  assert.equal(pr.overBudget, true);
  assert.equal(pr.recommended, 0, 'den rimeligste pakken vises likevel');
  assert.equal(pr.shown.length, 3);
  const all = R.proposals('studio', new Set(), null);
  assert.equal(all.shown[all.recommended].name, 'Anbefalt');
  const high = R.proposals('dj', new Set(), 100000);
  assert.equal(high.shown[high.recommended].name, 'Pluss', 'høyt budsjett gir det høyeste nivået, ikke det samme som et lavere');
  const mid = R.proposals('dj', new Set(), 9000);
  assert.equal(mid.shown[mid.recommended].name, 'Anbefalt');
});

test('fjerne en nødvendig del gir varsel, fjerne tilbehør gjør det ikke', () => {
  const ctx = { use: 'stream', owned: new Set(['pc']) };
  const lines = R.buildPackage('stream', 1, ctx.owned);
  assert.deepEqual(R.removalImpact(lines, 'iface2', ctx).map(f => f.rule), ['R1']);
  assert.deepEqual(R.removalImpact(lines, 'xlr3', ctx).map(f => f.rule), ['R2']);
  assert.deepEqual(R.removalImpact(lines, 'pop', ctx), []);
  assert.deepEqual(R.removalImpact(lines, 'hp', ctx), []);
  const removed = R.removeLine(lines, 'iface2');
  const broken = R.chain(removed, ctx).flatMap(r => r.nodes).filter(n => n.status === 'mangler');
  assert.ok(broken.length >= 1 && broken.every(n => n.fix && n.fix.id === 'iface2'), 'koblingsskjemaet viser bruddet og hvordan det fikses');
  assert.equal(R.status(R.evaluate(removed, ctx)), 'feil');
});

test('pakkesjekken fyller inn det som mangler, og stopper', () => {
  const done = R.autoComplete(L({ bcmic: 2 }), { use: 'pod', owned: new Set(['pc']) });
  const bad = R.evaluate(done, { use: 'pod', owned: new Set(['pc']) }).filter(LEVELS_BAD);
  assert.deepEqual(bad.map(f => f.rule), []);
  for (const id of ['iface2', 'xlr3', 'inamp', 'desk']) assert.ok(done.some(l => l.id === id), id);
  assert.equal(done.find(l => l.id === 'inamp').q, 2);
});

test('koblingsskjemaet viser hodetelefonforsterkeren i podkastpakken', () => {
  const lines = R.buildPackage('pod', 0, new Set(['pc']));
  const lytte = R.chain(lines, { use: 'pod', owned: new Set(['pc']) }).find(r => r.label === 'Lytte');
  assert.deepEqual(lytte.nodes.map(n => n.role), ['hub', 'hpamp', 'hp']);
  assert.equal(lytte.nodes[1].status, 'ok');
  const without = R.chain(R.removeLine(lines, 'hpamp'), { use: 'pod', owned: new Set(['pc']) }).find(r => r.label === 'Lytte');
  assert.equal(without.nodes[1].status, 'mangler');
});

test('koblingsskjemaet markerer eget, ukjent utstyr til kontroll til en selger har sjekket det', () => {
  const owned = new Set(['pc', 'xlrmic']);
  const lines = R.buildPackage('stream', 1, owned);
  const nodes = R.chain(lines, { use: 'stream', owned }).flatMap(r => r.nodes);
  assert.equal(nodes.find(n => n.role === 'mic').status, 'kontroller');
  assert.equal(nodes.find(n => n.role === 'pc').status, 'egen');
  const after = R.chain(lines, { use: 'stream', owned, resolved: { R5: 'selger' } }).flatMap(r => r.nodes);
  assert.equal(after.find(n => n.role === 'mic').status, 'egen');
  const noPc = R.chain(R.buildPackage('dj', 0, new Set()), { use: 'dj', owned: new Set() }).flatMap(r => r.nodes);
  assert.equal(noPc.find(n => n.role === 'pc').status, 'ekstern', 'PC vises som ikke med i pakken');
});

test('alternativer fyller samme rolle', () => {
  for (const [k, ids] of Object.entries(ALTERNATIVES)) {
    const cats = new Set(ids.map(id => PRODUCTS[id].cat));
    assert.equal(cats.size, 1, k);
  }
});

test('levering: to virkedager fra lager, fem når noe kommer fra leverandør', () => {
  const thu = new Date(2026, 11, 3); // torsdag 3. desember 2026
  const lager = R.delivery(L({ usbmic: 1 }), thu);
  assert.equal(lager.date.getDate(), 7); // mandag
  const lev = R.delivery(L({ bcmic: 1 }), thu);
  assert.equal(lev.fromSupplier, true);
  assert.equal(lev.date.getDate(), 10); // torsdag uka etter
  assert.equal(R.delivery([own('egen_iface'), ...L({ usbmic: 1 })], thu).fromSupplier, false, 'eget utstyr påvirker ikke leveringen');
});

test('regeloversikten er komplett, og hver regel er testet', () => {
  assert.deepEqual(R.RULES.map(r => r.id), Array.from({ length: 15 }, (_, i) => 'R' + (i + 1)));
  assert.deepEqual([...covered].sort(), R.RULES.map(r => r.id).sort());
});

test('funnene sorteres etter alvor: feil, mangler, kontroll, info', () => {
  const lines = [own('egen_xlrmic'), ...L({ usbmic: 1, bcmic: 1 })];
  const F = R.evaluate(lines, { use: 'stream', owned: new Set(['xlrmic']) });
  const order = { feil: 0, advarsel: 1, kontroller: 2, info: 3 };
  assert.ok(F.length >= 4);
  for (let i = 1; i < F.length; i++) assert.ok(order[F[i - 1].level] <= order[F[i].level], F.map(f => f.level).join(','));
  assert.equal(F[0].level, 'feil');
  assert.equal(F[F.length - 1].level, 'info');
});
