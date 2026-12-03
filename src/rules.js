/* Pakkegeneratoren – regelmotor for pakkesjekken.
 * Rene funksjoner uten nettleser-avhengigheter, slik at de kan testes automatisk (tests/rules.test.js).
 * Prinsipp (jf. kursets veikart): kompatibilitet avgjøres av kontrollerte regler, aldri av gjetting.
 * Det som ikke kan avgjøres (kundens eget utstyr), får status «må kontrolleres» og sendes til en selger.
 */
(function (root) {
  'use strict';
  const D = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : root.PGDATA;
  const { PRODUCTS, USES } = D;

  // Kundens eget utstyr representeres som egne linjer uten pris. «unknown» betyr at vi ikke kjenner modellen.
  const OWNED = {
    egen_xlrmic: { n: 'Din mikrofon (XLR)', kind: 'mic', cat: 'mic', caps: { xlrmic: 1 }, unknown: true },
    egen_usbmic: { n: 'Din USB-mikrofon', kind: 'mic-usb', cat: 'mic', caps: { usbmic: 1, needsPc: 1 } },
    egen_hp: { n: 'Dine hodetelefoner', kind: 'headphones', cat: 'hp', caps: { hp: 1 } },
    egen_iface: { n: 'Ditt lydkort / din mikser', kind: 'interface', cat: 'hub', caps: { hub: 1 }, unknown: true },
    egen_spk: { n: 'Dine høyttalere', kind: 'pa', cat: 'spk', caps: { ownspk: 1 }, unknown: true },
    egen_stand: { n: 'Ditt mikrofonstativ', kind: 'floorstand', cat: 'stand', caps: { stand: 1 } },
  };

  const LEVEL_ORDER = { feil: 0, advarsel: 1, kontroller: 2, info: 3 };

  // Regeloversikt (vises i prototypen under «Slik fungerer anbefalingene» og brukes i spesifikasjonen og testene).
  const RULES = [
    { id: 'R1', level: 'feil', when: 'XLR-mikrofon uten lydkort eller mikser', then: 'Foreslår lydkort, eller mikser på scene' },
    { id: 'R2', level: 'advarsel', when: 'Færre XLR-kabler enn mikrofoner og scenemonitorer', then: 'Foreslår kablene som mangler' },
    { id: 'R3', level: 'feil', when: 'Flere mikrofoner og DI-bokser enn mikrofoninnganger', then: 'Foreslår lydkort eller mikser med flere innganger' },
    { id: 'R4', level: 'advarsel', when: 'Mikrofon som gir lite signal, uten inline-forsterker', then: 'Foreslår inline-forsterker' },
    { id: 'R5', level: 'kontroller', when: 'Kundens egen XLR-mikrofon til streaming eller podkast (modellen er ukjent)', then: 'En selger sjekker om den trenger inline-forsterker' },
    { id: 'R6', level: 'advarsel', when: 'Flere hodetelefoner enn hodetelefonutganger', then: 'Foreslår hodetelefonforsterker' },
    { id: 'R7', level: 'feil', when: 'PA-høyttalere uten mikser eller DJ-kontroller', then: 'Foreslår mikser' },
    { id: 'R8', level: 'advarsel', when: 'Færre signalkabler enn PA-høyttalere', then: 'Foreslår signalkablene som mangler' },
    { id: 'R9', level: 'feil', when: 'Scenemonitorer, men mikseren har ikke monitorutganger', then: 'Foreslår mikser med monitorutganger' },
    { id: 'R10', level: 'advarsel', when: 'Studiomonitorer eller aktive høyttalere uten kabler', then: 'Foreslår kabler' },
    { id: 'R11', level: 'advarsel', when: 'Flere mikrofoner enn stativ og armer', then: 'Foreslår stativ eller arm' },
    { id: 'R12', level: 'info', when: 'Utstyr som kobles til PC, og kunden har ikke sagt at de har PC', then: 'Sier fra at PC ikke er med i pakken' },
    { id: 'R13', level: 'kontroller', when: 'Kundens eget lydkort eller egen mikser (modellen er ukjent)', then: 'En selger sjekker innganger, 48 V og monitorutganger' },
    { id: 'R14', level: 'kontroller', when: 'Kundens egne høyttalere (aktive eller passive er ukjent)', then: 'En selger sjekker om de trenger egen forsterker' },
    { id: 'R15', level: 'advarsel', when: 'DJ-kontroller uten hodetelefoner', then: 'Foreslår DJ-hodetelefoner' },
  ];

  function product(id) { return PRODUCTS[id] || OWNED[id]; }
  function keyOf(line) { return line.id + (line.owned ? '#egen' : ''); }
  function clone(lines) { return lines.map(l => Object.assign({}, l)); }
  function active(lines) { return lines.filter(l => l.q > 0); }
  function count(lines, cap) {
    return active(lines).reduce((s, l) => s + ((product(l.id).caps[cap] || 0) * l.q), 0);
  }
  function linesWith(lines, cap) { return active(lines).filter(l => product(l.id).caps[cap]); }
  function hubs(lines) { return active(lines).filter(l => { const c = product(l.id).caps; return c.iface || c.mixer || c.hub; }); }
  function unknownHub(lines) { return hubs(lines).some(l => product(l.id).unknown); }

  /* ---------- pakkebygging ---------- */
  function fromTemplate(items) { return Object.entries(items).map(([id, q]) => ({ id, q })); }

  function takeOne(lines, pred) {
    const l = lines.find(x => !x.owned && x.q > 0 && pred(product(x.id)));
    if (!l) return false;
    l.q -= 1; return true;
  }

  // Bygg pakke for bruksområde og nivå, trekk fra eget utstyr og fullfør det som da mangler.
  function buildPackage(useKey, levelIx, owned) {
    owned = owned || new Set();
    const use = USES[useKey];
    let lines = fromTemplate(use.levels[levelIx].items);
    if (owned.has('hp') && takeOne(lines, p => p.caps.hp)) lines.push({ id: 'egen_hp', q: 1, owned: true });
    if (owned.has('xlrmic') && takeOne(lines, p => p.caps.xlrmic || p.caps.usbmic)) lines.push({ id: 'egen_xlrmic', q: 1, owned: true });
    else if (owned.has('usbmic') && useKey === 'stream' && takeOne(lines, p => p.caps.xlrmic || p.caps.usbmic)) lines.push({ id: 'egen_usbmic', q: 1, owned: true });
    if (owned.has('iface') && useKey !== 'dj') {
      const h = lines.find(l => !l.owned && (product(l.id).caps.iface || product(l.id).caps.mixer));
      if (h) { h.q = 0; lines.push({ id: 'egen_iface', q: 1, owned: true }); }
    }
    if (owned.has('spk')) {
      let had = false;
      lines.forEach(l => { const c = product(l.id).caps; if (!l.owned && (c.pa || c.mon)) { l.q = 0; had = true; } });
      if (had) lines.push({ id: 'egen_spk', q: 1, owned: true });
    }
    if (owned.has('stand') && takeOne(lines, p => p.caps.stand)) lines.push({ id: 'egen_stand', q: 1, owned: true });
    lines = lines.filter(l => l.q > 0);
    return autoComplete(lines, { use: useKey, owned });
  }

  /* ---------- reglene ---------- */
  // Hver regel har en ID (R1–R15) som brukes i spesifikasjonen, testene og verifikasjonsnotatet.
  function evaluate(lines, ctx) {
    ctx = ctx || {}; const use = ctx.use; const owned = ctx.owned || new Set(); const resolved = ctx.resolved || {};
    const F = [];
    const add = (f) => { if (resolved[f.rule]) f.resolved = resolved[f.rule]; F.push(f); };
    const live = use === 'live';
    const xlrMics = count(lines, 'xlrmic'), usbMics = count(lines, 'usbmic');
    const micHub = hubs(lines).length > 0;
    const unk = unknownHub(lines);
    const micIds = linesWith(lines, 'xlrmic').map(keyOf);

    // R1 – XLR-mikrofon krever lydkort eller mikser
    if (xlrMics > 0 && !micHub) add({ rule: 'R1', level: 'feil', items: micIds,
      title: live ? 'Mikrofonene mangler mikser' : 'Mikrofonen mangler lydkort',
      text: live ? 'Mikrofoner kobles til en mikser, som sender lyden videre til høyttalerne.'
                 : 'En XLR-mikrofon kan ikke kobles rett i PC-en. Lydkortet gjør om signalet til noe PC-en forstår.',
      fix: { type: 'add', id: live ? 'mix6' : 'iface2', q: 1 } });

    // R2 – én XLR-kabel per mikrofon og scenemonitor
    const needCab = xlrMics + count(lines, 'smon'), haveCab = count(lines, 'xlr');
    if (needCab > haveCab) add({ rule: 'R2', level: 'advarsel', items: micIds,
      title: needCab - haveCab === 1 ? 'Mangler én XLR-kabel' : `Mangler ${needCab - haveCab} XLR-kabler`,
      text: `${needCab} ${count(lines, 'smon') ? 'mikrofoner og monitorer' : (needCab === 1 ? 'mikrofon' : 'mikrofoner')} trenger hver sin XLR-kabel, men pakken har ${haveCab}. Kabelen følger ikke med mikrofonen.`,
      fix: { type: 'add', id: live ? 'xlr6' : 'xlr3', q: needCab - haveCab } });

    // R3 – nok mikrofoninnganger (DI-bokser bruker også en mikrofoninngang på mikseren)
    if (micHub && !unk) {
      const inputs = count(lines, 'in'), di = count(lines, 'di'), need = xlrMics + di;
      if (need > inputs) {
        const bigger = live ? 'mix12' : (use === 'pod' ? 'podmix' : 'iface4');
        const from = hubs(lines)[0];
        add({ rule: 'R3', level: 'feil', items: [keyOf(from)], title: 'For få mikrofoninnganger',
          text: di ? `${xlrMics} ${xlrMics === 1 ? 'mikrofon' : 'mikrofoner'} og ${di} ${di === 1 ? 'DI-boks' : 'DI-bokser'} trenger ${need} innganger, men ${live ? 'mikseren' : 'lydkortet'} har bare ${inputs}.`
                   : `${xlrMics} mikrofoner, men ${live ? 'mikseren' : 'lydkortet'} har bare ${inputs} mikrofoninnganger.`,
          fix: product(bigger).caps.in >= need && keyOf(from) !== bigger ? { type: 'swap', from: keyOf(from), id: bigger } : null });
      }
    }

    // R4 – mikrofon med lav utgang trenger inline-forsterker
    if (count(lines, 'lowgain') > count(lines, 'inamp')) add({ rule: 'R4', level: 'advarsel', items: linesWith(lines, 'lowgain').map(keyOf),
      title: 'Mikrofonen trenger mer signal',
      text: 'Kringkastingsmikrofonen gir svært lite signal. Uten inline-forsterker blir lyden svak, og du må skru lydkortet så høyt at det suser.',
      fix: { type: 'add', id: 'inamp', q: count(lines, 'lowgain') - count(lines, 'inamp') } });

    // R5 – kundens egen XLR-mikrofon: modellen er ukjent
    if (linesWith(lines, 'xlrmic').some(l => l.owned) && (use === 'stream' || use === 'pod') && count(lines, 'inamp') === 0)
      add({ rule: 'R5', level: 'kontroller', items: ['egen_xlrmic#egen'], title: 'Mikrofonen din må kontrolleres',
        text: 'Noen mikrofoner, særlig kringkastingsmikrofoner, gir så lite signal at de trenger en inline-forsterker. Vi vet ikke hvilken modell du har.',
        fix: { type: 'add', id: 'inamp', q: 1, optional: true }, escalate: true });

    // R6 – nok hodetelefonutganger
    if (!live && !unk && (micHub || count(lines, 'djctrl'))) {
      const hp = count(lines, 'hp'), outs = count(lines, 'hpout');
      if (outs > 0 && hp > outs) add({ rule: 'R6', level: 'advarsel', items: linesWith(lines, 'hp').map(keyOf),
        title: 'For få hodetelefonutganger',
        text: `${hp} hodetelefoner, men bare ${outs} ${outs === 1 ? 'utgang' : 'utganger'} å koble dem i. Alle deltakerne må høre seg selv.`,
        fix: { type: 'add', id: 'hpamp', q: 1 } });
    }

    // R7 – høyttalere trenger en lydkilde (mikser, kontroller eller lydkort)
    const pa = count(lines, 'pa');
    const hasSource = count(lines, 'mixer') + count(lines, 'djctrl') + count(lines, 'iface') + count(lines, 'hub') > 0;
    if ((pa > 0 || (count(lines, 'ownspk') && live)) && !hasSource) add({ rule: 'R7', level: 'feil', items: linesWith(lines, 'pa').map(keyOf),
      title: 'Høyttalerne mangler lydkilde', text: 'PA-høyttalerne trenger en mikser eller DJ-kontroller som sender lyd til dem.',
      fix: { type: 'add', id: 'mix6', q: 1 } });

    // R8 – én signalkabel per PA-høyttaler
    if (pa > 0 && count(lines, 'sig') < pa) {
      const dj = use === 'dj', miss = pa - count(lines, 'sig');
      add({ rule: 'R8', level: 'advarsel', items: linesWith(lines, 'pa').map(keyOf),
        title: miss === 1 ? 'Mangler én signalkabel' : `Mangler ${miss} signalkabler`,
        text: `${pa} høyttalere, men bare ${count(lines, 'sig')} signalkabler. Strømkabelen følger med høyttaleren, signalkabelen gjør ikke.`,
        fix: { type: 'add', id: dj ? 'moncab' : 'spkcab', q: dj ? Math.ceil(miss / 2) : miss } });
    }

    // R9 – scenemonitorer krever monitorutganger på mikseren
    if (count(lines, 'smon') > 0 && count(lines, 'aux') === 0 && !unk) {
      const from = linesWith(lines, 'mixer')[0];
      add({ rule: 'R9', level: 'feil', items: linesWith(lines, 'smon').map(keyOf), title: 'Scenemonitorene trenger monitorutganger',
        text: 'Mikseren må ha egne utganger til scenemonitorene, ellers hører bandet det samme som publikum.',
        fix: from ? { type: 'swap', from: keyOf(from), id: 'mix12' } : { type: 'add', id: 'mix12', q: 1 } });
    }

    // R10 – studiomonitorer og aktive høyttalere trenger kabler
    if (count(lines, 'mon') > 0 && count(lines, 'linecab') === 0) add({ rule: 'R10', level: 'advarsel', items: linesWith(lines, 'mon').map(keyOf),
      title: 'Høyttalerne mangler kabler', text: 'Høyttalerne må kobles til lydkortet eller kontrolleren. Kablene følger ikke med høyttalerne.',
      fix: { type: 'add', id: use === 'dj' ? 'rcacab' : 'moncab', q: 1 } });

    // R11 – hver mikrofon trenger stativ
    const mics = xlrMics + usbMics, stands = count(lines, 'stand');
    if (mics > stands) add({ rule: 'R11', level: 'advarsel', items: micIds,
      title: mics - stands === 1 ? 'Én mikrofon mangler stativ' : `${mics - stands} mikrofoner mangler stativ`,
      text: 'Uten stativ eller arm må mikrofonen holdes i hånda, og det gir ujevn lyd og bankelyder.',
      fix: { type: 'add', id: { stream: 'arm', pod: 'desk', studio: 'micst', live: 'micst' }[use] || 'micst', q: mics - stands } });

    // R12 – utstyr som krever PC
    if (count(lines, 'needsPc') > 0 && !owned.has('pc')) add({ rule: 'R12', level: 'info', items: [],
      title: 'Krever PC eller Mac', text: 'Lydkort, USB-mikrofoner og DJ-kontrollere kobles til en PC eller Mac med USB. Den er ikke med i pakken.' });

    // R13 – kundens eget lydkort eller mikser: modellen er ukjent
    if (unk) add({ rule: 'R13', level: 'kontroller', items: ['egen_iface#egen'], title: 'Lydkortet eller mikseren din må kontrolleres',
      text: `Det må ha minst ${Math.max(1, xlrMics + count(lines, 'di'))} mikrofoninnganger${count(lines, 'phantom_need') ? ' og fantommating (48 V)' : ''}${count(lines, 'smon') ? ' og monitorutganger' : ''}. Vi kan ikke se hvilken modell du har.`,
      escalate: true });

    // R14 – kundens egne høyttalere: aktive eller passive?
    if (count(lines, 'ownspk') > 0) add({ rule: 'R14', level: 'kontroller', items: ['egen_spk#egen'], title: 'Høyttalerne dine må kontrolleres',
      text: 'Er de passive, trenger de en egen forsterker. Er de aktive, trenger de bare strøm og signalkabel.', escalate: true });

    // R15 – DJ trenger hodetelefoner for å forhåndslytte
    if (count(lines, 'djctrl') > 0 && count(lines, 'hp') === 0) add({ rule: 'R15', level: 'advarsel', items: linesWith(lines, 'djctrl').map(keyOf),
      title: 'DJ-kontrolleren trenger hodetelefoner', text: 'Du trenger hodetelefoner for å lytte på neste låt før publikum hører den.',
      fix: { type: 'add', id: 'djhp', q: 1 } });

    return F.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
  }

  function status(findings) {
    const open = findings.filter(f => !f.resolved);
    if (open.some(f => f.level === 'feil')) return 'feil';
    if (open.some(f => f.level === 'advarsel')) return 'advarsel';
    if (open.some(f => f.level === 'kontroller')) return 'kontroller';
    return 'ok';
  }

  /* ---------- endringer ---------- */
  function applyFix(lines, fix, mark) {
    const L = clone(lines);
    if (!fix) return L;
    if (fix.type === 'swap') {
      const i = L.findIndex(l => keyOf(l) === fix.from);
      if (i >= 0) L[i] = Object.assign({}, L[i], { id: fix.id, owned: false, q: 1 }, mark || {});
      else L.push(Object.assign({ id: fix.id, q: 1 }, mark || {}));
    } else {
      const l = L.find(x => x.id === fix.id && !x.owned);
      if (l) { l.q += fix.q || 1; Object.assign(l, mark || {}); }
      else L.push(Object.assign({ id: fix.id, q: fix.q || 1 }, mark || {}));
    }
    return L;
  }

  // Fullfører en pakke ved å bruke reparasjonene til feil og advarsler (brukes når eget utstyr trekkes fra).
  function autoComplete(lines, ctx) {
    let L = clone(lines);
    for (let i = 0; i < 8; i++) {
      const f = evaluate(L, ctx).find(x => (x.level === 'feil' || x.level === 'advarsel') && x.fix && !x.fix.optional);
      if (!f) break;
      L = applyFix(L, f.fix, { auto: f.title });
    }
    return L;
  }

  function removeLine(lines, key) { return clone(lines).filter(l => keyOf(l) !== key); }
  function setQty(lines, key, q) { return clone(lines).map(l => keyOf(l) === key ? Object.assign(l, { q: Math.max(0, q) }) : l).filter(l => l.q > 0); }

  // Hva skjer hvis linjen fjernes? Returnerer nye feil og advarsler (brukes til å bekrefte fjerning og merke «nødvendig»).
  function removalImpact(lines, key, ctx) {
    const before = evaluate(lines, ctx).filter(f => f.level === 'feil' || f.level === 'advarsel');
    const after = evaluate(removeLine(lines, key), ctx).filter(f => f.level === 'feil' || f.level === 'advarsel');
    const sig = f => f.rule + ':' + f.title;
    const old = new Set(before.map(sig));
    return after.filter(f => !old.has(sig(f)));
  }

  /* ---------- pris, levering, nivåer ---------- */
  function total(lines) { return active(lines).reduce((s, l) => s + (l.owned ? 0 : product(l.id).p * l.q), 0); }
  function itemCount(lines) { return active(lines).filter(l => !l.owned).reduce((s, l) => s + l.q, 0); }
  function addWorkdays(date, n) { const d = new Date(date); let k = 0; while (k < n) { d.setDate(d.getDate() + 1); if (d.getDay() % 6 !== 0) k++; } return d; }
  function delivery(lines, today) {
    const fromSupplier = active(lines).some(l => !l.owned && product(l.id).s === 'lev');
    return { fromSupplier, date: addWorkdays(today || new Date(), fromSupplier ? 5 : 2) };
  }
  function signature(lines) { return active(lines).map(l => keyOf(l) + 'x' + l.q).sort().join('|'); }

  // Forslag: tre nivåer, ett anbefalt. Like nivåer (etter at eget utstyr er trukket fra) slås sammen.
  function proposals(useKey, owned, budget) {
    const use = USES[useKey];
    const all = use.levels.map((lv, i) => { const lines = buildPackage(useKey, i, owned); return { i, name: lv.n, d: lv.d, key: lv.key, lines, total: total(lines) }; });
    const shown = all.filter((p, k) => !(k < all.length - 1 && signature(p.lines) === signature(all[k + 1].lines)));
    let rec;
    if (budget == null) rec = shown.find(p => p.name === 'Anbefalt') || shown[Math.min(1, shown.length - 1)];
    else rec = shown.filter(p => p.total <= budget).pop() || null;
    return { all, shown, recommended: rec ? rec.i : shown[0].i, overBudget: budget != null && !rec, merged: all.length - shown.length };
  }

  // Hva får du mer på dette nivået enn på nivået under? (testfunn og jury: forklar forskjellene)
  function lc(n) { return n.length > 1 && n[1] === n[1].toLowerCase() ? n[0].toLowerCase() + n.slice(1) : n; }
  function levelDiff(prevLines, lines) {
    const prev = active(prevLines).filter(l => !l.owned), cur = active(lines).filter(l => !l.owned);
    const out = [];
    cur.forEach(l => {
      if (prev.some(p => p.id === l.id)) { const pq = prev.find(p => p.id === l.id).q; if (l.q > pq) out.push(`${l.q - pq} × ${lc(product(l.id).n)} til`); return; }
      const p = product(l.id);
      const swapCats = ['mic', 'hub', 'hp', 'stand', 'spk'];
      const replaced = swapCats.includes(p.cat) && prev.find(x => product(x.id).cat === p.cat && !cur.some(c => c.id === x.id));
      out.push(replaced ? `${p.n} i stedet for ${lc(product(replaced.id).n)}` : p.n);
    });
    return out;
  }

  /* ---------- koblingsskjema ---------- */
  // Viser hvordan delene kobles sammen. Samme regler som pakkesjekken: det som mangler, vises som brudd.
  function chain(lines, ctx) {
    const use = ctx.use, owned = ctx.owned || new Set(), resolved = ctx.resolved || {};
    const first = cap => active(lines).find(l => product(l.id).caps[cap]);
    const node = (role, label, line, o) => {
      o = o || {};
      if (o.external) return { role, label, name: o.name, kind: o.kind, status: o.ok ? 'egen' : 'ekstern' };
      if (!line) return { role, label, name: o.missingName || label, kind: o.kind, status: o.required ? 'mangler' : 'valgfri', fix: o.fix, rule: o.rule };
      const p = product(line.id);
      let st = line.owned ? 'egen' : 'ok';
      if (line.owned && p.unknown && o.checkRule && !resolved[o.checkRule]) st = 'kontroller';
      return { role, label, name: p.n, kind: p.kind, status: st, q: line.q, key: keyOf(line), rule: o.checkRule };
    };
    const pc = node('pc', 'PC/Mac', null, { external: true, ok: owned.has('pc'), name: owned.has('pc') ? 'Din PC/Mac' : 'PC/Mac (ikke i pakken)', kind: 'laptop' });
    const mic = first('xlrmic') || first('usbmic');
    const isUsb = mic && product(mic.id).caps.usbmic;
    const hub = hubs(lines)[0];
    const micCount = count(lines, 'xlrmic') + count(lines, 'usbmic');
    const hp = first('hp');
    const rows = [];
    const ownedMicCheck = mic && mic.owned && product(mic.id).unknown && (use === 'stream' || use === 'pod') ? 'R5' : null;
    const micNode = mic ? Object.assign(node('mic', micCount > 1 ? 'Mikrofoner' : 'Mikrofon', mic, { checkRule: ownedMicCheck }), { q: micCount }) : node('mic', 'Mikrofon', null, { kind: 'mic' });
    const xlrNode = node('xlr', 'XLR-kabel', first('xlr'), { required: true, kind: 'cable-xlr', fix: { type: 'add', id: use === 'live' ? 'xlr6' : 'xlr3', q: Math.max(1, count(lines, 'xlrmic')) }, rule: 'R2', missingName: 'XLR-kabel mangler' });
    if (first('xlr') && count(lines, 'xlr') < count(lines, 'xlrmic')) { xlrNode.status = 'mangler'; xlrNode.fix = { type: 'add', id: use === 'live' ? 'xlr6' : 'xlr3', q: count(lines, 'xlrmic') - count(lines, 'xlr') }; xlrNode.name = `${count(lines, 'xlr')} av ${count(lines, 'xlrmic')} kabler`; }
    xlrNode.q = count(lines, 'xlr') || undefined;
    const hubNode = (label, fixId) => node('hub', label, hub, { required: true, kind: use === 'live' ? 'mixer' : 'interface', fix: { type: 'add', id: fixId, q: 1 }, rule: 'R1', checkRule: 'R13', missingName: label + ' mangler' });
    const inamp = first('inamp');
    const inampNode = () => {
      if (inamp) return node('inamp', 'Inline-forsterker', inamp);
      if (count(lines, 'lowgain')) return node('inamp', 'Inline-forsterker', null, { required: true, kind: 'inline', fix: { type: 'add', id: 'inamp', q: 1 }, rule: 'R4', missingName: 'Inline-forsterker mangler' });
      if (ownedMicCheck && !resolved.R5) return { role: 'inamp', label: 'Inline-forsterker', name: 'Kanskje nødvendig', kind: 'inline', status: 'kontroller', fix: { type: 'add', id: 'inamp', q: 1 }, rule: 'R5' };
      return null;
    };
    const hpNode = node('hp', count(lines, 'hp') > 1 ? 'Hodetelefoner' : 'Hodetelefoner', hp, { kind: 'headphones' });
    if (hp) hpNode.q = count(lines, 'hp');

    if (use === 'stream') {
      if (isUsb) { rows.push({ label: 'Opptak', nodes: [micNode, pc] }); rows.push({ label: 'Lytte', nodes: [pc, hpNode] }); }
      else {
        rows.push({ label: 'Opptak', nodes: [micNode, inampNode(), xlrNode, hubNode('Lydkort', 'iface2'), pc].filter(Boolean) });
        rows.push({ label: 'Lytte', nodes: [hubNode('Lydkort', 'iface2'), hpNode] });
      }
    } else if (use === 'pod') {
      rows.push({ label: 'Opptak', nodes: [micNode, inampNode(), xlrNode, hubNode('Lydkort', 'iface2'), pc].filter(Boolean) });
      const amp = active(lines).find(l => product(l.id).kind === 'hpamp');
      const needAmp = count(lines, 'hp') > count(lines, 'hpout') && !unknownHub(lines);
      const ampNode = amp ? node('hpamp', 'Hodetelefonforsterker', amp) : (needAmp ? node('hpamp', 'Hodetelefonforsterker', null, { required: true, kind: 'hpamp', fix: { type: 'add', id: 'hpamp', q: 1 }, rule: 'R6', missingName: 'Mangler utganger' }) : null);
      rows.push({ label: 'Lytte', nodes: [hubNode('Lydkort', 'iface2'), ampNode, hpNode].filter(Boolean) });
    } else if (use === 'studio') {
      rows.push({ label: 'Sang', nodes: [micNode, xlrNode, hubNode('Lydkort', 'iface2'), pc] });
      if (first('jack')) rows.push({ label: 'Instrument', nodes: [node('instr', 'Gitar', null, { external: true, ok: owned.has('instr'), name: owned.has('instr') ? 'Ditt instrument' : 'Ditt instrument', kind: 'guitar' }), node('jack', 'Instrumentkabel', first('jack')), hubNode('Lydkort', 'iface2')] });
      if (first('mon') || first('ownspk')) rows.push({ label: 'Monitorer', nodes: [hubNode('Lydkort', 'iface2'), node('linecab', 'Kabler', first('linecab'), { required: true, kind: 'cable-jack', fix: { type: 'add', id: 'moncab', q: 1 }, rule: 'R10', missingName: 'Kabler mangler' }), node('mon', 'Studiomonitorer', first('mon') || first('ownspk'), { checkRule: 'R14' })] });
      rows.push({ label: 'Lytte', nodes: [hubNode('Lydkort', 'iface2'), hpNode] });
    } else if (use === 'live') {
      const paLine = first('pa') || first('ownspk');
      const paNode = node('pa', 'PA-høyttalere', paLine, { checkRule: 'R14', kind: 'pa' });
      if (paLine && !paLine.owned) paNode.q = count(lines, 'pa');
      const sigNode = node('sig', 'Signalkabler', first('sig'), { required: !!count(lines, 'pa'), kind: 'cable-xlr', fix: { type: 'add', id: 'spkcab', q: Math.max(1, count(lines, 'pa')) }, rule: 'R8', missingName: 'Signalkabler mangler' });
      if (first('sig')) { sigNode.q = count(lines, 'sig'); if (count(lines, 'sig') < count(lines, 'pa')) { sigNode.status = 'mangler'; sigNode.fix = { type: 'add', id: 'spkcab', q: count(lines, 'pa') - count(lines, 'sig') }; sigNode.name = `${count(lines, 'sig')} av ${count(lines, 'pa')} kabler`; } }
      rows.push({ label: 'Til publikum', nodes: [micNode, xlrNode, hubNode('Mikser', 'mix6'), sigNode, paNode] });
      if (first('di')) rows.push({ label: 'Instrumenter', nodes: [node('instr', 'Instrument', null, { external: true, ok: owned.has('instr'), name: 'Gitar, bass eller keyboard', kind: 'guitar' }), Object.assign(node('di', 'DI-boks', first('di')), { q: count(lines, 'di') }), hubNode('Mikser', 'mix6')] });
      if (first('smon')) {
        const aux = count(lines, 'aux') > 0 || unknownHub(lines);
        rows.push({ label: 'Scenen', nodes: [aux ? hubNode('Mikser', 'mix6') : { role: 'hub', label: 'Mikser', name: 'Mangler monitorutganger', kind: 'mixer', status: 'mangler', fix: { type: 'swap', from: hub ? keyOf(hub) : '', id: 'mix12' }, rule: 'R9' }, Object.assign(node('smon', 'Scenemonitorer', first('smon')), { q: count(lines, 'smon') })] });
      }
      if (first('sub')) rows.push({ label: 'Bass', nodes: [paNode, node('sub', 'Subwoofer', first('sub'))] });
    } else if (use === 'dj') {
      const out = first('pa') || first('mon') || first('ownspk');
      const outNode = node('spk', 'Høyttalere', out, { checkRule: 'R14', kind: 'monitor' });
      if (out && product(out.id).caps.pa) outNode.q = count(lines, 'pa');
      const cab = node('linecab', 'Lydkabel', first('sig') || first('linecab'), { required: !!out, kind: 'cable-jack', fix: { type: 'add', id: 'rcacab', q: 1 }, rule: 'R10', missingName: 'Lydkabel mangler' });
      const dj = node('dj', 'DJ-kontroller', first('djctrl'), { required: true, kind: 'dj', fix: { type: 'add', id: 'djctrl', q: 1 }, missingName: 'Kontroller mangler' });
      rows.push({ label: 'Musikk', nodes: [pc, dj, cab, outNode] });
      rows.push({ label: 'Forhåndslytt', nodes: [dj, hp ? hpNode : node('hp', 'Hodetelefoner', null, { required: true, kind: 'headphones', fix: { type: 'add', id: 'djhp', q: 1 }, rule: 'R15', missingName: 'Hodetelefoner mangler' })] });
    }
    return rows;
  }

  const api = { RULES, OWNED, product, keyOf, buildPackage, evaluate, status, applyFix, autoComplete, removeLine, setQty, removalImpact,
    total, itemCount, delivery, proposals, levelDiff, chain, lc, count, signature, fromTemplate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PG = api;
})(this);
