/* Pakkegeneratoren – grensesnittet (ren JavaScript, ingen rammeverk).
 * All logikk for kompatibilitet ligger i rules.js. Denne filen viser sidene og håndterer klikk.
 * Ingenting sendes. Forespørsler, bestillinger og e-poster lagres i nettleseren (localStorage),
 * slik at kundevisningen og selgervisningen kan vises i hver sin fane.
 *
 * Slik er filen bygd opp:
 *   hjelpere, tilstand og lagring      felles funksjoner og dataene som lagres
 *   forsiden, veiviseren, forslag       kundens vei fram til en pakke
 *   pakkesiden                          koblingsskjema, pakkesjekk og deler
 *   send til selger, kassen             forespørsel og bestilling
 *   selgerens arbeidsliste og saker     forespørsler, tilbud og bestillinger hos selgeren
 *   kundens svar på tilbudet            godta, be om endringer eller avslå
 *   demo-innboks, om anbefalingene      e-postene kunden får, og forklaringen av reglene
 *   eksempeldata, ruter, render         startdata og hvilken side som vises
 *   handlinger                          alt som skjer ved klikk (data-act="…" i HTML-en)
 */
(function () {
  'use strict';
  const { PRODUCTS, ALTERNATIVES, USES, OWN, EXP, GLOSS } = window.PGDATA;
  const R = window.PG;
  const icon = window.PGICONS.icon;
  // Produktbilde der det er plass (fra products.js), ellers strekikonet.
  const photo = (kind, size) => (window.EvenstadProducts && window.EvenstadProducts.photo(kind, size)) || icon(kind, size);
  const $ = (s, el) => (el || document).querySelector(s);
  const app = $('#app');

  /* ---------- hjelpere ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KR = new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK', maximumFractionDigits: 0 });
  const kr = n => KR.format(Math.round(n)); // «3 286 kr» med hardt mellomrom, så beløpet ikke deles over to linjer
  const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + kr(Math.abs(n));
  const DATE = new Intl.DateTimeFormat('nb-NO', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateText = d => DATE.format(d); // «fredag 4. desember»
  const lc = R.lc;
  const short = n => n.replace(/\s*\(.*?\)/, '');
  const USE_FOR = { stream: 'Twitch, YouTube, Discord og spill', pod: 'Samtaler, intervjuer og lydbøker', studio: 'Sang, gitar, keyboard og egne låter', live: 'Band, kor, taler, quiz og fest', dj: 'Øve hjemme, fest og arrangement' };
  const ico = (kind, size, cls) => `<span class="ico${cls ? ' ' + cls : ''}">${icon(kind, size)}</span>`;
  const P = id => R.product(id);
  const plural = (n, one, many) => n === 1 ? one : many;
  const ago = d => {
    const m = Math.round((Date.now() - d) / 60000);
    if (m < 1) return 'nå nettopp';
    if (m < 60) return `for ${m} min siden`;
    const h = Math.round(m / 60);
    if (h < 24) return `for ${h} ${plural(h, 'time', 'timer')} siden`;
    const days = Math.round(h / 24);
    return days === 1 ? 'i går' : `for ${days} dager siden`;
  };

  /* ---------- tilstand ---------- */
  const OWN_FOR = {
    stream: ['pc', 'hp', 'xlrmic', 'usbmic', 'iface', 'stand'], pod: ['pc', 'hp', 'xlrmic', 'iface', 'stand'],
    studio: ['pc', 'hp', 'xlrmic', 'iface', 'spk', 'stand', 'instr'], live: ['xlrmic', 'iface', 'spk', 'stand', 'instr'], dj: ['pc', 'hp', 'spk'],
  };
  const S = {
    use: null, exp: null, owned: new Set(), notes: {}, budget: null, level: null, lines: [], resolved: {},
    open: null, remembered: new Set(), other: false, events: [], orderId: null, requests: [], orders: [], mails: [], lastRoute: '',
  };
  const ctx = () => ({ use: S.use, owned: S.owned, resolved: S.resolved });

  /* ---------- lagring i nettleseren ----------
   * Forespørsler, bestillinger og e-poster lagres i nettleserens localStorage, slik at kunde og selger kan være åpne i
   * hver sin fane og se det samme. Ingenting sendes til noen server. Kundens pågående pakke lagres per fane (sessionStorage). */
  const STORE = 'pakkegeneratoren-demo-v2', SESSION = 'pakkegeneratoren-okt-v1';
  const SHARED = ['requests', 'orders', 'mails'];
  const SESS = ['use', 'exp', 'owned', 'notes', 'budget', 'level', 'lines', 'resolved', 'remembered', 'draft', 'orderId', 'other', 'fromRequest', 'staff'];
  const enc = o => JSON.stringify(o, (k, v) => v instanceof Set ? { $set: [...v] } : v);
  const dec = t => JSON.parse(t, (k, v) => v && typeof v === 'object' && Array.isArray(v.$set) ? new Set(v.$set)
    : (typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(v) ? new Date(v) : v));
  const pick = (o, keys) => keys.reduce((r, k) => { r[k] = o[k]; return r; }, {});
  function store(kind) { try { return kind === 'session' ? window.sessionStorage : window.localStorage; } catch (e) { return null; } }
  function saveAll() {
    try { const l = store(); if (l) l.setItem(STORE, enc(pick(S, SHARED))); } catch (e) { /* lagring er en bonus i demoen */ }
    try { const ss = store('session'); if (ss) ss.setItem(SESSION, enc(pick(S, SESS))); } catch (e) { /* som over */ }
  }
  function loadShared() { try { const l = store(), v = l && l.getItem(STORE); if (v) { Object.assign(S, dec(v)); return true; } } catch (e) { /* ny demo */ } return false; }
  function loadSession() { try { const ss = store('session'), v = ss && ss.getItem(SESSION); if (v) Object.assign(S, dec(v)); } catch (e) { /* ny økt */ } }
  function resetDemo() {
    try { store().removeItem(STORE); store('session').removeItem(SESSION); } catch (e) { /* ingenting å slette */ }
    Object.assign(S, { use: null, exp: null, owned: new Set(), notes: {}, budget: null, level: null, lines: [], resolved: {}, remembered: new Set(), draft: null, orderId: null, other: false, fromRequest: null, offerPanel: null });
    S.requests = seed(); S.orders = seedOrders(); S.mails = seedMails();
  }
  function mail(type, to, ref, extra) {
    S.mails.unshift(Object.assign({ id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type, to, ref, at: new Date(), read: false }, extra || {}));
  }

  /* ---------- målepunkter (GA4-hendelser) ---------- */
  window.dataLayer = window.dataLayer || [];
  function track(name, params) {
    params = params || {};
    S.events.push({ name, params, t: new Date() });
    window.dataLayer.push(Object.assign({ event: name }, params));
  }

  /* ---------- ordliste ---------- */
  const GL_KEYS = Object.keys(GLOSS).sort((a, b) => b.length - a.length);
  function gl(text) {
    let out = esc(text); const tokens = [];
    GL_KEYS.forEach(k => {
      const caseSensitive = k === k.toUpperCase();
      const re = new RegExp(`(^|[^\\p{L}])(${k}\\p{L}*)`, caseSensitive ? 'u' : 'iu');
      out = out.replace(re, (m, pre, word) => { tokens.push(`<button type="button" class="gl" data-act="gloss" data-term="${esc(k)}" aria-expanded="false">${word}</button>`); return pre + '\u0000' + (tokens.length - 1) + '\u0000'; });
    });
    return out.replace(/\u0000(\d+)\u0000/g, (m, i) => tokens[+i]);
  }

  /* ---------- felles byggeklosser ---------- */
  const STATUS = {
    ok: { t: 'Alt henger sammen', led: 'ok' },
    kontroller: { t: 'Må kontrolleres av en selger', led: 'warn' },
    advarsel: { t: 'Pakken mangler noe', led: 'warn' },
    feil: { t: 'Pakken kan ikke kobles sammen', led: 'bad' },
  };
  const NODE_SR = { ok: 'sjekket', egen: 'ditt eget', mangler: 'mangler', kontroller: 'må kontrolleres', ekstern: 'ikke med i pakken' };
  function led(kind) { return `<span class="led led-${kind}" aria-hidden="true"></span>`; }

  function chainHTML(rows, opts) {
    opts = opts || {};
    return `<div class="chain${opts.demo ? ' chain-demo' : ''}">${rows.map((r, ri) => `
      <div class="ch-row"><span class="ch-label">${esc(r.label)}</span>
        <ol class="ch-nodes">${r.nodes.map((n, i) => {
          const prev = r.nodes[i - 1];
          const broken = prev && (prev.status === 'mangler' || n.status === 'mangler');

          const st = n.status;
          const fix = (st === 'mangler' || st === 'kontroller') && n.fix && !opts.readonly
            ? `<button type="button" class="btn tiny ${st === 'mangler' ? 'danger' : 'ghost'}" data-act="fix" data-fix='${esc(JSON.stringify(n.fix))}' data-fid="chfix-${ri}-${i}" aria-label="Legg til ${kr(P(n.fix.id).p * (n.fix.q || 1))}: ${esc(lc(short(P(n.fix.id).n)))}"><span>Legg til</span> <small>${kr(P(n.fix.id).p * (n.fix.q || 1))}</small></button>` : '';
          return `<li class="ch-node st-${st}${i ? ' has-in' : ''}${broken ? ' in-broken' : ''}" style="--i:${(ri * 5) + i}">
            <span class="ch-ill">${icon(n.kind || (n.key ? P(n.key.split('#')[0]).kind : 'interface'), 34)}${led(st === 'ok' || st === 'egen' ? 'ok' : st === 'kontroller' ? 'warn' : st === 'mangler' ? 'bad' : 'off')}</span>
            <span class="ch-name">${esc(n.label)}${n.q > 1 ? ` <span class="ch-q">× ${n.q}</span>` : ''}</span>
            <span class="ch-sub">${esc(st === 'egen' && n.status === 'egen' && n.name && !/^Din|^Ditt|^Dine/.test(n.name) ? 'Din: ' + lc(n.name) : n.name)}</span>
            <span class="sr-only">, ${NODE_SR[st] || ''}</span>${fix}</li>`;
        }).join('')}</ol></div>`).join('')}</div>`;
  }

  function progress(step) {
    const names = ['Bruk', 'Erfaring', 'Utstyr du har', 'Budsjett'];
    return `<ol class="progress" aria-label="Steg ${step} av 4">${names.map((n, i) => `<li class="${i + 1 < step ? 'done' : ''}${i + 1 === step ? ' now' : ''}" ${i + 1 === step ? 'aria-current="step"' : ''}>${i + 1 < step ? `<a href="#/veiviser/${i + 1}">${n}</a>` : `<span>${n}</span>`}</li>`).join('')}</ol>`;
  }

  /* ---------- forsiden ---------- */
  function home() {
    track('view_promotion', { promotion_name: 'pakkegenerator', creative_slot: 'forside' });
    const demoOwned = new Set(['pc']);
    const demoLines = R.buildPackage('stream', 1, demoOwned);
    const demo = R.chain(demoLines, { use: 'stream', owned: demoOwned });
    return `
    <section class="hero bleed">
      <div class="hero-in">
        <div class="hero-text">
          <p class="hero-kicker">Kontrollert mot 15 faste regler</p>
          <h1 tabindex="-1">Lydutstyr som passer sammen fra første dag</h1>
          <p class="lead">Svar på fire spørsmål, så setter vi sammen en komplett pakke. Du ser hvordan alt kobles, og pakken sier fra hvis noe mangler.</p>
          <p class="hero-cta"><a class="btn light big" href="#/veiviser/1" data-act="start">Sett sammen pakken din</a></p>
          <p class="hero-alt">Tar rundt to minutter. Vil du heller snakke med noen, kan du <a href="#/sporsmal" data-act="ask-other">spørre en selger direkte</a>.</p>
        </div>
        <figure class="hero-demo">
          ${stageHTML(demoLines).replace('lv-stage', 'lv-stage hd-stage')}
          <p class="hero-demo-h"><span>Streaming, Anbefalt</span><span class="hd-price">${kr(R.total(demoLines))}</span></p>
          <p class="pk-status st-ok hd-st">${led('ok')}Alt henger sammen</p>
          ${chainHTML(demo, { demo: true, readonly: true })}
          <figcaption>Eksempel: Henrik (22) skal streame og har PC fra før. Hver grønn lampe betyr at delen er sjekket mot de andre.</figcaption>
        </figure>
      </div>
    </section>
    <section class="how">
      <h2>Slik fungerer det</h2>
      <ol class="steps">
        <li><strong>Fortell hva du skal gjøre</strong><span>Streaming, podkast, hjemmestudio, band eller DJ. Og hva du har fra før.</span></li>
        <li><strong>Velg mellom tre pakker</strong><span>Satt sammen av selgerne våre, med pris og leveringsdato.</span></li>
        <li><strong>Juster og se at alt passer</strong><span>Bytt eller fjern deler. Fjerner du noe som trengs, får du beskjed.</span></li>
        <li><strong>Kjøp, eller la en selger se over</strong><span>Utstyr du har fra før, sjekker en selger. Vi gjetter ikke.</span></li>
      </ol>
    </section>
    <section class="checks">
      <h2>Dette passer pakkesjekken på</h2>
      <ul class="check-list">
        <li><span class="ck-ph">${photo('interface', 64)}</span><div><strong>At mikrofonen har noe å kobles til</strong><p>En XLR-mikrofon kan ikke kobles rett i PC-en. Pakken får alltid med et lydkort eller en mikser.</p></div></li>
        <li><span class="ck-ph">${photo('cable-xlr', 64)}</span><div><strong>At kablene er med</strong><p>Én kabel per mikrofon og høyttaler. Kabler følger sjelden med i esken.</p></div></li>
        <li><span class="ck-ph">${photo('headphones', 64)}</span><div><strong>At alle kan høre seg selv</strong><p>Er dere flere enn lydkortet har utganger til, kommer en hodetelefonforsterker med.</p></div></li>
        <li><span class="ck-ph">${photo('mic', 64)}</span><div><strong>At utstyret ditt blir sjekket av et menneske</strong><p>Vi kjenner ikke modellen du har hjemme. Derfor sjekker en selger den før du betaler.</p></div></li>
      </ul>
    </section>`;
  }

  /* ---------- veiviseren ---------- */
  function wizard(m) {
    const body = wizardStep(m);
    if (body == null) return null;
    return `<div class="wz-wrap"><div class="wz-main">${body}</div>${previewHTML()}</div>`;
  }
  function wizardStep(m) {
    const step = +m[1];
    if (step > 1 && !S.use) return go('#/veiviser/1');
    if (step > 2 && !S.exp) return go('#/veiviser/2');
    if (step === 1) {
      const card = u => {
        const from = Math.min(...u.levels.map((lv, i) => R.total(R.buildPackage(u.key, i, new Set()))));
        return `<button type="button" class="choice${S.use === u.key ? ' sel' : ''}" data-act="use" data-v="${u.key}" aria-pressed="${S.use === u.key}" data-fid="use-${u.key}">
          <span class="ico ph">${photo(u.icon, 72)}</span><strong>${esc(u.n)}</strong>
          <span class="choice-ex">${esc(USE_FOR[u.key])}</span><span class="choice-from">Fra ${kr(from)}</span></button>`;
      };
      return `${progress(1)}<section class="wz">
        <h1 tabindex="-1">Hva skal du bruke utstyret til?</h1>
        <p class="muted">Velg det som ligner mest. Du kan endre alt etterpå.</p>
        <h2 class="grp">Lage innhold</h2>
        <div class="choice-grid">${['stream', 'pod', 'studio'].map(k => card(USES[k])).join('')}</div>
        <h2 class="grp">Lyd til publikum</h2>
        <div class="choice-grid two">${['live', 'dj'].map(k => card(USES[k])).join('')}</div>
        <button type="button" class="choice-other-row" data-act="ask-other" data-fid="use-other">
          <span><strong>Usikker, eller noe annet?</strong> Beskriv hva du vil gjøre, så setter en selger sammen et forslag.</span><span class="arrow" aria-hidden="true">›</span></button>
      </section>`;
    }
    if (step === 2) {
      return `${progress(2)}<section class="wz narrow">
        <h1 tabindex="-1">Hvor mye vet du om lydutstyr?</h1>
        <p class="muted">Vi tilpasser hvor mye vi forklarer. Du kan alltid trykke på ord du ikke kjenner.</p>
        <div class="choice-list">${EXP.map(e => `
          <button type="button" class="choice row${S.exp === e.k ? ' sel' : ''}" data-act="exp" data-v="${e.k}" aria-pressed="${S.exp === e.k}" data-fid="exp-${e.k}"><strong>${esc(e.n)}</strong><span>${esc(e.d)}</span></button>`).join('')}
        </div><p><a href="#/veiviser/1" class="back">Tilbake</a></p></section>`;
    }
    if (step === 3) {
      const opts = OWN.filter(o => OWN_FOR[S.use].includes(o.k));
      return `${progress(3)}<section class="wz narrow">
        <h1 tabindex="-1">Har du noe av dette fra før?</h1>
        <p class="muted">Det du har, trekker vi fra pakken. Utstyr vi ikke kjenner modellen på, sjekker en selger.</p>
        <fieldset class="own"><legend class="sr-only">Utstyr du har fra før</legend>${opts.map(o => `
          <div class="own-item${S.owned.has(o.k) ? ' sel' : ''}">
            <label><input type="checkbox" data-act="own" value="${o.k}" ${S.owned.has(o.k) ? 'checked' : ''} data-fid="own-${o.k}">
              <span><strong>${esc(o.n)}</strong>${o.d ? `<small>${esc(o.d)}</small>` : ''}</span></label>
            ${o.note && S.owned.has(o.k) ? `<label class="own-note"><span>${esc(o.note)}</span><input type="text" name="note-${o.k}" autocomplete="off" data-act="note" data-k="${o.k}" value="${esc(S.notes[o.k] || '')}" placeholder="${o.k === 'spk' ? 'For eksempel: aktive, eller vet ikke…' : 'For eksempel: vet ikke…'}" data-fid="note-${o.k}"></label>` : ''}
          </div>`).join('')}
        </fieldset>
        <div class="wz-nav"><a href="#/veiviser/2" class="back">Tilbake</a><a class="btn primary" href="#/veiviser/4">${S.owned.size ? 'Neste: budsjett' : 'Jeg har ingenting av dette'}</a></div></section>`;
    }
    // steg 4: budsjett, forankret i prisene på de faktiske pakkene
    const pr = R.proposals(S.use, S.owned, null);
    const totals = pr.shown.map(p => p.total);
    const lo = Math.max(0, Math.floor(Math.min(...totals) * 0.6 / 500) * 500), hi = Math.ceil(Math.max(...totals) * 1.15 / 500) * 500;
    const val = S.budget == null ? Math.round((lo + hi) / 2 / 500) * 500 : Math.min(hi, Math.max(lo, S.budget));
    const pos = v => ((v - lo) / (hi - lo) * 100).toFixed(2);
    return `${progress(4)}<section class="wz narrow">
      <h1 tabindex="-1">Hvor mye vil du bruke?</h1>
      <p class="muted">Merkene under viser hva pakkene for ${esc(lc(USES[S.use].short))} koster${S.owned.size ? ' når utstyret ditt er trukket fra' : ''}.</p>
      <div class="budget">
        <label for="bud" class="budget-val"><span>Budsjett</span> <output id="budout">${S.budget == null ? 'Ikke valgt' : kr(val)}</output></label>
        <input id="bud" type="range" min="${lo}" max="${hi}" step="500" value="${val}" data-act="budget" aria-describedby="budhint">
        <div class="budget-scale" aria-hidden="true">${pr.shown.map(p => `<span class="mark" style="left:${pos(p.total)}%"><i></i><b>${esc(p.name)}</b>${kr(p.total)}</span>`).join('')}</div>
        <p id="budhint" class="budget-hint" aria-live="polite">${budgetHint(pr, S.budget)}</p>
      </div>
      <div class="wz-nav"><a href="#/veiviser/3" class="back">Tilbake</a>
        <span class="wz-nav-r"><button type="button" class="btn link" data-act="nobudget">Vis pakkene uten budsjett</button>
        <button type="button" class="btn primary" data-act="toProposals" ${S.budget == null ? 'disabled' : ''}>Vis pakkene</button></span></div></section>`;
  }
  // «Pakken din så langt»: forhåndsvisning som fylles ut mens kunden svarer.
  function previewHTML() {
    if (!S.use) return `<aside class="preview" id="preview" aria-label="Pakken din så langt"><h2>Pakken din så langt</h2>
      <p class="pv-empty">Velg hva du skal bruke utstyret til, så bygger vi pakken her mens du svarer.</p>
      <ul class="pv-list">${[['mic', 'Mikrofon og alt den trenger'], ['cable-xlr', 'Kabler og stativ er med'], ['interface', 'Delene sjekkes mot hverandre'], ['headphones', 'Pris og levering med en gang']].map(([k, t]) => `<li class="pv-own">${ico(k, 30)}<span>${t}</span></li>`).join('')}</ul></aside>`;
    const use = USES[S.use], pr = R.proposals(S.use, S.owned, S.budget);
    const p = pr.all.find(x => x.i === pr.recommended);
    const del = R.delivery(p.lines, new Date());
    const items = p.lines.filter(l => !l.owned), owned = p.lines.filter(l => l.owned);
    const checks = R.evaluate(p.lines, { use: S.use, owned: S.owned }).filter(f => f.level === 'kontroller').length;
    const shown = items.slice(0, 6);
    return `<aside class="preview" id="preview" aria-label="Pakken din så langt" aria-live="polite"><h2>Pakken din så langt</h2>
      <div class="pv-use"><span class="ico">${icon(use.icon, 34)}</span><div><strong>${esc(use.n)}</strong><span>${S.budget == null ? 'Vårt forslag' : 'Innenfor ' + kr(S.budget)}: ${esc(p.name)}</span></div></div>
      <p class="pv-price">${kr(p.total)}</p>
      <p class="pv-sub">${R.itemCount(p.lines)} deler, levering ${dateText(del.date)}</p>
      <ul class="pv-list">${shown.map(l => `<li>${ico(P(l.id).kind, 30)}<span>${l.q > 1 ? l.q + ' × ' : ''}${esc(P(l.id).n)}</span></li>`).join('')}
        ${items.length > shown.length ? `<li><span class="muted">og ${items.length - shown.length} til</span></li>` : ''}
        ${owned.map(l => `<li class="pv-own">${ico(P(l.id).kind, 30)}<span>${esc(P(l.id).n)}</span><em>har fra før</em></li>`).join('')}</ul>
      ${checks ? `<p class="pv-note">${led('warn')}${checks} ${plural(checks, 'ting', 'ting')} sjekkes av en selger før du betaler.</p>` : `<p class="pv-note">${led('ok')}Delene er sjekket mot hverandre.</p>`}
    </aside>`;
  }
  function budgetHint(pr, b) {
    if (b == null) return 'Flytt glidebryteren, eller se alle pakkene uten budsjett.';
    const inside = pr.shown.filter(p => p.total <= b);
    if (!inside.length) return `Den rimeligste komplette pakken koster ${kr(pr.shown[0].total)}. Vi viser den likevel, og en selger kan se etter rimeligere løsninger.`;
    return `Innenfor budsjettet: ${inside.map(p => p.name).join(' og ')}.`;
  }

  /* ---------- forslag: tre nivåer ---------- */
  const CAT_ORDER = ['mic', 'hub', 'cable', 'acc', 'hp', 'spk', 'stand', 'video'];
  // De viktigste delene i en pakke, til produktbildene øverst på kortet: dyreste først, én av hver type.
  function heroKinds(lines) {
    const seen = new Set();
    return lines.filter(l => !l.owned && !['cable', 'acc'].includes(P(l.id).cat)).sort((x, y) => P(y.id).p - P(x.id).p)
      .filter(l => { const k = P(l.id).kind; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3).map(l => P(l.id).kind);
  }
  const CAT_NAME = { mic: 'Mikrofon', hub: 'Lydkort, mikser eller kontroller', cable: 'Kabler', acc: 'Tilbehør', hp: 'Hodetelefoner', spk: 'Høyttalere', stand: 'Stativ', video: 'Bilde og lys' };
  function stageHTML(lines) {
    const k = heroKinds(lines);
    const order = k.length === 3 ? [k[1], k[0], k[2]] : k;
    const qty = kind => lines.filter(l => !l.owned && P(l.id).kind === kind).reduce((n, l) => n + l.q, 0);
    return `<div class="lv-stage n${order.length}" aria-hidden="true">${order.map((kind, i) => `<span class="st-${order.length === 3 ? ['l', 'c', 'r'][i] : 'c'}">${photo(kind, 120)}${qty(kind) > 1 ? `<b class="st-q">× ${qty(kind)}</b>` : ''}</span>`).join('')}</div>`;
  }
  function compareHTML(pr, onlyDiff) {
    const cats = CAT_ORDER.filter(c => pr.shown.some(p => p.lines.some(l => !l.owned && P(l.id).cat === c)));
    const cell = (p, c) => p.lines.filter(l => !l.owned && P(l.id).cat === c).map(l => ({ kind: P(l.id).kind, t: `${l.q > 1 ? l.q + ' × ' : ''}${P(l.id).n}` }));
    const rows = cats.map(c => {
      const cells = pr.shown.map(p => cell(p, c));
      const sig = x => x.map(i => i.t).join('|');
      const differs = cells.some(x => sig(x) !== sig(cells[0]));
      return { c, cells, differs };
    }).filter(r => !onlyDiff || r.differs);
    const own = pr.shown[0].lines.filter(l => l.owned);
    const today = new Date();
    return `<div class="cmp-wrap" role="region" aria-label="Sammenligning av pakkene" tabindex="0"><table class="cmp">
      <thead><tr><th scope="col"><span class="sr-only">Del</span></th>${pr.shown.map(p => `<th scope="col" class="${p.i === pr.recommended ? 'rec' : ''}">
        ${p.i === pr.recommended ? '<span class="cmp-flag">Vårt forslag</span>' : '<span class="cmp-flag ghost" aria-hidden="true">–</span>'}<span class="cmp-ph">${photo(heroKinds(p.lines)[0], 84)}</span><span class="cmp-name">${esc(p.name)}</span><span class="cmp-price">${kr(p.total)}</span></th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr class="${r.differs ? 'diff' : 'same'}"><th scope="row">${esc(CAT_NAME[r.c] || r.c)}${r.differs ? '' : '<span class="cmp-d">Likt i alle</span>'}</th>
        ${r.cells.map((items, k) => `<td class="${pr.shown[k].i === pr.recommended ? 'rec' : ''}">${items.length ? items.map(x => `<span class="cmp-it">${photo(x.kind, 40)}<span>${esc(x.t)}</span></span>`).join('') : '<span class="cmp-none">Ikke med</span>'}</td>`).join('')}</tr>`).join('')}
        ${!rows.length ? `<tr><td colspan="${pr.shown.length + 1}" class="cmp-empty">Ingen forskjeller å vise.</td></tr>` : ''}
        ${own.length && !onlyDiff ? `<tr class="same"><th scope="row">Har fra før</th>${pr.shown.map(p => `<td class="${p.i === pr.recommended ? 'rec' : ''}">${own.map(l => `<span>${esc(P(l.id).n)}</span>`).join('')}</td>`).join('')}</tr>` : ''}
        <tr class="cmp-foot"><th scope="row">Levering</th>${pr.shown.map(p => `<td class="${p.i === pr.recommended ? 'rec' : ''}">${dateText(R.delivery(p.lines, today).date)}</td>`).join('')}</tr>
        <tr class="cmp-foot"><th scope="row">Pakkesjekk</th>${pr.shown.map(p => { const st = R.status(R.evaluate(p.lines, { use: S.use, owned: S.owned })); return `<td class="${p.i === pr.recommended ? 'rec' : ''}"><span class="cmp-st">${led(STATUS[st].led)}${STATUS[st].t}</span></td>`; }).join('')}</tr>
        <tr class="cmp-foot cmp-act"><th scope="row"><span class="sr-only">Velg</span></th>${pr.shown.map(p => `<td class="${p.i === pr.recommended ? 'rec' : ''}"><button type="button" class="btn ${p.i === pr.recommended ? 'primary' : 'secondary'} wide" data-act="pick" data-v="${p.i}">Velg ${esc(p.name)}</button></td>`).join('')}</tr>
      </tbody></table></div>`;
  }
  function proposalsView() {
    if (!S.use || !S.exp) return go('#/veiviser/1');
    const pr = R.proposals(S.use, S.owned, S.budget);
    track('view_item_list', { item_list_name: S.use, items: pr.shown.map(p => p.name) });
    const use = USES[S.use];
    const ownNames = [...S.owned].map(k => OWN.find(o => o.k === k)).filter(Boolean).map(o => lc(o.n));
    const today = new Date();
    const qp = new URLSearchParams(location.hash.split('?')[1] || '');
    const cmp = qp.get('vis') === 'sammenlign', onlyDiff = qp.get('forskjeller') === '1';
    const gen = S.enteredFrom === '#/veiviser/4';
    return `<section class="pv${gen ? ' gen' : ''}">
      <p><a href="#/veiviser/4" class="back">Endre svarene</a></p>
      <div class="pv-head"><div>
        <h1 tabindex="-1">${pr.shown.length === 3 ? 'Tre' : 'To'} pakker for ${esc(lc(use.short))}</h1>
        <ul class="answers">
          <li><a href="#/veiviser/1">${esc(use.n)}</a></li>
          <li><a href="#/veiviser/2">${esc(EXP.find(e => e.k === S.exp).n)}</a></li>
          <li><a href="#/veiviser/3">${ownNames.length ? 'Har ' + esc(ownNames.join(', ')) : 'Har ikke noe fra før'}</a></li>
          <li><a href="#/veiviser/4">${S.budget == null ? 'Uten budsjett' : 'Budsjett ' + kr(S.budget)}</a></li>
        </ul></div>
        <nav class="seg seg-links" aria-label="Visning"><a href="#/forslag"${cmp ? '' : ' aria-current="page"'}>Pakkene</a><a href="#/forslag?vis=sammenlign"${cmp ? ' aria-current="page"' : ''}>Sammenlign</a></nav>
      </div>
      <p class="gen-line" role="status">${led('ok')}<span>${gen ? `<span class="gen-count" data-to="${R.RULES.length}">0</span> av ${R.RULES.length}` : `Alle ${R.RULES.length}`} regler er sjekket for hver pakke.</span></p>
      ${pr.merged ? `<p class="note">Med utstyret du har, ble to av pakkene like. Vi viser derfor bare ${pr.shown.length}.</p>` : ''}
      ${pr.overBudget ? `<div class="note warn">${led('warn')}<p>Ingen komplett pakke koster under ${kr(S.budget)}. Den rimeligste koster ${kr(pr.shown[0].total)}. Du kan velge den og fjerne det du klarer deg uten (pakken sier fra hvis noe blir nødvendig), eller <a href="#/sporsmal" data-act="ask-pkg" data-level="${pr.shown[0].i}">be en selger finne noe rimeligere</a>.</p></div>` : ''}
      ${cmp ? `<p class="cmp-hint">Sveip sidelengs for å se alle pakkene.</p><div class="cmp-tools"><label class="tgl"><input type="checkbox" data-act="cmpdiff" data-fid="cmpdiff" ${onlyDiff ? 'checked' : ''}><span>Vis bare forskjellene</span></label></div>${compareHTML(pr, onlyDiff)}` : `
      <div class="levels">${pr.shown.map((p, k) => {
        const rec = p.i === pr.recommended;
        const f = R.evaluate(p.lines, { use: S.use, owned: S.owned });
        const st = R.status(f);
        const del = R.delivery(p.lines, today);
        const prev = k ? pr.shown[k - 1] : null;
        const diff = prev ? R.levelDiff(prev.lines, p.lines) : [];
        const items = p.lines.filter(l => !l.owned);
        return `<article class="lv${rec ? ' rec' : ''}" aria-labelledby="lv-${p.i}" style="--i:${k}">
          ${stageHTML(p.lines)}
          <p class="lv-flag${rec ? '' : ' ghost'}"${rec ? '' : ' aria-hidden="true"'}>${S.budget != null && !pr.overBudget ? 'Passer budsjettet ditt' : 'Vårt forslag'}</p>
          <h2 id="lv-${p.i}">${esc(p.name)}</h2><p class="lv-d">${esc(p.d)}</p>
          <p class="lv-price">${kr(p.total)}</p>
          <p class="lv-del">Levering ${dateText(del.date)}<br><small>${del.fromSupplier ? 'En del sendes fra leverandør' : 'Alt på lager i Grimstad'}</small></p>
          <p class="lv-key">${esc(p.key)}</p>
          <ul class="lv-items">${items.map(l => `<li><span>${l.q > 1 ? l.q + ' × ' : ''}${esc(P(l.id).n)}</span></li>`).join('')}
            ${p.lines.filter(l => l.owned).map(l => `<li class="lv-own"><span>${esc(P(l.id).n)} (har fra før)</span></li>`).join('')}</ul>
          ${diff.length ? `<details class="lv-diff"><summary>Dette får du i tillegg til ${esc(prev.name)}</summary><ul>${diff.map(d => `<li>${esc(d)}</li>`).join('')}</ul></details>` : ''}
          <p class="lv-st">${led(STATUS[st].led)}${st === 'kontroller' ? `${f.filter(x => x.level === 'kontroller').length} ${plural(f.filter(x => x.level === 'kontroller').length, 'punkt', 'punkter')} sjekkes av en selger` : STATUS[st].t}</p>
          <button type="button" class="btn ${rec ? 'primary' : 'secondary'} wide" data-act="pick" data-v="${p.i}" data-fid="pick-${p.i}">Velg ${esc(p.name)}</button>
        </article>`;
      }).join('')}
        <article class="lv lv-seller" style="--i:${pr.shown.length}">
          <h2>Trenger du mer?</h2>
          <p>Større anlegg, flere mikrofoner, et bestemt merke eller noe som ikke passer i en pakke: en selger setter sammen et tilbud til deg.</p>
          <p class="muted">Gratis og ikke bindende.</p>
          <a class="btn secondary wide" href="#/sporsmal" data-act="ask-other">Be om tilbud fra en selger</a>
        </article>
      </div>
      <p class="pv-cmp-link"><a href="#/forslag?vis=sammenlign">Sammenlign pakkene del for del</a></p>`}
    </section>`;
  }

  /* ---------- pakkesiden ---------- */
  function altKey(line) {
    const p = P(line.id);
    if (p.cat === 'mic' || p.cat === 'hub') return ALTERNATIVES[p.cat + ':' + S.use] ? p.cat + ':' + S.use : null;
    if (p.cat === 'hp') return 'hp';
    if (p.cat === 'stand' && p.kind !== 'spkstand') return 'stand';
    if (p.cat === 'spk' && p.caps.mon) return 'spk_mon';
    if (p.cat === 'spk' && p.caps.pa) return 'spk_pa';
    if (p.kind === 'cable-xlr' && p.caps.xlr) return 'cable_xlr';
    return null;
  }
  // Deler som ikke lenger trengs når pakken ikke har XLR-mikrofoner (for eksempel etter bytte til USB-mikrofon).
  function unneeded(lines) {
    if (R.count(lines, 'xlrmic') > 0) return [];
    return lines.filter(l => !l.owned && (P(l.id).caps.iface || P(l.id).caps.xlr || P(l.id).caps.inamp) && !(S.use === 'live')).map(R.keyOf);
  }
  function swapPreview(lines, key, newId) {
    let L = lines.map(l => R.keyOf(l) === key ? Object.assign({}, l, { id: newId }) : Object.assign({}, l));
    const drop = unneeded(L);
    L = L.filter(l => !drop.includes(R.keyOf(l)));
    const problem = R.evaluate(L, ctx()).find(f => f.level === 'feil' && f.fix && f.fix.type === 'swap' && f.fix.from === newId);
    if (problem) return { lines, added: [], dropped: [], blocked: problem };
    const done = R.autoComplete(L, ctx());
    const added = done.filter(l => l.auto && !L.some(x => R.keyOf(x) === R.keyOf(l) && x.q === l.q));
    return { lines: done, added, dropped: drop };
  }
  function ownVersion(id, q) {
    const p = P(id);
    if (p.cat === 'hub' && !p.caps.djctrl) return { id: 'egen_iface', q: 1, owned: true };
    if (p.cat === 'spk' && (p.caps.pa || p.caps.mon)) return { id: 'egen_spk', q: 1, owned: true };
    if (p.cat === 'mic' && p.caps.xlrmic) return { id: 'egen_xlrmic', q: 1, owned: true };
    return { id, q: q || 1, owned: true };
  }

  function findingHTML(f, seller) {
    const lvl = { feil: 'bad', advarsel: 'warn', kontroller: 'warn', info: 'off' }[f.level];
    const label = { feil: 'Kan ikke kobles', advarsel: 'Mangler', kontroller: 'Må kontrolleres', info: 'Til info' }[f.level];
    let acts = '';
    if (!seller && f.fix && P(f.fix.id)) {
      const price = P(f.fix.id).p * (f.fix.q || 1) - (f.fix.type === 'swap' && f.fix.from && P(f.fix.from.split('#')[0]) && !f.fix.from.includes('#egen') ? P(f.fix.from.split('#')[0]).p : 0);
      const verb = f.fix.type === 'swap' ? `Bytt til ${lc(short(P(f.fix.id).n))}` : `Legg til ${f.fix.q > 1 ? f.fix.q + ' × ' : ''}${lc(short(P(f.fix.id).n))}`;
      acts += `<button type="button" class="btn small ${f.level === 'kontroller' ? 'secondary' : 'primary'}" data-act="fix" data-fix='${esc(JSON.stringify(f.fix))}' data-fid="fix-${f.rule}">${esc(verb)} <span class="nowrap">(${signed(price)})</span></button>`;
      if (f.level !== 'kontroller' && f.fix.type === 'add') acts += `<button type="button" class="btn small ghost" data-act="haveit" data-id="${f.fix.id}" data-q="${f.fix.q || 1}" data-fid="have-${f.rule}">Jeg har ${P(f.fix.id).cat === 'cable' ? 'kabler' : 'dette'} fra før</button>`;
    }
    if (!seller && f.level === 'kontroller') acts += `<a class="btn small ${f.fix ? 'ghost' : 'secondary'}" href="#/sporsmal" data-act="ask-pkg">La en selger sjekke</a>`;
    return `<li class="fd fd-${f.level}${f.resolved ? ' resolved' : ''}" id="f-${f.rule}">${led(f.resolved ? 'ok' : lvl)}
      <div><p class="fd-label">${f.resolved ? 'Kontrollert av selger' : label}</p><h3>${esc(f.title)}</h3><p>${gl(f.text)}</p>${acts ? `<div class="fd-acts">${acts}</div>` : ''}</div></li>`;
  }

  function itemHTML(l, lines, findings) {
    const p = P(l.id), key = R.keyOf(l);
    const impact = l.owned ? [] : R.removalImpact(lines, key, ctx());
    const flagged = findings.filter(f => !f.resolved && f.items && f.items.includes(key) && f.level !== 'info');
    const st = flagged.some(f => f.level === 'feil') ? 'bad' : flagged.length ? 'warn' : 'ok';
    const ak = !l.owned && altKey(l);
    const alts = ak ? ALTERNATIVES[ak].filter(id => id !== l.id) : [];
    const note = l.owned && p.unknown ? S.notes[{ egen_xlrmic: 'xlrmic', egen_iface: 'iface', egen_spk: 'spk' }[l.id]] : '';
    const open = S.open === key;
    const why = S.exp === 'erf' ? `<details class="it-why"><summary>Hvorfor er den med?</summary><p>${gl(p.why || '')}</p></details>` : (p.why ? `<p class="it-why">${gl(p.why)}</p>` : '');
    return `<li class="it${l.owned ? ' owned' : ''}${l.auto ? ' auto' : ''}" id="it-${esc(key.replace('#', '-'))}">
      <div class="it-ill">${photo(p.kind, 100)}${led(st)}</div>
      <div class="it-body">
        <div class="it-top"><h3>${l.q > 1 ? `<span class="qty-n">${l.q} ×</span> ` : ''}${esc(p.n)}</h3>
          <p class="it-price">${l.owned ? 'Har fra før' : kr(p.p * l.q)}${!l.owned && l.q > 1 ? `<small>${kr(p.p)} stk.</small>` : ''}</p></div>
        ${p.spec ? `<p class="it-spec">${esc(p.spec)}${note ? `. Din modell: «${esc(note)}»` : ''}</p>` : (note ? `<p class="it-spec">Din modell: «${esc(note)}»</p>` : '')}
        ${l.owned ? (p.unknown ? `<p class="it-why">Vi vet ikke nøyaktig hvilken modell dette er. Derfor sjekker en selger at den passer.</p>` : '') : why}
        <div class="it-tags">
          ${impact.length ? `<span class="tag need" title="${esc('Uten denne: ' + impact[0].title.toLowerCase())}">Nødvendig</span>` : ''}
          ${l.auto ? `<span class="tag auto">Lagt til av pakkesjekken</span>` : ''}
          ${!l.owned && p.s === 'lev' ? `<span class="tag">Sendes fra leverandør, 3–5 dager</span>` : ''}
          ${flagged.map(f => `<a class="tag ${f.level === 'feil' ? 'bad' : 'warn'}" href="#f-${f.rule}" data-act="jump" data-v="f-${f.rule}">${esc(f.title)}</a>`).join('')}
        </div>
        ${l.owned ? `<div class="it-acts"><button type="button" class="btn small ghost" data-act="unown" data-key="${esc(key)}" data-fid="unown-${esc(key)}">Jeg har ikke denne likevel</button></div>` : `
        <div class="it-acts">
          <span class="stepper" role="group" aria-label="Antall ${esc(lc(p.n))}">
            <button type="button" data-act="qty" data-key="${esc(key)}" data-d="-1" aria-label="Én færre" data-fid="minus-${esc(key)}">−</button><output>${l.q}</output><button type="button" data-act="qty" data-key="${esc(key)}" data-d="1" aria-label="Én til" data-fid="plus-${esc(key)}">+</button></span>
          ${alts.length ? `<button type="button" class="btn small ghost" data-act="swapopen" data-key="${esc(key)}" aria-expanded="${open}" aria-controls="sw-${esc(key)}" data-fid="swap-${esc(key)}">Bytt</button>` : ''}
          <button type="button" class="btn small ghost" data-act="remove" data-key="${esc(key)}" data-fid="rm-${esc(key)}">Fjern</button>
        </div>
        ${open ? `<div class="swap" id="sw-${esc(key)}"><p class="swap-h">Bytt ${esc(lc(p.n))} med</p><ul>${alts.map(id => {
          const a = P(id), sp = swapPreview(lines, key, id);
          const delta = R.total(sp.lines) - R.total(lines);
          if (sp.blocked) return `<li class="swap-no"><span class="swap-ill">${photo(a.kind, 58)}</span><div><strong>${esc(a.n)}</strong><p>${esc(a.why)}</p><p class="swap-block">${led('bad')}Passer ikke med resten av pakken: ${esc(sp.blocked.text)}</p></div><span class="muted small-t">Passer ikke</span></li>`;
          return `<li><span class="swap-ill">${photo(a.kind, 58)}</span><div><strong>${esc(a.n)}</strong><p>${esc(a.why)}</p>
            ${sp.added.length ? `<p class="swap-also">Pakkesjekken legger også til ${sp.added.map(x => lc(P(x.id).n)).join(' og ')}.</p>` : ''}
            ${sp.dropped.length ? `<p class="swap-also">${sp.dropped.map(k => P(k.split('#')[0]).n).join(' og ')} trengs ikke lenger og fjernes.</p>` : ''}</div>
            <button type="button" class="btn small secondary" data-act="swap" data-key="${esc(key)}" data-v="${id}" data-fid="sw-${id}">Velg <span class="nowrap">(${signed(delta)})</span></button></li>`;
        }).join('')}</ul></div>` : ''}`}
      </div></li>`;
  }

  function packageView() {
    if (!S.use || S.level == null) return go('#/veiviser/1');
    const use = USES[S.use], lines = S.lines, F = R.evaluate(lines, ctx()), st = R.status(F);
    const pr = R.proposals(S.use, S.owned, S.budget);
    const del = R.delivery(lines, new Date());
    const sorted = [...lines].sort((a, b) => (CAT_ORDER.indexOf(P(a.id).cat) - CAT_ORDER.indexOf(P(b.id).cat)) || (!!b.owned - !!a.owned));
    const issues = F.filter(f => f.level !== 'info');
    const infos = F.filter(f => f.level === 'info');
    const total = R.total(lines);
    return `<section class="pk">
      <p><a href="#/forslag" class="back">Alle pakkene</a></p>
      <div class="pk-head">
        <div><h1 tabindex="-1">${esc(use.short)}: ${esc(use.levels[S.level].n)}</h1><p class="muted">${esc(use.levels[S.level].d)}</p></div>
        ${pr.shown.length > 1 ? `<div class="seg" role="group" aria-label="Nivå">${pr.shown.map(p => `<button type="button" data-act="level" data-v="${p.i}" aria-pressed="${p.i === S.level}" data-fid="lvl-${p.i}">${esc(p.name)}<small>${kr(p.total)}</small></button>`).join('')}</div>` : ''}
      </div>
      <div class="pk-grid">
        <div class="pk-main">
          <section class="panel chain-panel" aria-labelledby="ch-h">
            <div class="panel-h"><h2 id="ch-h">Slik kobles det sammen</h2><p class="pk-status st-${st}" role="status">${led(STATUS[st].led)}${STATUS[st].t}</p></div>
            ${chainHTML(R.chain(lines, ctx()))}
            ${infos.map(f => `<p class="chain-info">${led('off')}<span><strong>${esc(f.title)}.</strong> ${esc(f.text)}</span></p>`).join('')}
          </section>
          ${issues.length ? `<section class="panel" aria-labelledby="fd-h"><h2 id="fd-h">Pakkesjekk: ${issues.length} ${plural(issues.length, 'ting', 'ting')} å se på</h2><ul class="findings">${issues.map(f => findingHTML(f)).join('')}</ul></section>` : ''}
          <section class="panel" aria-labelledby="it-h">
            <div class="panel-h"><h2 id="it-h">Dette er i pakken</h2><p class="muted">${R.itemCount(lines)} deler${lines.some(l => l.owned) ? `, pluss ${lines.filter(l => l.owned).length} du har fra før` : ''}</p></div>
            <ul class="items">${sorted.map(l => itemHTML(l, lines, F)).join('')}</ul>
          </section>
          <section class="panel" aria-labelledby="rm-h"><h2 id="rm-h">Har du husket</h2>
            <ul class="remember">${use.remember.map(([t, k]) => {
              if (k === 'incl') return `<li>${led('ok')}<span>${esc(t)}.</span></li>`;
              if (k === 'info') return `<li>${led('off')}<span>${esc(t)}.</span></li>`;
              const has = S.remembered.has(k) && lines.some(l => l.id === k && !l.owned);
              return `<li>${led(has ? 'ok' : 'off')}<span>${esc(t)}.</span>${has ? '<span class="muted">Lagt til</span>' : `<button type="button" class="btn small ghost" data-act="remember" data-v="${k}" data-fid="rem-${k}">Legg til <span class="nowrap">(${kr(P(k).p)})</span></button>`}</li>`;
            }).join('')}</ul>
          </section>
        </div>
        <aside class="pk-sum" aria-label="Oppsummering">
          <div class="sum-total"><span>Totalt</span><strong data-count-key="total" data-count="${total}">${kr(total)}</strong></div>
          <p class="muted">${R.itemCount(lines)} deler. 14 dagers angrerett.</p>
          <p class="sum-links"><button type="button" class="btn link" data-act="savepkg" data-fid="savepkg">Lagre på e-post</button>${S.staff ? '' : '<a class="btn link" href="#/presentasjon">Vis som presentasjon</a>'}</p>
          <div class="sum-del"><strong>Levering ${dateText(del.date)}</strong><span>${del.fromSupplier ? 'Én eller flere deler sendes fra leverandør, så hele pakken kommer samlet.' : 'Alt er på lager i Grimstad.'}</span></div>
          <p class="sum-st st-${st}">${led(STATUS[st].led)}<span>${st === 'ok' ? 'Pakkesjekken har kontrollert at alle delene passer sammen.' : st === 'kontroller' ? 'Utstyret du har fra før, må sjekkes av en selger. Det er gratis, og du får svar på e-post.' : 'Pakken mangler noe for å kunne kobles sammen. Se punktene til venstre.'}</span></p>
          ${S.staff ? `<a class="btn primary wide" href="#/presentasjon">Presenter for kunden</a><button type="button" class="btn secondary wide" data-act="staffoffer">Send som tilbud til kunden</button><a class="btn link wide" href="#/kasse" data-act="checkout">Bestill nå i butikken</a>`
            : st === 'ok' ? `<a class="btn primary wide" href="#/kasse" data-act="checkout">Gå til kassen</a><a class="btn secondary wide" href="#/sporsmal" data-act="ask-pkg">Send til en selger først</a>`
            : st === 'kontroller' ? `<a class="btn primary wide" href="#/sporsmal" data-act="ask-pkg">Send til en selger for kontroll</a><a class="btn secondary wide" href="#/kasse" data-act="checkout">Gå til kassen likevel</a>`
            : `<button type="button" class="btn primary wide" data-act="jump" data-v="f-${issues[0] ? issues[0].rule : ''}">Se hva som mangler</button><a class="btn secondary wide" href="#/sporsmal" data-act="ask-pkg">Send til en selger</a><a class="btn link wide" href="#/kasse" data-act="checkout">Gå til kassen likevel</a>`}
        </aside>
      </div>
      <div class="mbar"><div><strong data-count-key="mtotal" data-count="${total}">${kr(total)}</strong><span class="st-${st}">${led(STATUS[st].led)}${STATUS[st].t}</span></div>
        ${st === 'ok' ? `<a class="btn primary" href="#/kasse" data-act="checkout">Til kassen</a>` : `<a class="btn primary" href="#/sporsmal" data-act="ask-pkg">Send til selger</a>`}</div>
    </section>`;
  }

  /* ---------- kundepresentasjonen ----------
   * En rolig, mørk visning av pakken som en medarbeider kan vise kunden i butikken, eller skrive ut som PDF.
   * #/presentasjon viser pakken som settes sammen nå. #/presentasjon/<id> viser tilbudet i en sak hos selgeren. */
  function presentationView(m) {
    const r = m && m[1] ? S.requests.find(x => x.id === m[1]) : null;
    if (m && m[1] && !r) return go('#/selger');
    const src = r ? { lines: offerLines(r), use: r.use, level: r.level, owned: r.owned, resolved: r.resolved, name: r.name }
      : { lines: S.lines, use: S.use, level: S.level, owned: S.owned, resolved: S.resolved, name: S.staff ? '' : '' };
    if (!src.use || src.level == null || !src.lines.length) return go(r ? '#/selger/' + r.id : '#/veiviser/1');
    const use = USES[src.use], lv = use.levels[src.level], lines = src.lines;
    const c = { use: src.use, owned: src.owned, resolved: src.resolved };
    const F = R.evaluate(lines, c), st = R.status(F), del = R.delivery(lines, new Date()), total = R.total(lines);
    const kinds = heroKinds(lines), order = kinds.length === 3 ? [kinds[1], kinds[0], kinds[2]] : kinds;
    const items = [...lines].filter(l => !l.owned).sort((a, b) => P(b.id).p * b.q - P(a.id).p * a.q);
    const own = lines.filter(l => l.owned);
    const back = r ? '#/selger/' + r.id : '#/pakke';
    const sending = !r && S.staff && S.presSend;
    return `<article class="pres" aria-labelledby="pres-h">
      <header class="pres-bar">
        <span class="pres-brand" translate="no">Evenstad Musikk</span>
        <span class="pres-meta">Pakkeforslag, ${dateText(new Date())}</span>
        <span class="pres-acts"><button type="button" class="btn small pres-ghost" data-act="print">Skriv ut<span class="hide-m">&nbsp;eller lagre som PDF</span></button><a class="btn small pres-ghost" href="${back}" data-act="presclose">Lukk<span class="hide-m">&nbsp;presentasjonen</span></a></span>
      </header>
      <section class="pres-hero">
        ${src.name ? `<p class="pres-for">Til ${esc(src.name)}</p>` : ''}
        <h1 id="pres-h" tabindex="-1">${esc(use.short)}: ${esc(lv.n)}</h1>
        <p class="pres-lead">${esc((R.proposals(src.use, src.owned, null).shown.find(p => p.i === src.level) || {}).key || lv.d)}</p>
        <div class="pres-stage n${order.length}" aria-hidden="true">${order.map((k, i) => `<span class="ps-${order.length === 3 ? ['l', 'c', 'r'][i] : 'c'}">${photo(k, 240)}</span>`).join('')}</div>
        <dl class="pres-facts">
          <div><dt>Totalt</dt><dd class="pf-total">${kr(total)}</dd></div>
          <div><dt>Levering</dt><dd>${dateText(del.date)}</dd></div>
          <div><dt>Pakkesjekk</dt><dd>${led(STATUS[st].led)}${st === 'ok' ? 'Alt henger sammen' : st === 'kontroller' ? 'Sjekkes av en selger' : 'Mangler noe'}</dd></div>
        </dl>
      </section>
      <section class="pres-sec" aria-labelledby="pres-items"><h2 id="pres-items">Dette får du</h2>
        <ul class="pres-items">${items.map(l => { const p = P(l.id); return `<li><span class="pi-ph">${photo(p.kind, 150)}</span>
          <span class="pi-n">${l.q > 1 ? `<span class="pi-q">${l.q} ×</span> ` : ''}${esc(p.n)}</span>
          ${p.spec ? `<span class="pi-spec">${esc(p.spec)}</span>` : ''}
          ${p.why ? `<span class="pi-why">${esc(p.why)}</span>` : ''}
          <span class="pi-p">${kr(p.p * l.q)}</span></li>`; }).join('')}</ul>
        ${own.length ? `<p class="pres-own">Du bruker også ${own.map(l => lc(P(l.id).n)).join(', ')} som du har fra før.</p>` : ''}
      </section>
      <section class="pres-sec" aria-labelledby="pres-chain"><h2 id="pres-chain">Slik kobles det sammen</h2>${chainHTML(R.chain(lines, c), { readonly: true })}</section>
      <section class="pres-sec pres-why" aria-labelledby="pres-why"><h2 id="pres-why">Hvorfor denne pakken</h2>
        <ul>
          <li><strong>${st === 'ok' ? 'Alt passer sammen.' : 'Kontrollert før du bestiller.'}</strong> ${st === 'ok' ? `Delene er sjekket mot hverandre med ${R.RULES.length} faste regler, så ingenting mangler når pakken kommer.` : 'Utstyret du har fra før, sjekkes av en selger, så du vet at alt passer.'}</li>
          <li><strong>Kommer samlet.</strong> ${del.fromSupplier ? 'En del sendes fra leverandør, så hele pakken kommer samlet' : 'Alt er på lager i Grimstad, og pakken kommer samlet'} ${dateText(del.date)}.</li>
          <li><strong>Trygt å prøve.</strong> 14 dagers angrerett fra du mottar varene, og koblingsskjemaet følger med.</li>
        </ul>
      </section>
      <footer class="pres-end">
        ${r ? `<a class="btn pres-light" href="#/selger/${r.id}">Tilbake til saken</a>`
          : S.staff ? (sending ? `<form id="presform" class="pres-form" novalidate aria-labelledby="pf-h">
              <h2 id="pf-h" tabindex="-1">Send tilbudet til kunden</h2>
              <div class="pres-fields"><div class="field"><label for="p-name">Kundens navn</label><input id="p-name" name="name" autocomplete="off" required aria-describedby="e-pname"><p class="err" id="e-pname" hidden>Skriv kundens navn.</p></div>
              <div class="field"><label for="p-mail">Kundens e-post</label><input id="p-mail" name="email" type="email" autocomplete="off" spellcheck="false" required aria-describedby="e-pmail"><p class="err" id="e-pmail" hidden>Skriv en e-postadresse, for eksempel navn@eksempel.no.</p></div></div>
              <div class="row-btns"><button type="submit" class="btn pres-light">Send tilbudet</button><button type="button" class="btn pres-ghost" data-act="pressend" data-v="0">Avbryt</button></div>
              <p class="pres-fine">Kunden får tilbudet på e-post og kan godta det, be om endringer eller avslå. Saken legges i arbeidslisten din.</p>
            </form>` : `<button type="button" class="btn pres-light big" data-act="pressend" data-v="1">Send som tilbud til kunden</button><a class="btn pres-ghost big" href="#/kasse" data-act="checkout">Bestill nå i butikken</a>`)
          : `<a class="btn pres-light big" href="#/kasse" data-act="checkout">Gå til kassen</a><a class="btn pres-ghost big" href="#/sporsmal" data-act="ask-pkg">Send til en selger</a>`}
        <p class="pres-fine">Studentprototype for IS-219 ved UiA. Produktene er generiske og prisene er eksempler.</p>
      </footer>
    </article>`;
  }
  // Medarbeideren sender pakken som tilbud rett fra presentasjonen. Det blir en vanlig sak med låst tilbud.
  function submitPresentation(form) {
    const name = form.name.value.trim(), email = form.email.value.trim();
    const okN = !!name, okM = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    $('#e-pname').hidden = okN; form.name.setAttribute('aria-invalid', okN ? 'false' : 'true');
    $('#e-pmail').hidden = okM; form.email.setAttribute('aria-invalid', okM ? 'false' : 'true');
    if (!okN) { form.name.focus(); return; } if (!okM) { form.email.focus(); return; }
    const resolved = Object.assign({}, S.resolved);
    R.evaluate(S.lines, ctx()).forEach(f => { if (f.level === 'kontroller') resolved[f.rule] = 'selger'; });
    const first = name.split(' ')[0], del = R.delivery(S.lines, new Date());
    const text = `Hei ${first}!\n\nTakk for besøket i butikken. Her er pakken vi så på sammen. Alle delene er kontrollert mot hverandre, og pakken kan leveres ${dateText(del.date)}.\n\nHilsen Ida i butikken`;
    const id = 'b' + Date.now().toString(36).slice(-5);
    const r = { id, name, email, received: new Date(), status: 'tilbud', source: 'butikk', use: S.use, exp: S.exp, level: S.level, owned: new Set(S.owned), notes: Object.assign({}, S.notes),
      budget: S.budget, lines: copyLines(S.lines), work: copyLines(S.lines), question: '', other: false, resolved, decisions: [],
      reply: text, offerText: text, offered: copyLines(S.lines), offerAt: new Date(), version: 1, replyAuto: false };
    S.requests.unshift(r);
    track('tilbud_sendt', { value: R.total(r.offered), currency: 'NOK', version: 1, source: 'butikk' });
    mail('tilbud', email, id, { v: 1, items: copyLines(r.offered), text });
    S.staff = false; S.presSend = false;
    go('#/selger/' + id);
    toast(`Tilbudet er sendt til ${email}. Se det i demo-innboksen.`);
  }

  /* ---------- send til selger ---------- */
  // Tilbake går til siden kunden kom fra, ikke til en fast side.
  function backTo(fallback) { const p = S.prevRoute; return p && p !== '#' && !/^#\/(sporsmal|sendt|epost)/.test(p) ? p : fallback; }
  function requestForm() {
    const withPkg = !S.other && S.use && S.level != null && S.lines.length;
    const F = withPkg ? R.evaluate(S.lines, ctx()) : [];
    const checks = F.filter(f => f.level === 'kontroller' || f.level === 'feil' || f.level === 'advarsel');
    const d = S.draft || {};
    return `<section class="form-page narrow">
      <p><a href="${backTo(withPkg ? '#/pakke' : '#/')}" class="back">Tilbake</a></p>
      <h1 tabindex="-1">${withPkg ? 'Send pakken til en selger' : 'Spør en selger'}</h1>
      <p class="lead small">${withPkg ? 'En selger ser over pakken, sjekker det vi ikke kan sjekke automatisk, og sender deg et tilbud på e-post. Det er gratis og ikke bindende.' : 'Fortell hva du skal gjøre, så setter en selger sammen et forslag til deg. Det er gratis og ikke bindende.'}</p>
      ${withPkg ? `<div class="req-pkg">
        <p><strong>${esc(USES[S.use].short)}: ${esc(USES[S.use].levels[S.level].n)}</strong>, ${R.itemCount(S.lines)} deler, ${kr(R.total(S.lines))}</p>
        ${checks.length ? `<p>Selgeren sjekker:</p><ul>${checks.map(f => `<li>${led(f.level === 'feil' ? 'bad' : 'warn')}${esc(f.title)}</li>`).join('')}</ul>` : `<p>${led('ok')}Pakkesjekken fant ingen problemer. Selgeren ser over den likevel.</p>`}
      </div>` : ''}
      <form id="reqform" novalidate>
        ${!withPkg ? `<div class="field"><label for="f-what">Hva vil du gjøre, og hva har du fra før?</label>
          <textarea id="f-what" name="what" rows="4" required aria-describedby="e-what">${esc(d.what || '')}</textarea><p class="err" id="e-what" hidden>Skriv litt om hva du vil gjøre.</p></div>
          <div class="field"><label for="f-bud">Omtrentlig budsjett <span class="opt">(valgfritt)</span></label><input id="f-bud" name="budget" inputmode="numeric" autocomplete="off" placeholder="For eksempel: 15 000…" value="${esc(d.budget || '')}"></div>` : ''}
        <div class="field"><label for="f-name">Navn</label><input id="f-name" name="name" autocomplete="name" required value="${esc(d.name || '')}" aria-describedby="e-name"><p class="err" id="e-name" hidden>Skriv navnet ditt.</p></div>
        <div class="field"><label for="f-mail">E-post</label><input id="f-mail" name="email" type="email" autocomplete="email" spellcheck="false" required value="${esc(d.email || '')}" aria-describedby="e-mail"><p class="err" id="e-mail" hidden>Skriv en e-postadresse vi kan svare til, for eksempel navn@eksempel.no.</p></div>
        ${withPkg ? `<div class="field"><label for="f-q">Noe selgeren bør vite? <span class="opt">(valgfritt)</span></label><textarea id="f-q" name="question" rows="3" placeholder="For eksempel hvilken mikrofon du har, eller hvor du skal bruke utstyret…">${esc(d.question || '')}</textarea></div>` : ''}
        <p class="consent">Vi bruker navnet og e-posten bare til å svare på denne forespørselen. <strong>I prototypen sendes ingenting.</strong> Det du skriver, lagres bare i denne nettleseren, og e-posten vises i demo-innboksen.</p>
        <button class="btn primary big" type="submit">Send til selger</button>
      </form></section>`;
  }

  function submitRequest(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    const errs = [];
    const show = (id, bad) => { const e = $('#e-' + id); if (e) { e.hidden = !bad; const inp = e.previousElementSibling; inp.setAttribute('aria-invalid', bad ? 'true' : 'false'); } if (bad) errs.push(id); };
    if (form.what) show('what', !String(data.what || '').trim());
    show('name', !String(data.name || '').trim());
    show('mail', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email || '').trim()));
    if (errs.length) { $('#f-' + errs[0]).focus(); return; }
    const withPkg = !S.other && S.use && S.level != null && S.lines.length;
    const id = 'r' + (S.requests.length + 1) + Date.now().toString(36).slice(-3);
    const req = {
      id, name: data.name.trim(), email: data.email.trim(), received: new Date(), status: 'ny', fromYou: true,
      use: withPkg ? S.use : null, exp: S.exp, level: withPkg ? S.level : null, owned: new Set(S.owned), notes: Object.assign({}, S.notes),
      budget: withPkg ? S.budget : (parseInt(String(data.budget || '').replace(/\D/g, ''), 10) || null),
      lines: withPkg ? S.lines.map(l => Object.assign({}, l)) : [], question: withPkg ? (data.question || '') : data.what, other: !withPkg, seen: withPkg ? null : S.use,
      resolved: {}, decisions: [],
    };
    req.work = req.lines.map(l => Object.assign({}, l));
    S.requests.unshift(req);
    S.draft = { name: req.name, email: req.email };
    track('generate_lead', { value: R.total(req.lines), currency: 'NOK', lead_source: withPkg ? 'pakke' : 'fritekst' });
    mail('foresporsel', req.email, req.id);
    go('#/sendt/' + id);
  }

  function requestSent(m) {
    const r = S.requests.find(x => x.id === m[1]);
    if (!r) return go('#/');
    return `<section class="done narrow">
      <h1 tabindex="-1">${r.other ? 'Spørsmålet' : 'Pakken'} er sendt til en selger</h1>
      <div class="keyfacts one"><div><span>Svar på e-post</span><strong>${esc(r.email)}</strong><small>Vanligvis innen én arbeidsdag. Kvitteringen ligger allerede i <a href="#/epost/${mailFor('foresporsel', r.id)}">demo-innboksen</a>.</small></div></div>
      <h2>Dette skjer nå</h2>
      <ol class="timeline">
        <li><strong>En selger ser over ${r.other ? 'det du har skrevet' : 'pakken'}</strong><span>${r.other ? 'og setter sammen et forslag som passer.' : 'og sjekker utstyret du har fra før.'}</span></li>
        <li><strong>Du får et tilbud på e-post</strong><span>Endringer selgeren har gjort, er forklart.</span></li>
        <li><strong>Du godtar tilbudet og betaler</strong><span>Først da er noe bindende.</span></li>
      </ol>
      <div class="proto-note"><p><strong>Se den andre siden av tjenesten.</strong> Forespørselen ligger nå hos selgeren. Åpne selgervisningen her, eller i en ny fane for å se kunde og selger side om side.</p><p class="row-btns"><a class="btn secondary" href="#/selger/${r.id}">Åpne i selgervisningen</a><a class="btn ghost" href="#/selger/${r.id}" target="_blank" rel="noopener">Åpne i ny fane</a></p></div>
    </section>`;
  }

  /* ---------- kassen og ordrebekreftelse ---------- */
  function checkout() {
    if (!S.use || !S.lines.length) return go('#/');
    const F = R.evaluate(S.lines, ctx()), st = R.status(F);
    const del = R.delivery(S.lines, new Date());
    const d = S.draft || {};
    const pickup = R.delivery(S.lines, new Date()).fromSupplier ? del.date : (() => { const x = new Date(); x.setDate(x.getDate() + (x.getDay() === 5 ? 3 : x.getDay() === 6 ? 2 : 1)); return x; })();
    const own = S.lines.filter(l => l.owned).length;
    return `<section class="form-page checkout">
      <p><a href="#/pakke" class="back">Tilbake til pakken</a></p>
      <h1 tabindex="-1">Kassen</h1>
      <div class="co-grid"><div class="co-main">
      ${st !== 'ok' ? `<div class="note warn">${led(st === 'feil' ? 'bad' : 'warn')}<p>${st === 'kontroller' ? 'Utstyret du har fra før, er ikke kontrollert av en selger. Du kan bestille, men vi anbefaler å ' : 'Pakken mangler noe for å kunne kobles sammen. Du kan bestille, men vi anbefaler å '}<a href="${st === 'kontroller' ? '#/sporsmal' : '#/pakke'}">${st === 'kontroller' ? 'sende den til en selger først' : 'se på pakken igjen'}</a>.</p></div>` : ''}
      <form id="coform" novalidate>
        <fieldset class="field"><legend>Levering</legend>
          <label class="radio"><input type="radio" name="ship" value="hjem" ${(d.ship || 'hjem') === 'hjem' ? 'checked' : ''}> <span><strong>Hjemlevering</strong> ${dateText(del.date)}</span></label>
          <label class="radio"><input type="radio" name="ship" value="butikk" ${d.ship === 'butikk' ? 'checked' : ''}> <span><strong>Hent i butikken i Grimstad</strong> fra ${dateText(pickup)}</span></label>
        </fieldset>
        <div class="field"><label for="c-name">Navn</label><input id="c-name" name="name" autocomplete="name" required value="${esc(d.name || '')}" aria-describedby="e-cname"><p class="err" id="e-cname" hidden>Skriv navnet ditt.</p></div>
        <div class="field"><label for="c-mail">E-post</label><input id="c-mail" name="email" type="email" autocomplete="email" spellcheck="false" required value="${esc(d.email || '')}" aria-describedby="e-cmail"><p class="err" id="e-cmail" hidden>Skriv en e-postadresse, for eksempel navn@eksempel.no. Ordrebekreftelsen sendes hit.</p></div>
        <p class="consent">Betaling er ikke med i prototypen. <strong>Ingenting sendes.</strong> Bestillingen lagres bare i denne nettleseren, og ordrebekreftelsen vises i demo-innboksen.</p>
        <button class="btn primary big" type="submit">Fullfør bestillingen</button>
      </form></div>
      <aside class="co-side" aria-labelledby="co-h">
        <h2 id="co-h">Din bestilling</h2>
        <p class="co-what">${esc(USES[S.use].short)}: ${esc(USES[S.use].levels[S.level].n)}, ${R.itemCount(S.lines)} deler${own ? `, pluss ${own} du har fra før` : ''}</p>
        <ul class="co-items">${S.lines.filter(l => !l.owned).map(l => `<li>${photo(P(l.id).kind, 44)}<span>${l.q > 1 ? l.q + ' × ' : ''}${esc(P(l.id).n)}</span><span class="num">${kr(P(l.id).p * l.q)}</span></li>`).join('')}</ul>
        <p class="co-line"><span>Totalt</span><span class="co-total">${kr(R.total(S.lines))}</span></p>
        <p class="co-fine">14 dagers angrerett. Koblingsskjemaet følger med i ordrebekreftelsen.</p>
      </aside></div></section>`;
  }
  function submitCheckout(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    const bad = [];
    const chk = (id, isBad) => { const e = $('#e-' + id); e.hidden = !isBad; e.previousElementSibling.setAttribute('aria-invalid', String(isBad)); if (isBad) bad.push(id); };
    chk('cname', !String(data.name || '').trim());
    chk('cmail', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email || '').trim()));
    if (bad.length) { $(bad[0] === 'cname' ? '#c-name' : '#c-mail').focus(); return; }
    const del = R.delivery(S.lines, new Date());
    let date = del.date;
    if (data.ship === 'butikk' && !del.fromSupplier) { date = new Date(); date.setDate(date.getDate() + (date.getDay() === 5 ? 3 : date.getDay() === 6 ? 2 : 1)); }
    S.draft = Object.assign({}, S.draft, { name: data.name, email: data.email, ship: data.ship });
    let no; do { no = 'EM-' + (48000 + Math.floor(Math.random() * 1999)); } while (S.orders.some(o => o.id === no));
    const order = { id: no, created: new Date(), status: 'ny', resolved: Object.assign({}, S.resolved), name: data.name.trim(), email: data.email.trim(), ship: data.ship, date,
      total: R.total(S.lines), lines: S.lines.map(l => Object.assign({}, l)), use: S.use, level: S.level, owned: new Set(S.owned), notes: Object.assign({}, S.notes),
      fromRequest: S.fromRequest || null, log: [] };
    S.orders.unshift(order); S.orderId = no; S.fromRequest = null;
    if (order.fromRequest) { const r = S.requests.find(x => x.id === order.fromRequest); if (r) r.status = 'bestilt'; }
    mail('ordre', order.email, no);
    track('purchase', { transaction_id: no, value: order.total, currency: 'NOK', item_list_name: S.use, items: R.itemCount(S.lines) });
    go('#/ordre');
  }
  function orderDone() {
    const o = S.orders.find(x => x.id === S.orderId);
    if (!o) return go('#/');
    const first = o.name.split(' ')[0];
    const sent = new Date(o.date); do { sent.setDate(sent.getDate() - 1); } while (sent.getDay() % 6 === 0);
    return `<section class="done">
      <h1 tabindex="-1">Takk for bestillingen, ${esc(first)}</h1>
      <p class="muted">Ordrenummer <span translate="no">${o.id}</span></p>
      <div class="keyfacts">
        <div><span>${o.ship === 'butikk' ? 'Klar til henting' : 'Levering'}</span><strong>${dateText(o.date)}</strong><small>${o.ship === 'butikk' ? 'Butikken i Grimstad. Ta med ordrenummeret.' : 'Hele pakken kommer samlet.'}</small></div>
        <div><span>Ordrebekreftelse sendt til</span><strong>${esc(o.email)}</strong><small>Kommer den ikke, sjekk søppelpost. <a href="#/epost/${mailFor('ordre', o.id)}">Se e-posten i demo-innboksen</a>.</small></div>
      </div>
      <div class="done-grid">
        <div><h2>Dette skjer nå</h2>
          <ol class="timeline">
            <li><strong>I dag</strong><span>Vi plukker pakken og sjekker at alt er med.</span></li>
            ${o.ship === 'butikk' ? '' : `<li><strong>${dateText(sent)}</strong><span>Pakken sendes. Du får sporingslenke på e-post.</span></li>`}
            <li><strong>${dateText(o.date)}</strong><span>${o.ship === 'butikk' ? 'Pakken er klar i butikken.' : 'Pakken kommer.'}</span></li>
          </ol>
          <p class="muted">Du har 14 dagers angrerett fra du mottar varene.</p></div>
        <div><h2>Når pakken kommer</h2><p>Koblingsskjemaet følger med i e-posten, så du ser hva som skal hvor.</p>
          ${chainHTML(R.chain(o.lines, { use: o.use, owned: o.owned, resolved: o.resolved }), { readonly: true })}</div>
      </div>
      <div class="proto-note"><p><strong>Se den andre siden av tjenesten.</strong> Bestillingen ligger nå hos selgeren, som plukker og sender pakken.</p><p class="row-btns"><a class="btn secondary" href="#/selger/ordre/${o.id}">Åpne bestillingen som selger</a><a class="btn ghost" href="#/" data-act="reset">Til forsiden</a></p></div>
    </section>`;
  }

  /* ---------- selgervisningen ---------- */
  const RSTAT = { ny: 'Ny', arbeid: 'Under arbeid', venter: 'Venter på kunde', tilbud: 'Tilbud sendt', endring: 'Ønsker endringer', godtatt: 'Godtatt', bestilt: 'Bestilt', avslatt: 'Avslått' };
  /* Et tilbud er låst når det er sendt: kunden ser alltid det samme som i e-posten. Ber kunden om endringer, åpnes det igjen. */
  const OFFER_DAYS = 14;
  const LOCKED = ['tilbud', 'godtatt', 'bestilt', 'avslatt'];
  const DECLINE = { pris: 'For dyrt', annet_sted: 'Fant det et annet sted', passer_ikke: 'Passer ikke det jeg trenger', trenger_ikke: 'Trenger det ikke lenger', annet: 'Annet' };
  const copyLines = L => (L || []).map(l => Object.assign({}, l));
  const offerLines = r => r.offered || r.work;
  const validTo = r => new Date(+(r.offerAt || r.received) + OFFER_DAYS * 864e5);
  const offerExpired = r => Date.now() > validTo(r);
  const sameLines = (a, b) => a.length === b.length && a.every(l => b.some(x => R.keyOf(x) === R.keyOf(l) && x.q === l.q));
  function lineDiff(prev, w) {
    return {
      added: w.filter(l => !l.owned && !prev.some(b => R.keyOf(b) === R.keyOf(l))),
      removed: prev.filter(b => !b.owned && !w.some(l => R.keyOf(l) === R.keyOf(b))),
      changed: w.filter(l => !l.owned && prev.some(b => R.keyOf(b) === R.keyOf(l) && b.q !== l.q)).map(l => ({ l, was: prev.find(b => R.keyOf(b) === R.keyOf(l)).q })),
    };
  }
  function reqFindings(r) { return r.work.length ? R.evaluate(r.work, { use: r.use, owned: r.owned, resolved: r.resolved }) : []; }
  function reqOpen(r) { return reqFindings(r).filter(f => !f.resolved && (f.level === 'feil' || f.level === 'kontroller')); }
  /* ---------- selgerens arbeidsliste ----------
   * Forespørsler og bestillinger samlet som saker. Hver sak har neste handling og frist, og det som haster mest, står øverst.
   * Søket finner kunder på navn, e-post, ordrenummer, produkt og tekst. Tasten / hopper til søkefeltet. */
  const H = 3600e3;
  const CTRL_NOUN = { R5: 'kundens mikrofon', R13: 'kundens lydkort eller mikser', R14: 'kundens høyttalere' };
  function cases() {
    const reqs = S.requests.map(r => {
      const open = reqOpen(r); let next, done = false, wait = false;
      if (r.status === 'venter') { next = 'Venter på svar fra kunden'; wait = true; }
      else if (r.status === 'tilbud') { next = 'Venter på svar på tilbudet'; wait = true; }
      else if (r.status === 'godtatt' || r.status === 'bestilt' || r.status === 'avslatt') { next = 'Ferdig'; done = true; }
      else if (r.status === 'endring') next = 'Lag nytt tilbud, kunden ønsker endringer';
      else if (r.other && !r.work.length) next = 'Sett sammen en pakke';
      else if (open.some(f => f.level === 'kontroller')) next = 'Kontroller ' + (CTRL_NOUN[open.find(f => f.level === 'kontroller').rule] || 'utstyret');
      else if (open.length) next = 'Rett pakken';
      else next = 'Send tilbud';
      return { kind: 'req', id: r.id, href: '#/selger/' + r.id, name: r.name, email: r.email, created: r.received, status: r.status,
        statusText: r.status === 'avslatt' && r.declined ? 'Avslått' + (r.declined.reason ? ': ' + lc(DECLINE[r.declined.reason]) : '') : RSTAT[r.status],
        since: r.status === 'endring' && r.changeAt ? r.changeAt : r.status === 'avslatt' && r.declined ? r.declined.at : r.received,
        next, done, wait, due: new Date(+(r.status === 'endring' && r.changeAt ? r.changeAt : r.received) + 24 * H), amount: R.total(offerLines(r)), isNew: r.status === 'ny' || (r.status === 'endring' && !r.changeSeen),
        what: r.other ? 'Fritekst, ingen pakke' : USES[r.use].short + ', ' + USES[r.use].levels[r.level].n,
        text: [r.question, ...(r.changes || []).map(c => c.text), r.declined ? r.declined.comment : '', ...r.work.map(l => P(l.id).n)].join(' ') };
    });
    const ords = S.orders.map(o => {
      const open = orderOpen(o); let next, done = false, wait = false;
      if (o.status === 'sendt' || o.status === 'klar') { next = 'Ferdig'; done = true; }
      else if (o.status === 'venter') { next = 'Venter på svar fra kunden'; wait = true; }
      else if (open.length) next = 'Kontroller ' + (CTRL_NOUN[open[0].rule] || 'utstyret') + ' før plukking';
      else if (o.status === 'plukket') next = o.ship === 'butikk' ? 'Gjør klar til henting' : 'Send pakken';
      else next = 'Plukk pakken';
      return { kind: 'ord', id: o.id, href: '#/selger/ordre/' + o.id, name: o.name, email: o.email, created: o.created, status: o.status, statusText: OSTAT[o.status],
        next, done, wait, due: new Date(+o.created + 24 * H), amount: o.total, isNew: o.status === 'ny',
        what: o.id + ', ' + USES[o.use].short + ', ' + USES[o.use].levels[o.level].n, text: o.lines.map(l => P(l.id).n).join(' ') };
    });
    return [...reqs, ...ords];
  }
  const VIEWS = [
    ['handling', 'Krever handling', c => !c.done && !c.wait],
    ['nye', 'Nye', c => c.isNew],
    ['venter', 'Venter på kunde', c => c.wait],
    ['foresporsler', 'Forespørsler', c => c.kind === 'req' && !c.done],
    ['ordre', 'Bestillinger', c => c.kind === 'ord' && !c.done],
    ['ferdig', 'Ferdige', c => c.done],
    ['alle', 'Alle saker', () => true],
  ];
  function slaHTML(c) {
    if (c.done || c.wait) return '<span class="sla calm">–</span>';
    const rem = c.due - Date.now(), h = Math.round(Math.abs(rem) / H);
    if (rem < 0) return `<span class="sla late">${led('bad')}Over fristen${h ? ' med ' + h + ' t' : ''}</span>`;
    if (rem < 4 * H) return `<span class="sla soon">${led('warn')}${h < 1 ? 'Under 1 t' : h + ' t'} igjen</span>`;
    return `<span class="sla calm">${h} t igjen</span>`;
  }
  const hl = (t, q) => { const e = esc(t); if (!q) return e; const i = e.toLowerCase().indexOf(esc(q).toLowerCase()); return i < 0 ? e : e.slice(0, i) + '<mark>' + e.slice(i, i + esc(q).length) + '</mark>' + e.slice(i + esc(q).length); };
  function caseRows() {
    const view = VIEWS.find(v => v[0] === (S.wsView || 'handling')) || VIEWS[0];
    const q = (S.wsQ || '').trim().toLowerCase();
    let list = cases().filter(view[2]);
    if (q) list = cases().filter(c => [c.name, c.email, c.id, c.what, c.text, c.next].join(' ').toLowerCase().includes(q));
    list.sort(view[0] === 'handling' && !q ? (a, b) => a.due - b.due : (a, b) => b.created - a.created);
    if (!list.length) return `<tr><td colspan="5" class="empty">${q ? `Ingen saker passer «${esc(S.wsQ)}». Søk på navn, e-post, ordrenummer eller produkt.` : 'Ingen saker her. Godt jobbet.'}</td></tr>`;
    return list.map(c => `<tr class="${c.isNew ? 'new' : ''}" data-href="${c.href}">
      <td class="who"><a href="${c.href}">${hl(c.name, q)}</a><small>${hl(c.email, q)}</small></td>
      <td class="kd"><span class="kind">${c.kind === 'req' ? 'Forespørsel' : 'Bestilling'}</span><br><small class="muted">${hl(c.what, q)}</small></td>
      <td class="next">${esc(c.next)}<small>${esc(c.statusText)}, ${ago(c.since || c.created)}</small></td>
      <td class="due">${slaHTML(c)}</td><td class="num">${c.amount ? kr(c.amount) : '–'}</td></tr>`).join('');
  }
  // Visning og søk står i adressen (#/selger?vis=nye&q=kari), så de kan deles, lagres og åpnes i ny fane.
  function listHref(view, q) {
    const p = new URLSearchParams();
    if (view && view !== 'handling') p.set('vis', view);
    if (q) p.set('q', q);
    const qs = p.toString();
    return '#/selger' + (qs ? '?' + qs : '');
  }
  function sellerInbox(m, forced) {
    const qp = new URLSearchParams(location.hash.split('?')[1] || '');
    S.wsView = forced || (VIEWS.some(v => v[0] === qp.get('vis')) ? qp.get('vis') : 'handling');
    S.wsQ = qp.get('q') || '';
    const all = cases(), act = all.filter(VIEWS[0][2]);
    const late = act.filter(c => c.due < Date.now()).length;
    const cur = S.wsView;
    return `<section class="seller ws">
      <nav class="ws-nav" aria-label="Visninger"><h2>Visninger</h2>${VIEWS.map(([id, n, f]) => { const k = all.filter(f).length; return `<a href="${listHref(id)}" data-v="${id}"${cur === id ? ' aria-current="page"' : ''} class="${id === 'handling' && late ? 'hot' : ''}">${n}<span>${k}</span></a>`; }).join('')}
        <a href="#/epost">E-post til kunder<span>${S.mails.length}</span></a></nav>
      <div class="ws-main">
        <div class="ws-head"><h1 tabindex="-1">${esc((VIEWS.find(v => v[0] === cur) || VIEWS[0])[1])}</h1>
          <button type="button" class="btn small primary ws-new" data-act="staffstart">Ny pakke med kunde i butikken</button>
          <label class="ws-search"><span class="sr-only">Søk i saker</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="search" id="wsq" name="q" data-act="wsq" value="${esc(S.wsQ || '')}" placeholder="Søk på kunde, e-post, ordrenr. eller produkt…" autocomplete="off" spellcheck="false"><kbd aria-hidden="true">/</kbd></label></div>
        <div class="ws-sum"><div><strong>${act.length}</strong><span>krever handling</span></div><div><strong>${late}</strong><span>over fristen<span class="hide-m"> (én arbeidsdag)</span></span></div><div><strong>${kr(all.filter(c => !c.done).reduce((a, c) => a + c.amount, 0))}</strong><span>i arbeid</span></div></div>
        <table class="inbox"><thead><tr><th scope="col">Kunde</th><th scope="col">Gjelder</th><th scope="col">Neste handling</th><th scope="col">Frist</th><th scope="col" class="num">Verdi</th></tr></thead>
        <tbody id="caselist">${caseRows()}</tbody></table>
      </div></section>`;
  }
  function historyHTML(email, curId) {
    const ev = [...cases().filter(c => c.email === email).map(c => ({ at: c.created, html: c.id === curId ? `<span class="cur">${esc(c.kind === 'req' ? 'Forespørsel' : c.what)} (denne)</span>` : `<a href="${c.href}">${esc(c.kind === 'req' ? 'Forespørsel: ' + c.what : c.what)}</a>` })),
      ...S.mails.filter(m => m.to === email).map(m => ({ at: m.at, html: `<a href="#/epost/${m.id}">E-post: ${esc(mailContent(m).subject)}</a>` }))].sort((a, b) => b.at - a.at);
    return `<details class="hist-d"><summary>Kundehistorikk <span>${ev.length}</span></summary><ul class="hist">${ev.map(e => `<li><time>${ago(e.at)}</time><span>${e.html}</span></li>`).join('')}</ul></details>`;
  }
  function nextActHTML(id) {
    const c = cases().find(x => x.id === id);
    return c && !c.done ? `<div class="next-act">${led(c.wait ? 'off' : 'warn')}<div><span>Neste handling</span><strong>${esc(c.next)}</strong></div></div>` : '';
  }

  function custSaysHTML(r) {
    const c = r.changes && r.changes.length ? r.changes[r.changes.length - 1] : null;
    if (r.status === 'endring' && c) return `<div class="cust-says"><p class="cs-h">${led('warn')}<strong>Kunden ba om endringer</strong> <span class="muted">${ago(c.at)}</span></p><blockquote>${esc(c.text)}</blockquote><p class="muted">Endre pakken under, så lages et nytt svar automatisk. Kunden ser hva som er endret.</p></div>`;
    if (r.status === 'avslatt' && r.declined) { const d = r.declined;
      return `<div class="cust-says off"><p class="cs-h">${led('off')}<strong>Kunden avslo tilbudet</strong> <span class="muted">${ago(d.at)}</span></p><p>Grunn: ${d.reason ? esc(DECLINE[d.reason]) : 'ikke oppgitt'}</p>${d.comment ? `<blockquote>${esc(d.comment)}</blockquote>` : ''}<p class="muted">Saken er avsluttet, og kunden får ingen påminnelser. Kunden kan fortsatt godta tilbudet frem til ${dateText(validTo(r))}.</p></div>`; }
    return '';
  }

  function sellerOptions(f, r) {
    if (f.rule === 'R5') return [
      { k: 'ok', n: 'Gir nok signal', log: 'Kontrollerte mikrofonen din: den gir nok signal, så du trenger ikke inline-forsterker.' },
      { k: 'fix', n: 'Legg til inline-forsterker', add: [['inamp', 1]], log: 'La til inline-forsterker, fordi mikrofonen din gir lite signal.' },
      { k: 'ask', n: 'Spør kunden', ask: 'Hvilken mikrofon har du? Modellnavnet står ofte under eller bak på mikrofonen.' }];
    if (f.rule === 'R13') return [
      { k: 'ok', n: 'Passer', log: 'Kontrollerte lydkortet eller mikseren din: den har nok innganger og det som trengs.' },
      { k: 'fix', n: `Bytt til ${r.use === 'live' ? 'mikser' : 'lydkort'} fra oss`, remove: 'egen_iface#egen', add: [[r.use === 'live' ? (R.count(r.work, 'xlrmic') > 4 ? 'mix12' : 'mix6') : (R.count(r.work, 'xlrmic') > 2 ? 'iface4' : 'iface2'), 1]], log: `Byttet ut ${r.use === 'live' ? 'mikseren' : 'lydkortet'} ditt, fordi det ikke har nok innganger.` },
      { k: 'ask', n: 'Spør kunden', ask: `Hvilket ${r.use === 'live' ? 'mikser' : 'lydkort'} har du? Modellnavnet står ofte foran eller under.` }];
    if (f.rule === 'R14') {
      const add = r.use === 'live' ? [['pa10', 2]] : [['mon5', 1]];
      return [
        { k: 'ok', n: 'Aktive, passer', log: 'Kontrollerte høyttalerne dine: de er aktive og kan brukes.' },
        { k: 'fix', n: r.use === 'live' ? 'Passive: legg til aktive PA' : 'Bytt til monitorer fra oss', remove: 'egen_spk#egen', add, log: r.use === 'live' ? 'Høyttalerne dine er passive og trenger egen forsterker. Jeg har lagt til to aktive PA-høyttalere i stedet, som er enklere å rigge.' : 'La til studiomonitorer i stedet for høyttalerne dine.' },
        { k: 'ask', n: 'Spør kunden', ask: 'Har høyttalerne egen strømkabel, og står det «active» eller «powered» bak på dem?' }];
    }
    return [];
  }

  function replyDraft(r) {
    const first = r.name.split(' ')[0];
    const asks = r.decisions.filter(d => d.ask);
    if (r.status === 'endring' && r.offered && !asks.length) {
      const d = lineDiff(r.offered, r.work), diff = R.total(r.work) - R.total(r.offered);
      const lines = [...d.added.map(l => `La til ${l.q > 1 ? l.q + ' × ' : ''}${lc(P(l.id).n)}.`), ...d.removed.map(l => `Tok ut ${lc(P(l.id).n)}.`), ...d.changed.map(c => `Endret antall ${lc(P(c.l.id).n)} fra ${c.was} til ${c.l.q}.`)];
      if (!lines.length) return `Hei ${first}!\n\nTakk for svaret ditt.\n\n\n\nHilsen Ida i butikken`;
      return `Hei ${first}!\n\nTakk for svaret ditt. Jeg har endret tilbudet:\n\n${lines.map(x => '– ' + x).join('\n')}\n\nTotalt blir det ${kr(R.total(r.work))}${diff ? `, ${kr(Math.abs(diff))} ${diff < 0 ? 'mindre' : 'mer'} enn i forrige tilbud` : ''}, og pakken kan leveres ${dateText(R.delivery(r.work, new Date()).date)}. Godtar du tilbudet, sender vi den med en gang.\n\nHilsen Ida i butikken`;
    }
    if (asks.length) return `Hei ${first}!\n\nTakk for forespørselen. Før jeg kan sende et tilbud, trenger jeg å vite litt mer:\n\n${asks.map(a => '– ' + a.ask).join('\n')}\n\nSvar på denne e-posten, så setter jeg sammen pakken.\n\nHilsen Ida i butikken`;
    const base = r.lines, w = r.work;
    if (!w.length) return `Hei ${first}!\n\nTakk for forespørselen. Jeg setter sammen et forslag og sender det til deg så snart som mulig.\n\nHilsen Ida i butikken`;
    const added = w.filter(l => !l.owned && !base.some(b => b.id === l.id && !b.owned));
    const removed = base.filter(b => !b.owned && !w.some(l => l.id === b.id && !l.owned));
    const changed = w.filter(l => !l.owned && base.some(b => b.id === l.id && !b.owned && b.q !== l.q));
    const lines = !base.length ? [`Satt sammen en pakke med utgangspunkt i ${lc(USES[r.use].short)} (${USES[r.use].levels[r.level].n}): ${w.map(l => (l.q > 1 ? l.q + ' × ' : '') + lc(P(l.id).n)).join(', ')}.`] : [...r.decisions.filter(d => d.log).map(d => d.log),
      ...added.filter(l => !r.decisions.some(d => d.add && d.add.some(a => a[0] === l.id))).map(l => `La til ${l.q > 1 ? l.q + ' × ' : ''}${lc(P(l.id).n)}.`),
      ...removed.map(l => `Tok ut ${lc(P(l.id).n)}.`), ...changed.map(l => `Endret antall ${lc(P(l.id).n)} til ${l.q}.`)];
    const del = R.delivery(w, new Date());
    // Så lenge noe fortsatt må kontrolleres, lover ikke utkastet at alt passer.
    const pending = reqFindings(r).some(f => !f.resolved && f.level === 'kontroller');
    return `Hei ${first}!\n\nTakk for forespørselen. Jeg har sett over ${r.other ? 'det du skrev, og satt sammen en pakke' : 'pakken din'}.\n\n${lines.length ? lines.map(x => '– ' + x).join('\n') + '\n\n' : pending ? '' : 'Alt passer sammen, så jeg har ikke endret noe.\n\n'}Totalt blir det ${kr(R.total(w))}, og pakken kan leveres ${dateText(del.date)}. Godtar du tilbudet, sender vi den med en gang.\n\nHilsen Ida i butikken`;
  }

  function sellerDetail(m) {
    const r = S.requests.find(x => x.id === m[1]);
    if (!r) return go('#/selger');
    if (r.status === 'ny') { r.status = 'arbeid'; }
    if (r.status === 'endring') r.changeSeen = true;
    const locked = LOCKED.includes(r.status), revising = r.status === 'endring' && !!r.offered;
    const F = reqFindings(r);
    const open = F.filter(f => !f.resolved && (f.level === 'feil' || f.level === 'kontroller'));
    const ctrl = F.filter(f => f.level === 'kontroller');
    const fixes = F.filter(f => f.level === 'feil' || f.level === 'advarsel');
    const asking = r.decisions.some(d => d.ask);
    const base = revising ? r.offered : r.lines, w = locked ? offerLines(r) : r.work;
    const removed = base.filter(b => !w.some(l => R.keyOf(l) === R.keyOf(b)));
    const unchanged = revising && sameLines(r.work, r.offered) && r.replyAuto;
    if (r.reply == null || r.replyAuto) { r.reply = replyDraft(r); r.replyAuto = true; }
    const ownNames = [...r.owned].map(k => { const o = OWN.find(x => x.k === k); return o ? o.n + (r.notes[k] ? ` («${r.notes[k]}»)` : '') : k; });
    const canSend = !open.length && w.length && !unchanged;
    const del = w.length ? R.delivery(w, new Date()) : null;
    return `<section class="seller sd">
      <p><a href="${listHref(S.wsView, S.wsQ)}" class="back">Arbeidslisten</a></p>
      <div class="sd-head"><h1 tabindex="-1">${esc(r.name)}</h1><span class="rs rs-${r.status}">${RSTAT[r.status]}</span></div>
      ${nextActHTML(r.id)}
      ${custSaysHTML(r)}
      <div class="sd-grid">
        <section class="panel sd-need" aria-labelledby="sdn"><h2 id="sdn">Kunden</h2>
          <dl>
            <div><dt>Gjelder</dt><dd>${r.other ? 'Fritekst, ingen pakke valgt' + (r.seen ? ` (så på pakkene for ${esc(lc(USES[r.seen].short))})` : '') : esc(USES[r.use].n) + ', ' + esc(USES[r.use].levels[r.level].n)}</dd></div>
            <div><dt>Erfaring</dt><dd>${r.exp ? esc(EXP.find(e => e.k === r.exp).n) : 'Ikke oppgitt'}</dd></div>
            ${r.source === 'butikk' ? '<div><dt>Kilde</dt><dd>Satt sammen i butikken</dd></div>' : ''}
            <div><dt>Har fra før</dt><dd>${ownNames.length ? esc(ownNames.join(', ')) : 'Ingenting oppgitt'}</dd></div>
            <div><dt>Budsjett</dt><dd>${r.budget ? kr(r.budget) : 'Ikke oppgitt'}</dd></div>
            <div><dt>E-post</dt><dd>${esc(r.email)}</dd></div>
          </dl>
          ${r.question ? `<blockquote>${esc(r.question)}</blockquote>` : ''}
          ${historyHTML(r.email, r.id)}
        </section>
        <section class="panel sd-pkg" aria-labelledby="sdp"><h2 id="sdp">Pakken</h2>
          ${!w.length ? `<div class="sd-empty"><p>Kunden har ikke valgt en pakke. Start fra en pakkemal og tilpass den.</p>
            <div class="row-form"><label for="tpl" class="sr-only">Pakkemal</label><select id="tpl">${Object.values(USES).map(u => u.levels.map((lv, i) => `<option value="${u.key}:${i}" ${u.key === 'studio' && i === 0 ? 'selected' : ''}>${esc(u.short)}: ${esc(lv.n)} (${kr(R.total(R.fromTemplate(lv.items)))})</option>`).join('')).join('')}</select>
            <button type="button" class="btn small primary" data-act="tpl" data-id="${r.id}">Bruk malen</button></div></div>` : `
          ${ctrl.length ? `<h3 class="sd-sub">Må sjekkes av deg</h3><ul class="findings">${ctrl.map(f => `<li class="fd fd-kontroller${f.resolved ? ' resolved' : ''}">${led(f.resolved ? 'ok' : 'warn')}<div>
              <p class="fd-label">${f.resolved ? 'Kontrollert' : 'Må kontrolleres'}</p><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p>
              ${f.resolved ? `<p class="muted">${esc(r.decisions.find(d => d.rule === f.rule && d.log) ? r.decisions.find(d => d.rule === f.rule).log : 'Kontrollert.')}</p>` : `<div class="fd-acts">${sellerOptions(f, r).map(o => `<button type="button" class="btn small ${o.k === 'ask' ? 'ghost' : 'secondary'}" data-act="decide" data-id="${r.id}" data-rule="${f.rule}" data-k="${o.k}" data-fid="dec-${f.rule}-${o.k}">${esc(o.n)}</button>`).join('')}</div>`}
            </div></li>`).join('')}</ul>` : ''}
          ${r.decisions.filter(d => d.done && !ctrl.some(f => f.rule === d.rule)).map(d => `<p class="sd-done">${led('ok')}${esc(d.log)}</p>`).join('')}
          ${fixes.length ? `<ul class="findings">${fixes.map(f => `<li class="fd fd-${f.level}">${led(f.level === 'feil' ? 'bad' : 'warn')}<div><p class="fd-label">${f.level === 'feil' ? 'Kan ikke kobles' : 'Mangler'}</p><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p>
              ${f.fix && !locked ? `<div class="fd-acts"><button type="button" class="btn small primary" data-act="sfix" data-id="${r.id}" data-fix='${esc(JSON.stringify(f.fix))}' data-fid="sfix-${f.rule}">${f.fix.type === 'swap' ? 'Bytt til' : 'Legg til'} ${esc(lc(P(f.fix.id).n))}</button></div>` : ''}</div></li>`).join('')}</ul>` : ''}
          <div class="tablewrap"><table class="sd-items"><thead><tr><th scope="col">Del</th><th scope="col">Antall</th><th scope="col" class="num">Pris</th><th scope="col"><span class="sr-only">Handlinger</span></th></tr></thead><tbody>
          ${w.map(l => {
            const k = R.keyOf(l), b = base.find(x => R.keyOf(x) === k);
            const cls = !base.length ? '' : !b ? 'added' : b.q !== l.q ? 'changed' : '';
            return `<tr class="${cls}"><td><span class="sd-it">${ico(P(l.id).kind, 28)}<span>${esc(P(l.id).n)}${cls === 'added' ? ' <span class="tag auto">Lagt til</span>' : cls === 'changed' ? ` <span class="tag">Var ${b.q}</span>` : ''}</span></span></td>
              <td>${l.owned ? 'Kundens' : locked ? l.q : `<span class="stepper sm" role="group" aria-label="Antall ${esc(lc(P(l.id).n))}"><button type="button" data-act="sqty" data-id="${r.id}" data-key="${esc(k)}" data-d="-1" aria-label="Én færre" data-fid="sq-${esc(k)}-m">−</button><output>${l.q}</output><button type="button" data-act="sqty" data-id="${r.id}" data-key="${esc(k)}" data-d="1" aria-label="Én til" data-fid="sq-${esc(k)}-p">+</button></span>`}</td>
              <td class="num">${l.owned ? '–' : kr(P(l.id).p * l.q)}</td>
              <td>${l.owned || locked ? '' : `<button type="button" class="btn tiny ghost" data-act="srm" data-id="${r.id}" data-key="${esc(k)}" aria-label="Fjern ${esc(lc(P(l.id).n))}" data-fid="srm-${esc(k)}">Fjern</button>`}</td></tr>`;
          }).join('')}
          ${removed.map(b => `<tr class="removed"><td><span class="sd-it">${ico(P(b.id).kind, 28)}<span><s>${esc(P(b.id).n)}</s> <span class="tag">Fjernet</span></span></span></td><td>${b.owned ? 'Kundens' : b.q}</td><td class="num"><s>${b.owned ? '–' : kr(P(b.id).p * b.q)}</s></td><td></td></tr>`).join('')}
          </tbody></table></div>
          ${locked ? (r.status === 'tilbud' ? '<p class="sd-lock">Tilbudet er sendt og låst, så kunden ser det samme som i e-posten. Ber kunden om endringer, kan du endre det igjen.</p>' : '') : `<div class="row-form"><label for="addp" class="sr-only">Legg til produkt</label><select id="addp"><option value="">Legg til produkt …</option>${Object.entries(PRODUCTS).map(([id, p]) => `<option value="${id}">${esc(p.n)} (${kr(p.p)})</option>`).join('')}</select><button type="button" class="btn small secondary" data-act="sadd" data-id="${r.id}">Legg til</button></div>`}
          <p class="sd-total">${base.length ? `${revising ? 'Forrige tilbud' : 'Kunden valgte'} ${kr(R.total(base))}. ` : ''}${locked ? 'Sendt tilbud' : revising ? 'Nytt tilbud' : 'Tilbudet'}: <strong>${kr(R.total(w))}</strong>${base.length && R.total(w) !== R.total(base) ? ` (${signed(R.total(w) - R.total(base))})` : ''}. Levering ${dateText(del.date)}.</p>
          ${r.budget && R.total(w) > r.budget && !locked ? `<p class="sd-over">${led('warn')}Over budsjettet kunden oppga (${kr(r.budget)}) med ${kr(R.total(w) - r.budget)}. Forklar hvorfor i svaret, eller foreslå noe rimeligere.</p>` : ''}`}
        </section>
        <section class="panel sd-reply" aria-labelledby="sdr"><h2 id="sdr">${locked ? 'Sendt til kunden' : revising ? 'Nytt tilbud til kunden' : 'Svar til kunden'}</h2>
          ${locked ? `<div class="sent-msg">${esc(r.offerText || '').replace(/\n/g, '<br>')}</div>
          <p class="sd-sent">${led('ok')}<span>Tilbud sendt ${r.offerAt ? ago(r.offerAt) : ''}. Gjelder til ${dateText(validTo(r))}. <a href="#/tilbud/${r.id}">Se tilbudet slik kunden ser det</a></span></p>
          <p><a class="btn secondary wide" href="#/presentasjon/${r.id}">Presenter for kunden</a></p>` : `
          <label for="reply" class="sr-only">Melding</label>
          <textarea id="reply" name="reply" rows="12" data-act="reply" data-id="${r.id}">${esc(r.reply)}</textarea>
          <p><button type="button" class="btn link" data-act="redraft" data-id="${r.id}">Lag nytt utkast fra endringene</button></p>
          ${asking ? `<button type="button" class="btn primary wide" data-act="sendask" data-id="${r.id}">Send spørsmålet til kunden</button>` : `
          ${!canSend ? `<div class="guard" id="guard">${led('warn')}<div><strong>${revising ? 'Det nye tilbudet' : 'Tilbudet'} kan sendes når alt er avklart.</strong><ul>${!w.length ? '<li>Pakken er tom.</li>' : open.map(f => `<li>${esc(f.title)}</li>`).join('')}${unchanged ? '<li>Pakken er lik forrige tilbud. Endre den, eller skriv til kunden hvorfor den bør være som den er.</li>' : ''}</ul></div></div>` : ''}
          <button type="button" class="btn primary wide" data-act="sendoffer" data-id="${r.id}" ${canSend ? '' : 'aria-disabled="true" aria-describedby="guard"'}>${revising ? 'Send nytt tilbud' : 'Send tilbud'}</button>`}`}
        </section>
      </div></section>`;
  }

  /* ---------- kundens svar på tilbudet ----------
   * Tre like synlige valg: godta, be om endringer eller avslå. Grunnen til et avslag er valgfri. */
  const CHANGE_PREFILL = { pris: 'Kan tilbudet bli rimeligere? ', passer_ikke: 'Pakken passer ikke helt, fordi ' };
  const CHANGE_SUGG = [['Lavere pris', 'Kan det bli rimeligere?'], ['Har noe fra før', 'Jeg har allerede'], ['Bytte en del', 'Kan jeg få en annen'], ['Flere personer', 'Vi blir flere enn jeg skrev, så vi trenger utstyr til']];
  function offerView(m) {
    const r = S.requests.find(x => x.id === m[1]);
    if (!r || !offerLines(r).length) return go('#/selger');
    const w = offerLines(r), prev = r.prevOffered, base = prev || r.lines;
    const del = R.delivery(w, new Date()), first = r.name.split(' ')[0];
    const to = validTo(r), expired = offerExpired(r), st = r.status;
    const done = st === 'godtatt' || st === 'bestilt';
    const want = new URLSearchParams(location.hash.split('?')[1] || '').get('svar');
    if (want === 'avsla' || want === 'endre') { if (!S.offerPanel || S.offerPanel.id !== r.id || S.offerPanel.k !== want) S.offerPanel = { id: r.id, k: want, reason: null, comment: '', text: '' }; }
    else if (S.offerPanel && S.offerPanel.id === r.id) S.offerPanel = null;
    const pn = S.offerPanel && S.offerPanel.id === r.id ? S.offerPanel : null;
    const lastChange = r.changes && r.changes.length ? r.changes[r.changes.length - 1] : null;
    const exp = k => `aria-expanded="${pn && pn.k === k ? 'true' : 'false'}"`;
    const altBtns = (cls) => `<button type="button" class="btn ${cls}" data-act="offerpanel" data-id="${r.id}" data-k="endre" ${exp('endre')} aria-controls="offer-panel" data-fid="op-endre">Be om endringer</button>`;
    const diff = prev ? R.total(w) - R.total(prev) : 0;

    let state = '';
    if (done) state = `<p class="pk-status st-ok">${led('ok')}Du har godtatt tilbudet.</p>`;
    else if (st === 'avslatt') state = `<div class="offer-state"><p class="pk-status">${led('off')}Du avslo tilbudet ${dateText(r.declined.at)}.</p>
      ${expired ? `<p>Tilbudet har gått ut. Vil du likevel ha utstyret, kan du be om et nytt tilbud.</p><div class="row-btns">${altBtns('secondary')}</div>` : `<p>Ombestemt deg? Tilbudet gjelder fortsatt til ${dateText(to)}.</p>
      <div class="row-btns"><button type="button" class="btn secondary" data-act="accept" data-id="${r.id}">Godta likevel</button>${altBtns('ghost')}</div>`}</div>`;
    else if (st === 'endring') state = `<div class="offer-state"><p class="pk-status st-kontroller">${led('warn')}Du ba om endringer ${ago(lastChange.at)}.</p>
      <blockquote>${esc(lastChange.text)}</blockquote>
      <p>Selgeren sender deg et nytt tilbud på e-post, vanligvis innen én arbeidsdag. Tilbudet under gjelder til det nye kommer.</p>
      ${expired ? '' : `<div class="row-btns"><button type="button" class="btn secondary" data-act="accept" data-id="${r.id}">Godta dette tilbudet likevel</button></div>`}</div>`;
    else if (expired) state = `<div class="offer-state"><p class="pk-status">${led('off')}Tilbudet gjaldt til ${dateText(to)} og har gått ut.</p><p>Priser og lager kan ha endret seg siden. Be om et nytt tilbud, så sjekker selgeren pakken på nytt.</p><div class="row-btns">${altBtns('secondary')}</div></div>`;
    else state = `<div class="offer-acts">
        <button type="button" class="btn primary big" data-act="accept" data-id="${r.id}">Godta tilbudet og gå til kassen</button>
        <div class="offer-alt">${altBtns('ghost')}<button type="button" class="btn ghost" data-act="offerpanel" data-id="${r.id}" data-k="avsla" ${exp('avsla')} aria-controls="offer-panel" data-fid="op-avsla">Avslå tilbudet</button></div>
        <p class="offer-valid">Tilbudet gjelder til ${dateText(to)}. Å godta er ikke bindende. Du ser over alt i kassen før du bestiller.</p>
      </div>`;

    let panel = '';
    if (pn && pn.k === 'avsla' && st === 'tilbud' && !expired) panel = `<form id="declineform" class="offer-panel" data-id="${r.id}" novalidate aria-labelledby="dh">
        <h2 id="dh" tabindex="-1">Avslå tilbudet</h2>
        <fieldset class="field"><legend>Hvorfor passer det ikke? <span class="opt">(valgfritt)</span></legend>
          <p class="muted small-p">Svaret hjelper oss å lage bedre tilbud. Du får ingen oppfølging av det.</p>
          <div class="chips">${Object.entries(DECLINE).map(([k, n]) => `<label class="chip"><input type="radio" name="reason" value="${k}" ${pn.reason === k ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div></fieldset>
        <p class="offer-hint" data-hint="pris" ${pn.reason === 'pris' ? '' : 'hidden'}>Selgeren kan ofte lage en rimeligere pakke, for eksempel med færre deler eller uten det du har fra før. <button type="button" class="btn link" data-act="offerpanel" data-id="${r.id}" data-k="endre" data-prefill="pris">Be om et rimeligere tilbud</button></p>
        <p class="offer-hint" data-hint="passer_ikke" ${pn.reason === 'passer_ikke' ? '' : 'hidden'}>Selgeren kan endre pakken så den passer bedre. <button type="button" class="btn link" data-act="offerpanel" data-id="${r.id}" data-k="endre" data-prefill="passer_ikke">Be om endringer</button></p>
        <div class="field"><label for="d-com">Vil du si mer? <span class="opt">(valgfritt)</span></label><textarea id="d-com" name="comment" rows="3" data-act="dcomment">${esc(pn.comment || '')}</textarea></div>
        <div class="row-btns"><button type="submit" class="btn dark">Avslå tilbudet</button><button type="button" class="btn ghost" data-act="offerpanel" data-id="${r.id}" data-k="">Avbryt</button></div>
        <p class="muted small-p">Du får en bekreftelse på e-post. Ombestemmer du deg, kan du godta tilbudet frem til ${dateText(to)}.</p>
      </form>`;
    if (pn && pn.k === 'endre' && !done && st !== 'endring') panel = `<form id="changeform" class="offer-panel" data-id="${r.id}" novalidate aria-labelledby="ch-h2">
        <h2 id="ch-h2" tabindex="-1">${expired ? 'Be om et nytt tilbud' : 'Be om endringer'}</h2>
        <p class="muted small-p">Skriv hva du vil ha annerledes. Selgeren lager et nytt tilbud og svarer vanligvis innen én arbeidsdag.</p>
        <div class="sugg" role="group" aria-label="Forslag til tekst">${CHANGE_SUGG.map(([n, t]) => `<button type="button" class="chip-btn" data-act="csugg" data-t="${esc(t)}">${esc(n)}</button>`).join('')}</div>
        <div class="field"><label for="c-text">Hva vil du endre?</label><textarea id="c-text" name="text" rows="4" data-act="ctext" aria-describedby="e-ctext" placeholder="For eksempel: Vi er bare to, så vi trenger ikke fire mikrofoner…">${esc(pn.text || '')}</textarea>
          <p class="err" id="e-ctext" hidden>Skriv hva du vil endre, så vet selgeren hva som skal til.</p></div>
        <div class="row-btns"><button type="submit" class="btn primary">Send ønsket til selgeren</button><button type="button" class="btn ghost" data-act="offerpanel" data-id="${r.id}" data-k="">Avbryt</button></div>
      </form>`;

    return `<section class="offer narrow">
      <p class="proto-inline">Kundevisning av tilbudet, slik det kommer på e-post og på «Mine sider».</p>
      <h1 tabindex="-1">${(r.version || 1) > 1 ? 'Nytt tilbud til deg, ' : 'Tilbudet ditt, '}${esc(first)}</h1>
      <div class="offer-msg">${esc(r.offerText || r.reply).replace(/\n/g, '<br>')}</div>
      <p class="pk-status st-ok">${led('ok')}Kontrollert av en selger</p>
      <ul class="offer-items">${w.map(l => { const b = base.find(x => R.keyOf(x) === R.keyOf(l)); const isNew = !b && base.length; return `<li class="${isNew ? 'added' : ''}">${photo(P(l.id).kind, 56)}<span>${l.q > 1 ? l.q + ' × ' : ''}${esc(P(l.id).n)}${isNew ? ` <span class="tag auto">${prev ? 'Nytt i dette tilbudet' : 'Lagt til av selgeren'}</span>` : b && b.q !== l.q && !l.owned ? ` <span class="tag">Var ${b.q}</span>` : ''}</span><span class="num">${l.owned ? 'Din' : kr(P(l.id).p * l.q)}</span></li>`; }).join('')}
        ${base.filter(b => !b.owned && !w.some(l => R.keyOf(l) === R.keyOf(b))).map(b => `<li class="removed">${photo(P(b.id).kind, 56)}<span><s>${esc(P(b.id).n)}</s> <span class="tag">${prev ? 'Tatt ut' : 'Tatt ut av selgeren'}</span></span><span></span></li>`).join('')}</ul>
      <div class="co-sum"><p>Levering ${dateText(del.date)}</p><p class="co-total">${kr(R.total(w))}</p></div>
      ${prev && diff ? `<p class="offer-was">${kr(Math.abs(diff))} ${diff < 0 ? 'mindre' : 'mer'} enn forrige tilbud (${kr(R.total(prev))}).</p>` : ''}
      <div id="offer-panel-wrap">${state}</div>
      ${panel ? `<div id="offer-panel">${panel}</div>` : '<div id="offer-panel"></div>'}
      ${(st === 'endring' || st === 'avslatt') && !pn ? `<div class="proto-note"><p><strong>Se den andre siden av tjenesten.</strong> Svaret ditt ligger nå hos selgeren${st === 'endring' ? ', som lager et nytt tilbud' : ''}.</p><p class="row-btns"><a class="btn secondary" href="#/selger/${r.id}">Åpne saken som selger</a><a class="btn ghost" href="#/epost/${mailFor(st, r.id)}">Se e-posten</a></p></div>` : ''}
      <p class="muted">Lurer du på noe, svarer du bare på e-posten.</p>
    </section>`;
  }

  function submitDecline(form) {
    const r = S.requests.find(x => x.id === form.dataset.id); if (!r) return;
    const picked = form.querySelector('input[name=reason]:checked');
    const reason = picked ? picked.value : null, comment = String(form.comment.value || '').trim();
    r.status = 'avslatt'; r.declined = { at: new Date(), reason, comment };
    S.offerPanel = null; keepInUrl('#/tilbud/' + r.id);
    track('tilbud_avslatt', { reason: reason || 'ikke_oppgitt', value: R.total(offerLines(r)), currency: 'NOK' });
    mail('avslatt', r.email, r.id, { until: validTo(r) });
    render(); toast('Tilbudet er avslått. Du har fått en bekreftelse på e-post.');
  }
  function submitChange(form) {
    const r = S.requests.find(x => x.id === form.dataset.id); if (!r) return;
    const t = $('#c-text'), text = t.value.trim(), e = $('#e-ctext');
    e.hidden = !!text; t.setAttribute('aria-invalid', text ? 'false' : 'true');
    if (!text) { t.focus(); return; }
    r.status = 'endring'; r.changes = [...(r.changes || []), { at: new Date(), text }]; r.changeAt = new Date(); r.changeSeen = false; r.declined = null;
    r.work = copyLines(offerLines(r)); r.reply = null; r.replyAuto = true;
    S.offerPanel = null; keepInUrl('#/tilbud/' + r.id);
    track('tilbud_endring', { value: R.total(offerLines(r)), currency: 'NOK' });
    mail('endring', r.email, r.id, { text });
    render(); toast('Ønsket er sendt. Du får et nytt tilbud på e-post.');
  }

  /* ---------- bestillinger hos selgeren ---------- */
  const OSTAT = { ny: 'Ny', venter: 'Venter på kunde', plukket: 'Plukket', sendt: 'Sendt', klar: 'Klar til henting' };
  const orderFindings = o => R.evaluate(o.lines, { use: o.use, owned: o.owned, resolved: o.resolved || {} });
  const orderOpen = o => orderFindings(o).filter(f => !f.resolved && (f.level === 'feil' || f.level === 'kontroller'));
  function sellerOrders(m) { return sellerInbox(m, 'ordre'); }
  function sellerOrder(m) {
    const o = S.orders.find(x => x.id === m[1]);
    if (!o) return go('#/selger/ordre');
    const F = orderFindings(o), open = F.filter(f => !f.resolved && (f.level === 'feil' || f.level === 'kontroller'));
    const ctrl = F.filter(f => f.level === 'kontroller' || f.level === 'feil');
    const ownNames = [...o.owned].map(k => { const x = OWN.find(y => y.k === k); return x ? x.n + (o.notes && o.notes[k] ? ` («${o.notes[k]}»)` : '') : k; });
    const canShip = !open.length;
    const next = o.status === 'ny' || o.status === 'venter' ? 'plukk' : o.status === 'plukket' ? (o.ship === 'butikk' ? 'klar' : 'send') : null;
    return `<section class="seller sd">
      <p><a href="${listHref(S.wsView, S.wsQ)}" class="back">Arbeidslisten</a></p>
      <div class="sd-head"><h1 tabindex="-1">${o.id}: ${esc(o.name)}</h1><span class="rs rs-${o.status}">${OSTAT[o.status]}</span></div>
      ${nextActHTML(o.id)}
      <div class="sd-grid ord">
        <section class="panel sd-need" aria-labelledby="odn"><h2 id="odn">Kunden</h2>
          <dl>
            <div><dt>Pakke</dt><dd>${esc(USES[o.use].n)}, ${esc(USES[o.use].levels[o.level].n)}</dd></div>
            <div><dt>Levering</dt><dd>${o.ship === 'butikk' ? 'Hentes i butikken' : 'Hjemlevering'}, ${dateText(o.date)}</dd></div>
            <div><dt>Har fra før</dt><dd>${ownNames.length ? esc(ownNames.join(', ')) : 'Ingenting oppgitt'}</dd></div>
            <div><dt>E-post</dt><dd>${esc(o.email)}</dd></div>
            <div><dt>Bestilt</dt><dd>${ago(o.created)}${o.fromRequest ? ', etter tilbud fra selger' : ''}</dd></div>
          </dl>
          ${o.log && o.log.length ? `<h3 class="sd-sub sd-log">Logg</h3><ul class="olog">${o.log.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          ${historyHTML(o.email, o.id)}
        </section>
        <section class="panel sd-pkg" aria-labelledby="odp"><h2 id="odp">Pakken</h2>
          ${ctrl.length ? `<h3 class="sd-sub">Må sjekkes før pakken sendes</h3><ul class="findings">${ctrl.map(f => `<li class="fd fd-${f.level}${f.resolved ? ' resolved' : ''}">${led(f.resolved ? 'ok' : f.level === 'feil' ? 'bad' : 'warn')}<div>
              <p class="fd-label">${f.resolved ? 'Kontrollert' : 'Kunden kjøpte uten kontroll'}</p><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p>
              ${f.resolved ? '' : `<div class="fd-acts"><button type="button" class="btn small secondary" data-act="oresolve" data-id="${o.id}" data-rule="${f.rule}" data-fid="ores-${f.rule}">Kontrollert, passer</button><button type="button" class="btn small ghost" data-act="ocontact" data-id="${o.id}" data-rule="${f.rule}" data-fid="ocon-${f.rule}">Kontakt kunden</button></div>`}</div></li>`).join('')}</ul>` : ''}
          <div class="tablewrap"><table class="sd-items"><thead><tr><th scope="col">Del</th><th scope="col">Antall</th><th scope="col" class="num">Pris</th></tr></thead><tbody>
          ${o.lines.map(l => `<tr><td><span class="sd-it">${ico(P(l.id).kind, 28)}<span>${esc(P(l.id).n)}</span></span></td><td>${l.owned ? 'Kundens' : l.q}</td><td class="num">${l.owned ? '–' : kr(P(l.id).p * l.q)}</td></tr>`).join('')}
          </tbody></table></div>
          <p class="sd-total">Sum: <strong>${kr(o.total)}</strong></p>
          <div class="ship">
            ${!canShip ? `<div class="guard">${led('warn')}<div><strong>Pakken kan sendes når utstyret er avklart.</strong><ul>${open.map(f => `<li>${esc(f.title)}</li>`).join('')}</ul></div></div>` : ''}
            ${next === 'plukk' ? `<button type="button" class="btn primary" data-act="ostep" data-id="${o.id}" data-v="plukket" ${canShip ? '' : 'aria-disabled="true"'}>Merk som plukket</button>` : ''}
            ${next === 'send' ? `<button type="button" class="btn primary" data-act="ostep" data-id="${o.id}" data-v="sendt">Send pakken og varsle kunden</button>` : ''}
            ${next === 'klar' ? `<button type="button" class="btn primary" data-act="ostep" data-id="${o.id}" data-v="klar">Klar til henting, varsle kunden</button>` : ''}
            ${!next ? `<p class="sd-sent">${led('ok')}${o.status === 'sendt' ? 'Pakken er sendt, og kunden har fått e-post.' : 'Kunden har fått beskjed om at pakken er klar.'} <a href="#/epost">Se e-posten</a></p>` : ''}
          </div>
        </section>
        <section class="panel sd-chain" aria-labelledby="odk"><h2 id="odk">Koblingsskjema</h2>
          <p class="muted">Følger med i ordrebekreftelsen til kunden.</p>
          ${chainHTML(R.chain(o.lines, { use: o.use, owned: o.owned, resolved: o.resolved || {} }), { readonly: true })}
        </section>
      </div></section>`;
  }

  /* ---------- demo-innboks ---------- */
  function mailFor(type, ref) { const m = S.mails.find(x => x.type === type && x.ref === ref); return m ? m.id : ''; }
  function itemsTable(lines) {
    return `<table class="mail-items">${lines.map(l => `<tr><td>${photo(P(l.id).kind, 44)}</td><td>${l.q > 1 ? l.q + ' × ' : ''}${esc(P(l.id).n)}</td><td class="num">${l.owned ? 'Din' : kr(P(l.id).p * l.q)}</td></tr>`).join('')}</table>`;
  }
  const cta = (href, label, kind) => `<p class="mail-cta"><a class="btn ${kind || 'primary'} big" href="${esc(href)}">${esc(label)}</a></p>`;
  function mailContent(m) {
    const r = S.requests.find(x => x.id === m.ref), o = S.orders.find(x => x.id === m.ref);
    const first = (r || o || { name: '' }).name.split(' ')[0];
    switch (m.type) {
      case 'foresporsel': return { subject: 'Vi har mottatt forespørselen din', body: r ? `<p>Hei ${esc(first)}!</p><p>Takk for at du sendte ${r.other ? 'spørsmålet ditt' : 'pakken din'} til oss. En selger ser over ${r.other ? 'det du har skrevet' : 'den'}${r.other ? '' : ' og sjekker utstyret du har fra før'}, og svarer deg vanligvis innen én arbeidsdag.</p>${r.lines.length ? `<p><strong>${esc(USES[r.use].short)}: ${esc(USES[r.use].levels[r.level].n)}</strong></p>${itemsTable(r.lines)}` : `<blockquote>${esc(r.question)}</blockquote>`}<p>Ingenting er bindende før du har godtatt et tilbud.</p>` : '' };
      case 'sporsmal': return { subject: 'Et spørsmål om pakken din', body: `<div class="pre">${esc(m.text || '')}</div>` };
      case 'tilbud': { const items = m.items || (r ? offerLines(r) : []);
        return { subject: (m.v || 1) > 1 ? 'Nytt tilbud til deg' : 'Tilbudet ditt er klart', body: r ? `<div class="pre">${esc(m.text || r.offerText || r.reply || '')}</div>${itemsTable(items)}<p class="mail-total">Totalt ${kr(R.total(items))}</p>${cta('#/tilbud/' + r.id, 'Se tilbudet og svar')}<p class="muted">Tilbudet gjelder i ${OFFER_DAYS} dager. Du kan godta det, be om endringer eller avslå det.</p>` : '' }; }
      case 'endring': return { subject: 'Vi har fått ønsket ditt', body: `<p>Hei ${esc(first)}!</p><p>Takk for svaret. En selger ser på det du skrev, og sender deg et nytt tilbud, vanligvis innen én arbeidsdag.</p><blockquote>${esc(m.text || '')}</blockquote><p class="muted">Tilbudet du har fra før, gjelder til det nye kommer.</p>` };
      case 'avslatt': return { subject: 'Du har avslått tilbudet', body: `<p>Hei ${esc(first)}!</p><p>Takk for at du ga beskjed. Tilbudet er avslått, og vi sender deg ingen påminnelser om det.</p>${m.until ? `<p>Ombestemmer du deg, kan du fortsatt godta det frem til ${dateText(m.until)}.</p>${cta('#/tilbud/' + m.ref, 'Se tilbudet igjen', 'secondary')}` : ''}` };
      case 'ordre': return { subject: `Ordrebekreftelse ${m.ref}`, body: o ? `<p>Hei ${esc(first)}!</p><p>Takk for bestillingen. Her er det viktigste:</p><div class="mail-facts"><div><span>${o.ship === 'butikk' ? 'Klar til henting' : 'Levering'}</span><strong>${dateText(o.date)}</strong></div><div><span>Ordrenummer</span><strong>${o.id}</strong></div></div>${itemsTable(o.lines)}<p class="mail-total">Totalt ${kr(o.total)}</p><h3>Slik kobler du det opp</h3>${chainHTML(R.chain(o.lines, { use: o.use, owned: o.owned, resolved: o.resolved || {} }), { readonly: true })}<p class="muted">Du har 14 dagers angrerett fra du mottar varene.</p>` : '' };
      case 'sendt': return { subject: `Pakken din er sendt (${m.ref})`, body: o ? `<p>Hei ${esc(first)}!</p><p>Pakken din er på vei og kommer <strong>${dateText(o.date)}</strong>. Sporingslenken kommer fra fraktselskapet.</p><p>Koblingsskjemaet ligger i ordrebekreftelsen hvis du trenger det når du pakker ut.</p>` : '' };
      case 'klar': return { subject: `Pakken er klar til henting (${m.ref})`, body: o ? `<p>Hei ${esc(first)}!</p><p>Pakken din er klar i butikken i Industriveien 4 i Grimstad. Ta med ordrenummeret <strong>${o.id}</strong>.</p>` : '' };
      case 'kontakt': return { subject: 'Vi vil sjekke utstyret ditt før vi sender', body: `<div class="pre">${esc(m.text || '')}</div>` };
      case 'lagret': return { subject: 'Pakken din er lagret', body: `<p>Her er pakken du satte sammen: <strong>${esc(USES[m.use].short)}, ${esc(USES[m.use].levels[m.level].n)}</strong>, ${kr(m.total)}.</p><p>Knappen åpner akkurat denne pakken igjen, med utstyret du har fra før trukket fra.</p>${cta(m.link, 'Åpne pakken')}<p class="muted">Prisene kan ha endret seg når du åpner den igjen.</p>` };
      default: return { subject: '', body: '' };
    }
  }
  // Hvem e-posten gikk til, med navn hvis kunden finnes i forespørslene eller bestillingene.
  function personFor(email) {
    const hit = S.requests.find(r => r.email === email) || S.orders.find(o => o.email === email);
    return hit ? hit.name : email;
  }
  const initials = name => name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
  function snippet(html) {
    const t = html.replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim().replace(/^Hei [^!]{1,40}!\s*/, '');
    return t.length > 160 ? t.slice(0, 160) : t;
  }
  // Snarvei i demoen: fra e-posten til den samme saken i selgervisningen.
  function mailCase(m) {
    if (S.requests.some(r => r.id === m.ref)) return { href: '#/selger/' + m.ref, label: 'Åpne saken som selger' };
    if (S.orders.some(o => o.id === m.ref)) return { href: '#/selger/ordre/' + m.ref, label: 'Åpne bestillingen som selger' };
    return null;
  }
  const LOGO = '<svg viewBox="0 0 32 32" width="40" height="40" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#12604a"/><circle cx="16" cy="16" r="10" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="13" r="2" fill="#fff"/><circle cx="20" cy="13" r="2" fill="#fff"/><circle cx="16" cy="20" r="2" fill="#fff"/></svg>';
  function inbox(m) {
    const id = m && m[1];
    const cur = S.mails.find(x => x.id === id) || null;
    if (cur && !cur.read) cur.read = true;
    const c = cur ? mailContent(cur) : null, kase = cur ? mailCase(cur) : null;
    const unread = S.mails.filter(x => !x.read).length;
    const items = S.mails.map(x => {
      const cc = mailContent(x), who = personFor(x.to), on = x.id === id;
      return `<li><a href="#/epost/${x.id}" class="ml${on ? ' cur' : ''}${x.read ? '' : ' unread'}"${on ? ' aria-current="true"' : ''}>
        <span class="ml-av" aria-hidden="true">${esc(initials(who))}</span>
        <span class="ml-main"><span class="ml-top"><span class="ml-name">${x.read ? '' : '<span class="sr-only">Ulest: </span>'}${esc(who)}</span><time>${ago(x.at)}</time></span>
          <strong class="ml-sub">${esc(cc.subject)}</strong><span class="ml-snip">${esc(snippet(cc.body))}</span></span></a></li>`;
    }).join('');
    return `<section class="mailbox${cur ? ' has-cur' : ''}">
      <div class="mb-head"><h1 tabindex="-1">Demo-innboks</h1>
        <p class="muted">Slik ser e-postene ut for kunden. I prototypen sendes de ikke, men vises her.</p></div>
      <div class="mail-grid">
        <nav class="mail-pane" aria-label="E-poster">
          <p class="mp-head"><strong>Innboks</strong><span>${S.mails.length} e-poster${unread ? `, ${unread} ${plural(unread, 'ulest', 'uleste')}` : ''}</span></p>
          <ul class="mail-list">${items || '<li class="mail-none">Ingen e-poster ennå. Send en pakke til en selger, så kommer den første her.</li>'}</ul>
        </nav>
        <article class="mail-view"${c ? ' aria-labelledby="mv-h"' : ' aria-label="Ingen e-post valgt"'}>${c ? `
          <div class="mv-bar"><a href="#/epost" class="btn ghost small mv-back">Innboks</a><span class="mv-demo">Demo: ikke sendt</span>${kase ? `<a class="btn secondary small mv-case" href="${kase.href}">${kase.label}</a>` : ''}</div>
          <header class="mail-head"><h2 id="mv-h">${esc(c.subject)}</h2>
            <p class="mail-from">${LOGO}<span><strong translate="no">Evenstad Musikk</strong><span class="mf-to">til ${esc(personFor(cur.to))} &lt;${esc(cur.to)}&gt;</span></span><time datetime="${cur.at.toISOString()}">${cur.at.toLocaleString('nb-NO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time></p></header>
          <div class="mail-body">${c.body}</div>` : `
          <div class="mail-empty"><svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5 12 13l8.5-6.5"/></svg><p>Velg en e-post for å lese den.</p>${S.mails.length ? `<a class="btn secondary" href="#/epost/${(S.mails.find(x => !x.read) || S.mails[0]).id}">${unread ? 'Les den nyeste uleste' : 'Les den nyeste'}</a>` : ''}</div>`}
        </article>
      </div></section>`;
  }

  /* ---------- om anbefalingene ---------- */
  function about() {
    const GA = [
      ['view_promotion', 'Kunden ser inngangen til pakkegeneratoren', 'Hvor mange som ser tilbudet'],
      ['select_promotion', 'Kunden starter veiviseren', 'Andel som starter'],
      ['view_item_list', 'Kunden ser pakkeforslagene', 'Andel som fullfører veiviseren'],
      ['select_item', 'Kunden velger et nivå', 'Hvilke nivåer som velges'],
      ['add_to_cart / remove_from_cart', 'Kunden legger til, bytter eller fjerner deler', 'Hvor mye pakkene justeres'],
      ['pakkesjekk_varsel', 'Kunden prøver å fjerne en nødvendig del', 'Hvor ofte varselet hindrer en feil'],
      ['pakkesjekk_fiks', 'Kunden bruker et forslag fra pakkesjekken', 'Hvor ofte forslagene tas i bruk'],
      ['generate_lead', 'Kunden sender pakken eller et spørsmål til en selger', 'Antall forespørsler og selgertid'],
      ['tilbud_sendt / tilbud_godtatt', 'Selgeren sender tilbud, og kunden godtar', 'Hvor mange forespørsler som blir salg'],
      ['tilbud_endring / tilbud_avslatt', 'Kunden ber om endringer eller avslår, med valgfri grunn', 'Hvorfor tilbud ikke blir salg, og hva som bør endres'],
      ['begin_checkout / purchase', 'Kunden går til kassen og fullfører', 'Konvertering og ordreverdi'],
    ];
    return `<section class="about narrow-wide">
      <h1 tabindex="-1">Slik fungerer anbefalingene</h1>
      <p class="lead small">Pakkegeneratoren gjetter ikke. Pakkene er satt sammen av selgere, og en fast regelsjekk kontrollerer at delene passer sammen. Det som ikke kan avgjøres med regler, går til et menneske.</p>
      <h2>Pakkene</h2>
      <p>For hvert bruksområde finnes tre pakkemaler, satt sammen av selgerne ut fra det de anbefaler i butikken. Utstyret du har fra før, trekkes fra, og pakkesjekken fyller inn det som da mangler. Produktene i prototypen er generiske, og prisene er eksempler.</p>
      <h2>Pakkesjekken</h2>
      <p>Hver regel er skrevet ut på forhånd og testet automatisk. Den samme sjekken brukes på kundesiden og i selgervisningen.</p>
      <div class="tablewrap"><table class="rules"><thead><tr><th scope="col">Regel</th><th scope="col">Når</th><th scope="col">Hva skjer</th><th scope="col">Nivå</th></tr></thead><tbody>
        ${R.RULES.map(x => `<tr><td>${x.id}</td><td>${esc(x.when)}</td><td>${esc(x.then)}</td><td><span class="lvl lvl-${x.level}">${{ feil: 'Kan ikke kobles', advarsel: 'Mangler', kontroller: 'Må kontrolleres', info: 'Til info' }[x.level]}</span></td></tr>`).join('')}
      </tbody></table></div>
      <h2>Fire statuser</h2>
      <dl class="statuses">
        <div><dt>${led('ok')}Sjekket</dt><dd>Delene er kontrollert mot hverandre med reglene over.</dd></div>
        <div><dt>${led('warn')}Må kontrolleres</dt><dd>Utstyr vi ikke kjenner modellen på, oftest det du har fra før. Vises aldri som godkjent før en selger har sjekket.</dd></div>
        <div><dt>${led('bad')}Mangler eller passer ikke</dt><dd>Pakken kan ikke kobles sammen slik den er. Du får et forslag til hvordan det fikses.</dd></div>
        <div><dt>${led('ok')}Kontrollert av selger</dt><dd>En selger har sjekket punktet og svart deg.</dd></div>
      </dl>
      <h2>Ingen kunstig intelligens i anbefalingene</h2>
      <p>Prototypen bruker ingen språkmodell eller annen KI. Alle anbefalinger kommer fra pakkemalene og reglene, så det er alltid mulig å forklare hvorfor en del er med.</p>
      <h2>Målepunkter</h2>
      <p>Hendelsene under følger navnene Google Analytics 4 bruker for nettbutikker, slik at gevinstene kan måles etter lansering. I prototypen samles de bare i minnet, så du kan se dem her.</p>
      <div class="tablewrap"><table class="rules"><thead><tr><th scope="col">Hendelse</th><th scope="col">Når</th><th scope="col">Måler</th></tr></thead><tbody>${GA.map(g => `<tr><td><code>${g[0]}</code></td><td>${g[1]}</td><td>${g[2]}</td></tr>`).join('')}</tbody></table></div>
      <h3>Hendelser i denne økten (${S.events.length})</h3>
      <ol class="evlog">${S.events.slice().reverse().slice(0, 30).map(e => `<li><code>${esc(e.name)}</code> <span class="muted">${e.t.toLocaleTimeString('nb-NO')}</span>${Object.keys(e.params).length ? ` <span class="ev-p">${esc(Object.entries(e.params).filter(([k]) => k !== 'items').map(([k, v]) => k + '=' + v).join(', '))}</span>` : ''}</li>`).join('') || '<li class="muted">Ingen ennå.</li>'}</ol>
    </section>`;
  }

  /* ---------- eksempeldata for selgervisningen ---------- */
  function seed() {
    const mk = (o) => { const r = Object.assign({ resolved: {}, decisions: [], exp: 'litt', notes: {}, owned: new Set(), lines: [], question: '', other: false }, o); r.work = (o.work || r.lines).map(l => Object.assign({}, l)); return r; };
    const minus = m => new Date(Date.now() - m * 60000);
    const kariOwned = new Set(['spk']);
    const amiraOwned = new Set(['pc', 'xlrmic']);
    const martin = R.buildPackage('studio', 1, new Set(['pc']));
    const jonas = R.buildPackage('pod', 2, new Set(['pc'])), lina = R.buildPackage('dj', 0, new Set(['pc']));
    const sent = (r, m, text) => Object.assign(r, { reply: text, offerText: text, offered: copyLines(r.work), offerAt: minus(m), version: 1 });
    const eva = R.buildPackage('pod', 0, new Set(['pc']));
    return [
      mk({ id: 'kari', name: 'Kari Bakken', email: 'kari@eksempel.no', received: minus(25), status: 'ny', use: 'live', level: 0, exp: 'nyb', owned: kariOwned,
        notes: { spk: 'to gamle høyttalere i grendehuset, vet ikke' }, budget: 15000, lines: R.buildPackage('live', 0, kariOwned),
        question: 'Vi skal ha julebord og quiz i grendehuset for rundt 100 personer. Kan vi bruke høyttalerne som står der?' }),
      mk({ id: 'sander', name: 'Sander Lie', email: 'sander@eksempel.no', received: minus(130), status: 'ny', other: true, exp: 'litt', budget: 8000,
        question: 'Vil ta opp trommesettet mitt i garasjen. Har en bærbar PC og noen gamle hodetelefoner. Hva trenger jeg av mikrofoner og lydkort?' }),
      mk({ id: 'amira', name: 'Amira Hassan', email: 'amira@eksempel.no', received: minus(60 * 26), status: 'arbeid', use: 'stream', level: 1, exp: 'nyb', owned: amiraOwned,
        notes: { xlrmic: 'kringkastingsmikrofon jeg fikk av en venn' }, budget: 4000, lines: R.buildPackage('stream', 1, amiraOwned), question: '' }),
      sent(mk({ id: 'martin', name: 'Martin Strand', email: 'martin@eksempel.no', received: minus(60 * 50), status: 'tilbud', use: 'studio', level: 1, owned: new Set(['pc']), budget: 11000, lines: martin }),
        60 * 30, 'Hei Martin!\n\nTakk for forespørselen. Jeg har sett over pakken din, og alt passer sammen.\n\nHilsen Ida i butikken'),
      Object.assign(sent(mk({ id: 'jonas', name: 'Jonas Dahl', email: 'jonas@eksempel.no', received: minus(60 * 52), status: 'endring', use: 'pod', level: 2, exp: 'litt', owned: new Set(['pc']), budget: 12000, lines: jonas }),
        60 * 28, 'Hei Jonas!\n\nTakk for forespørselen. Jeg har sett over pakken, og alt passer sammen. Dere får fire mikrofoner med hver sin arm og hodetelefoner, og en podkastmikser som tar opp alle fire.\n\nHilsen Ida i butikken'),
        { changes: [{ at: minus(95), text: JONAS_ASK }], changeAt: minus(95), changeSeen: false, replyAuto: true, reply: null }),
      Object.assign(sent(mk({ id: 'lina', name: 'Lina Aas', email: 'lina@eksempel.no', received: minus(60 * 100), status: 'avslatt', use: 'dj', level: 0, exp: 'nyb', owned: new Set(['pc']), budget: 5000, lines: lina }),
        60 * 96, 'Hei Lina!\n\nTakk for forespørselen. Pakken passer fint til å øve hjemme, så jeg har ikke endret noe.\n\nHilsen Ida i butikken'),
        { declined: { at: minus(60 * 20), reason: 'annet_sted', comment: 'Fikk låne en kontroller av en venn, så jeg venter litt.' } }),
      mk({ id: 'eva', name: 'Eva Nilsen', email: 'eva@eksempel.no', received: minus(60 * 75), status: 'bestilt', use: 'pod', level: 0, owned: new Set(['pc']), budget: 8000, lines: eva }),
    ];
  }

  function seedOrders() {
    const minus = m => new Date(Date.now() - m * 60000);
    const del = (lines, days) => R.delivery(lines, new Date(Date.now() + (days || 0) * 864e5)).date;
    const thomasOwned = new Set(['pc', 'xlrmic']);
    const thomas = R.buildPackage('stream', 1, thomasOwned);
    const eva = R.buildPackage('pod', 0, new Set(['pc']));
    return [
      { id: 'EM-48217', created: minus(40), status: 'ny', resolved: {}, name: 'Thomas Berg', email: 'thomas@eksempel.no', ship: 'hjem', date: del(thomas), total: R.total(thomas), lines: thomas, use: 'stream', level: 1, owned: thomasOwned, notes: { xlrmic: 'brukt, vet ikke merke' }, fromRequest: null, log: ['Kunden gikk til kassen uten at mikrofonen var kontrollert.'] },
      { id: 'EM-48190', created: minus(60 * 70), status: 'sendt', resolved: {}, name: 'Eva Nilsen', email: 'eva@eksempel.no', ship: 'hjem', date: del(eva, -2), total: R.total(eva), lines: eva, use: 'pod', level: 0, owned: new Set(['pc']), notes: {}, fromRequest: 'eva', log: ['Pakken er plukket og kontrollert.', 'Pakken er sendt.'] },
    ];
  }
  const JONAS_ASK = 'Takk! Vi er bare to som skal snakke, så vi trenger vel ikke fire av alt? Og går det an å få det litt rimeligere?';
  function seedMails() {
    const minus = m => new Date(Date.now() - m * 60000);
    return [
      { id: 'mmartin', type: 'tilbud', to: 'martin@eksempel.no', ref: 'martin', at: minus(60 * 30), read: true },
      { id: 'mjonas', type: 'tilbud', to: 'jonas@eksempel.no', ref: 'jonas', at: minus(60 * 28), read: true },
      { id: 'mjonasend', type: 'endring', to: 'jonas@eksempel.no', ref: 'jonas', at: minus(95), read: true, text: JONAS_ASK },
      { id: 'mlina', type: 'tilbud', to: 'lina@eksempel.no', ref: 'lina', at: minus(60 * 96), read: true },
      { id: 'mlinanei', type: 'avslatt', to: 'lina@eksempel.no', ref: 'lina', at: minus(60 * 20), read: true, until: new Date(Date.now() - 60 * 96 * 60000 + OFFER_DAYS * 864e5) },
      { id: 'mevasendt', type: 'sendt', to: 'eva@eksempel.no', ref: 'EM-48190', at: minus(60 * 24), read: true },
      { id: 'mevaordre', type: 'ordre', to: 'eva@eksempel.no', ref: 'EM-48190', at: minus(60 * 70), read: true },
    ].sort((a, b) => b.at - a.at);
  }

  /* ---------- ruter ---------- */
  const ROUTES = [
    [/^#?\/?$/, home], [/^#\/veiviser\/([1-4])$/, wizard], [/^#\/forslag(?:\?[^#]*)?$/, proposalsView], [/^#\/pakke$/, packageView],
    [/^#\/sporsmal$/, requestForm], [/^#\/sendt\/(\w+)$/, requestSent], [/^#\/kasse$/, checkout], [/^#\/ordre$/, orderDone],
    [/^#\/selger(?:\?[^#]*)?$/, sellerInbox], [/^#\/selger\/ordre$/, sellerOrders], [/^#\/selger\/ordre\/([\w-]+)$/, sellerOrder], [/^#\/selger\/(\w+)$/, sellerDetail],
    [/^#\/tilbud\/(\w+)(?:\?[^#]*)?$/, offerView], [/^#\/presentasjon$/, presentationView], [/^#\/presentasjon\/(\w+)$/, presentationView], [/^#\/om$/, about], [/^#\/epost$/, inbox], [/^#\/epost\/(\w+)$/, inbox],
  ];
  function go(h) { if (location.hash === h) render(); else location.hash = h; return null; }
  // Bytter adressen uten ny sidevisning (brukes for søk og åpne skjemaer), og husker den så render() ikke tror det er en ny side.
  function keepInUrl(h) { if (location.hash !== h) { history.replaceState(null, '', h); S.lastRoute = location.hash; } }

  function shortcut(h) {
    // Snarveier: #stream, #ansatt, #/pakke/stream/1?har=pc,xlrmic (brukes i rapporten og i de automatiske gjennomgangene)
    const m = h.match(/^#\/pakke\/(\w+)\/(\d)(?:\?har=([\w,]*))?$/);
    if (m && USES[m[1]]) {
      S.use = m[1]; S.level = +m[2]; S.exp = S.exp || 'litt'; S.owned = new Set((m[3] || '').split(',').filter(Boolean)); S.resolved = {}; S.other = false;
      S.lines = R.buildPackage(S.use, S.level, S.owned); history.replaceState(null, '', '#/pakke'); return true;
    }
    const k = h.replace(/^#\/?/, '');
    if (USES[k]) { S.use = k; S.lines = []; S.level = null; history.replaceState(null, '', '#/veiviser/2'); return true; }
    if (k === 'ansatt' || k === 'selger/') { history.replaceState(null, '', '#/selger'); return true; }
    return false;
  }

  function render() {
    shortcut(location.hash);
    const h = location.hash || '#/';
    const route = ROUTES.find(([re]) => re.test(h));
    if (!route) { location.hash = '#/'; return; }
    const newRoute = h !== S.lastRoute;
    S.enteredFrom = newRoute ? S.lastRoute : null;
    if (newRoute) { S.prevRoute = S.lastRoute; S.lastRoute = h; }
    const fid = !newRoute && document.activeElement && document.activeElement.getAttribute('data-fid');
    const scroll = window.scrollY;
    const before = newRoute ? {} : countsNow();
    const html = route[1](h.match(route[0]));
    if (html == null) return;
    const seq = ++renderSeq;
    const apply = () => {
      if (seq !== renderSeq) return; // en nyere visning har allerede tatt over
      app.innerHTML = html;
      document.body.dataset.view = h.startsWith('#/presentasjon') ? 'presentasjon' : h.startsWith('#/selger') ? 'selger' : h.startsWith('#/epost') ? (document.body.dataset.view === 'presentasjon' ? 'kunde' : document.body.dataset.view || 'kunde') : 'kunde';
      document.body.classList.toggle('staff', !!S.staff && !h.startsWith('#/selger') && !h.startsWith('#/epost') && !h.startsWith('#/presentasjon'));
      const unread = S.mails.filter(x => !x.read).length, fresh = S.requests.filter(r => r.status === 'ny' || (r.status === 'endring' && !r.changeSeen)).length + S.orders.filter(o => o.status === 'ny').length;
      const mb = $('#mailbadge'), sb = $('#sellerbadge');
      if (mb) { mb.textContent = unread; mb.hidden = !unread; }
      if (sb) { sb.textContent = fresh; sb.hidden = !fresh; }
      saveAll();
      document.querySelectorAll('[data-view-link]').forEach(a => a.setAttribute('aria-current', a.dataset.viewLink === document.body.dataset.view ? 'page' : 'false'));
      const h1 = $('h1', app);
      document.title = (h1 ? h1.textContent.trim() + ' – ' : '') + 'Pakkegeneratoren (prototype)';
      closeGloss();
      if (newRoute) {
        window.scrollTo(0, 0);
        if (h1 && S.navigated) h1.focus({ preventScroll: true });
        S.navigated = true;
      } else {
        window.scrollTo(0, scroll);
        const el = fid && app.querySelector(`[data-fid="${CSS.escape(fid)}"]`);
        if (el) el.focus({ preventScroll: true });
      }
      animateCounts(before);
    };
    // Myk overgang mellom sider der nettleseren støtter det, men ikke ved første visning eller med redusert bevegelse.
    if (newRoute && S.navigated && document.startViewTransition && !calm() && !vtBusy) {
      vtBusy = true;
      const vt = document.startViewTransition(apply);
      vt.ready.catch(() => {}); vt.updateCallbackDone.catch(() => {});
      vt.finished.catch(() => {}).finally(() => { vtBusy = false; });
    } else apply();
  }

  /* ---------- bevegelse ---------- */
  let renderSeq = 0, vtBusy = false;
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Beløp som endres på samme side, teller seg fram til den nye verdien i stedet for å hoppe.
  function countsNow() {
    const o = {};
    app.querySelectorAll('[data-count-key]').forEach(el => { o[el.dataset.countKey] = +el.dataset.count; });
    return o;
  }
  function tween(el, from, to, ms, fmt) {
    if (calm() || from === to) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const step = t => {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (k < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function animateCounts(before) {
    app.querySelectorAll('[data-count-key]').forEach(el => {
      const was = before[el.dataset.countKey], now = +el.dataset.count;
      if (was != null && was !== now) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); tween(el, was, now, 450, kr); }
    });
    const g = app.querySelector('.gen-count');
    if (g) tween(g, 0, +g.dataset.to, 900, n => String(Math.round(n)));
  }

  /* ---------- tilbakemeldinger ---------- */
  const live = $('#live'), toastEl = $('#toast');
  let toastTimer;
  function say(msg) { live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 30); }
  function toast(msg, undo, label) {
    clearTimeout(toastTimer);
    toastEl.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button type="button" class="btn small ghost-inv" data-act="undo">${label || 'Angre'}</button>` : ''}`;
    toastEl.hidden = false; S.undo = undo || null; say(msg);
    toastTimer = setTimeout(() => { toastEl.hidden = true; S.undo = null; }, 7000);
  }
  function setLines(L, msg, undoable) {
    const before = S.lines;
    S.lines = L;
    render();
    if (msg) toast(msg, undoable ? () => { S.lines = before; render(); say('Endringen er angret.'); } : null);
  }

  /* ---------- dialog ---------- */
  const dlg = $('#dlg');
  function confirmDialog(html, onAction) {
    dlg.innerHTML = html;
    dlg.onclick = e => { const b = e.target.closest('[data-dlg]'); if (b) { dlg.close(); onAction(b.dataset.dlg); } };
    dlg.showModal();
    const first = dlg.querySelector('[autofocus]'); if (first) first.focus();
  }

  /* ---------- ordliste-popup ---------- */
  const glossEl = $('#gloss');
  let glossBtn = null;
  function openGloss(btn) {
    if (glossBtn === btn) return closeGloss();
    closeGloss();
    const t = btn.dataset.term;
    glossEl.innerHTML = `<strong>${esc(t)}</strong><p>${esc(GLOSS[t])}</p>`;
    glossEl.hidden = false;
    const r = btn.getBoundingClientRect();
    const w = Math.min(320, window.innerWidth - 24);
    glossEl.style.width = w + 'px';
    glossEl.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, r.left + window.scrollX - 20)) + 'px';
    glossEl.style.top = (r.bottom + window.scrollY + 8) + 'px';
    btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-describedby', 'gloss');
    glossBtn = btn;
  }
  function closeGloss() { if (glossBtn) { glossBtn.setAttribute('aria-expanded', 'false'); glossBtn.removeAttribute('aria-describedby'); } glossBtn = null; glossEl.hidden = true; }

  /* ---------- handlinger ---------- */
  function resetPackage() { S.lines = R.buildPackage(S.use, S.level, S.owned); S.resolved = {}; S.open = null; S.remembered = new Set(); }
  function lineByKey(key) { return S.lines.find(l => R.keyOf(l) === key); }

  function tryRemove(key, viaQty) {
    const l = lineByKey(key); if (!l) return;
    const p = P(l.id);
    const impact = R.removalImpact(S.lines, key, ctx());
    const doRemove = () => { track('remove_from_cart', { item_id: l.id, value: p.p * l.q }); S.open = null; setLines(R.removeLine(S.lines, key), `${p.n} er fjernet.`, true); };
    if (!impact.length) return doRemove();
    track('pakkesjekk_varsel', { item_id: l.id, regel: impact.map(f => f.rule).join(',') });
    const canOwn = !p.caps.djctrl;
    confirmDialog(`<h2 id="dlg-h">Fjerne ${esc(lc(p.n))}?</h2>
      <p>${impact.some(f => f.level === 'feil') ? 'Da kan ikke pakken kobles sammen:' : 'Da mangler pakken noe:'}</p>
      <ul class="dlg-list">${impact.map(f => `<li>${led(f.level === 'feil' ? 'bad' : 'warn')}<div><strong>${esc(f.title)}.</strong> ${esc(f.text)}</div></li>`).join('')}</ul>
      <div class="dlg-acts"><button type="button" class="btn primary" data-dlg="keep" autofocus>Behold ${esc(lc(p.n))}</button>
      ${canOwn ? `<button type="button" class="btn secondary" data-dlg="own">Jeg har ${p.cat === 'cable' ? 'kabler' : 'dette'} fra før</button>` : ''}
      <button type="button" class="btn ghost" data-dlg="remove">Fjern likevel</button></div>`, a => {
      if (a === 'remove') doRemove();
      else if (a === 'own') { const L = R.removeLine(S.lines, key); L.push(ownVersion(l.id, l.q)); S.open = null; setLines(L, `Merket som noe du har fra før.`, true); }
      else { const b = app.querySelector(`[data-fid="${viaQty ? 'minus-' : 'rm-'}${CSS.escape(key)}"]`); if (b) b.focus(); }
    });
  }

  const ACT = {
    start() { track('select_promotion', { promotion_name: 'pakkegenerator' }); S.other = false; },
    use(el) { const v = el.dataset.v; if (S.use !== v) { S.use = v; S.level = null; S.lines = []; S.resolved = {}; S.owned = new Set([...S.owned].filter(k => OWN_FOR[v].includes(k))); S.budget = null; } S.other = false; go('#/veiviser/2'); },
    exp(el) { S.exp = el.dataset.v; go('#/veiviser/3'); },
    nobudget() { S.budget = null; track('select_item', { item_list_name: S.use, budget: 'ingen' }); go('#/forslag'); },
    toProposals() { go('#/forslag'); },
    pick(el) { S.level = +el.dataset.v; resetPackage(); track('select_item', { item_list_name: S.use, item_name: USES[S.use].levels[S.level].n }); track('add_to_cart', { value: R.total(S.lines), currency: 'NOK', items: R.itemCount(S.lines) }); go('#/pakke'); },
    level(el) {
      const v = +el.dataset.v; if (v === S.level) return;
      const prev = { level: S.level, lines: S.lines, resolved: S.resolved };
      const edited = R.signature(S.lines) !== R.signature(R.buildPackage(S.use, S.level, S.owned));
      S.level = v; resetPackage(); render();
      toast(`Byttet til ${USES[S.use].levels[v].n}.${edited ? ' Endringene dine i forrige pakke er ikke med.' : ''}`, () => { Object.assign(S, prev); render(); });
    },
    fix(el) {
      const fix = JSON.parse(el.dataset.fix);
      const L = R.applyFix(S.lines, fix, { auto: 'fix' });
      track('pakkesjekk_fiks', { item_id: fix.id }); track('add_to_cart', { item_id: fix.id, value: P(fix.id).p * (fix.q || 1), currency: 'NOK' });
      setLines(L, `${fix.type === 'swap' ? 'Byttet til' : 'La til'} ${lc(P(fix.id).n)}.`, true);
    },
    remember(el) { const id = el.dataset.v; S.remembered.add(id); track('add_to_cart', { item_id: id, value: P(id).p, currency: 'NOK' }); setLines(R.applyFix(S.lines, { type: 'add', id, q: 1 }), `La til ${lc(P(id).n)}.`, true); },
    haveit(el) { const L = S.lines.map(l => Object.assign({}, l)); L.push({ id: el.dataset.id, q: +el.dataset.q, owned: true }); setLines(L, `Merket ${lc(P(el.dataset.id).n)} som noe du har fra før.`, true); },
    unown(el) {
      const key = el.dataset.key; const l = lineByKey(key);
      const L = R.autoComplete(R.removeLine(S.lines, key), ctx());
      setLines(L, `${P(l.id).n} er tatt ut. Pakkesjekken har fylt inn det som mangler.`, true);
    },
    qty(el) {
      const key = el.dataset.key, d = +el.dataset.d, l = lineByKey(key);
      if (d < 0 && l.q === 1) return tryRemove(key, true);
      if (d < 0) {
        const impact = R.evaluate(R.setQty(S.lines, key, l.q - 1), ctx()).filter(f => f.level === 'feil' || f.level === 'advarsel').length - R.evaluate(S.lines, ctx()).filter(f => f.level === 'feil' || f.level === 'advarsel').length;
        setLines(R.setQty(S.lines, key, l.q - 1), impact > 0 ? `${P(l.id).n}: ${l.q - 1}. Pakken mangler nå noe, se pakkesjekken.` : null, impact > 0);
        if (!impact) say(`${P(l.id).n}: ${l.q - 1}`);
        track('remove_from_cart', { item_id: l.id, value: P(l.id).p });
      } else { setLines(R.setQty(S.lines, key, l.q + 1)); say(`${P(l.id).n}: ${l.q + 1}`); track('add_to_cart', { item_id: l.id, value: P(l.id).p }); }
    },
    remove(el) { tryRemove(el.dataset.key); },
    swapopen(el) { S.open = S.open === el.dataset.key ? null : el.dataset.key; render(); },
    swap(el) {
      const key = el.dataset.key, id = el.dataset.v, sp = swapPreview(S.lines, key, id);
      S.open = null; track('add_to_cart', { item_id: id, value: P(id).p });
      setLines(sp.lines, `Byttet til ${lc(P(id).n)}.${sp.added.length ? ' Pakkesjekken la også til ' + sp.added.map(x => lc(P(x.id).n)).join(' og ') + '.' : ''}${sp.dropped.length ? ' ' + sp.dropped.map(k => P(k.split('#')[0]).n).join(' og ') + ' ble fjernet.' : ''}`, true);
      const t = app.querySelector(`[data-fid="swap-${CSS.escape(id)}"]`) || app.querySelector(`[data-fid="rm-${CSS.escape(id)}"]`); if (t) t.focus();
    },
    jump(el, e) { e.preventDefault(); const t = document.getElementById(el.dataset.v); if (t) { t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); const b = t.querySelector('button, a'); if (b) b.focus({ preventScroll: true }); } },
    checkout() { track('begin_checkout', { value: R.total(S.lines), currency: 'NOK' }); },
    'ask-pkg'(el) { S.other = false; if (el.dataset.level != null && S.use) { S.level = +el.dataset.level; resetPackage(); } if (el.tagName !== 'A') go('#/sporsmal'); },
    'ask-other'(el) { S.other = true; if (el.tagName !== 'A') go('#/sporsmal'); },
    reset() { Object.assign(S, { remembered: new Set(), use: null, exp: null, owned: new Set(), notes: {}, budget: null, level: null, lines: [], resolved: {}, order: null }); },
    gloss(el) { openGloss(el); },
    undo() { if (S.undo) { const u = S.undo; S.undo = null; toastEl.hidden = true; u(); } },
    tab(el) { S.tab = el.dataset.v; render(); },
    savepkg() {
      const d = S.draft || {};
      confirmDialog(`<h2 id="dlg-h">Lagre pakken</h2><p>Vi sender deg en lenke, så kan du åpne akkurat denne pakken igjen senere, også på en annen enhet.</p>
        <div class="field"><label for="save-mail">E-post</label><input id="save-mail" name="email" type="email" autocomplete="email" spellcheck="false" value="${esc(d.email || '')}"></div>
        <div class="dlg-acts"><button type="button" class="btn primary" data-dlg="send">Send lenken</button><button type="button" class="btn ghost" data-dlg="no">Avbryt</button></div>`, a => {
        const v = ($('#save-mail') || {}).value || '';
        if (a !== 'send') return;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())) { toast('Skriv en gyldig e-postadresse for å lagre pakken.'); return; }
        S.draft = Object.assign({}, S.draft, { email: v.trim() });
        mail('lagret', v.trim(), null, { link: `#/pakke/${S.use}/${S.level}?har=${[...S.owned].join(',')}`, use: S.use, level: S.level, total: R.total(S.lines) });
        track('lagre_pakke', { item_list_name: S.use }); render(); toast('Lenken er sendt. Se den i demo-innboksen.');
      });
      setTimeout(() => { const i = $('#save-mail'); if (i) i.focus(); }, 30);
    },
    resetdemo() {
      confirmDialog(`<h2 id="dlg-h">Nullstille demoen?</h2><p>Alle forespørsler, bestillinger og e-poster du har laget, slettes fra denne nettleseren, og eksempeldataene legges inn på nytt.</p><div class="dlg-acts"><button type="button" class="btn primary" data-dlg="yes">Nullstill</button><button type="button" class="btn ghost" data-dlg="no" autofocus>Avbryt</button></div>`,
        a => { if (a === 'yes') { resetDemo(); saveAll(); go('#/'); toast('Demoen er nullstilt.'); } });
    },
    oresolve(el) { const o = S.orders.find(x => x.id === el.dataset.id); o.resolved = Object.assign({}, o.resolved, { [el.dataset.rule]: 'selger' }); o.log.push('Utstyret er kontrollert og passer.'); if (o.status === 'venter') o.status = 'ny'; render(); say('Punktet er avklart.'); },
    ocontact(el) {
      const o = S.orders.find(x => x.id === el.dataset.id), f = orderFindings(o).find(x => x.rule === el.dataset.rule);
      const q = { R5: 'Hvilken mikrofon har du? Noen mikrofoner gir så lite signal at de trenger en inline-forsterker, og den vil vi gjerne legge ved før vi sender.', R13: 'Hvilket lydkort eller hvilken mikser har du? Vi vil sjekke at den har nok innganger før vi sender.', R14: 'Har høyttalerne dine egen strømkabel, og står det «active» eller «powered» bak på dem? Er de passive, trenger de en egen forsterker.' }[f.rule] || 'Vi vil sjekke utstyret ditt før vi sender pakken.';
      const text = `Hei ${o.name.split(' ')[0]}!\n\nTakk for bestillingen ${o.id}. Før vi sender pakken, vil vi være sikre på at alt passer med utstyret du har fra før.\n\n${q}\n\nSvar på denne e-posten, så sender vi pakken med en gang.\n\nHilsen Ida i butikken`;
      mail('kontakt', o.email, o.id, { text }); o.status = 'venter'; o.log.push('Sendte e-post til kunden om utstyret.'); render(); toast(`E-post sendt til ${o.email}. Se den i demo-innboksen.`);
    },
    ostep(el) {
      const o = S.orders.find(x => x.id === el.dataset.id), v = el.dataset.v;
      if (el.getAttribute('aria-disabled') === 'true') return say('Pakken kan ikke plukkes før utstyret er avklart.');
      o.status = v;
      if (v === 'plukket') o.log.push('Pakken er plukket og kontrollert.');
      if (v === 'sendt') { o.log.push('Pakken er sendt.'); mail('sendt', o.email, o.id); track('pakke_sendt', { transaction_id: o.id }); }
      if (v === 'klar') { o.log.push('Pakken er klar til henting.'); mail('klar', o.email, o.id); }
      render(); if (v !== 'plukket') toast('Kunden har fått e-post. Se den i demo-innboksen.');
    },
    // selger
    decide(el) {
      const r = S.requests.find(x => x.id === el.dataset.id), f = reqFindings(r).find(x => x.rule === el.dataset.rule);
      const o = sellerOptions(f, r).find(x => x.k === el.dataset.k);
      if (o.k === 'ask') { r.decisions.push({ rule: f.rule, ask: o.ask }); r.replyAuto = true; render(); return say('Spørsmålet er lagt i svaret til kunden.'); }
      r.decisions = r.decisions.filter(d => !(d.rule === f.rule && d.ask));
      if (o.k === 'ok') { r.resolved[f.rule] = 'selger'; r.decisions.push({ rule: f.rule, log: o.log, done: true }); }
      if (o.k === 'fix') {
        let L = o.remove ? R.removeLine(r.work, o.remove) : r.work.map(l => Object.assign({}, l));
        o.add.forEach(([id, q]) => { L = R.applyFix(L, { type: 'add', id, q }); });
        r.work = R.autoComplete(L, { use: r.use, owned: r.owned, resolved: r.resolved });
        r.decisions.push({ rule: f.rule, log: o.log, add: o.add, done: true });
      }
      r.replyAuto = true; render(); say('Punktet er avklart.');
    },
    sfix(el) { const r = S.requests.find(x => x.id === el.dataset.id); r.work = R.applyFix(r.work, JSON.parse(el.dataset.fix)); r.replyAuto = true; render(); },
    sqty(el) { const r = S.requests.find(x => x.id === el.dataset.id); const l = r.work.find(x => R.keyOf(x) === el.dataset.key); r.work = R.setQty(r.work, el.dataset.key, l.q + (+el.dataset.d)); r.replyAuto = true; render(); },
    srm(el) {
      const r = S.requests.find(x => x.id === el.dataset.id), before = r.work, name = P(el.dataset.key.split('#')[0]).n;
      r.work = R.removeLine(r.work, el.dataset.key); r.replyAuto = true; render();
      toast(`${name} er tatt ut av tilbudet.`, () => { r.work = before; render(); });
    },
    sadd(el) { const r = S.requests.find(x => x.id === el.dataset.id); const id = $('#addp').value; if (!id) return $('#addp').focus(); r.work = R.applyFix(r.work, { type: 'add', id, q: 1 }); r.replyAuto = true; render(); say(`La til ${lc(P(id).n)}.`); },
    tpl(el) {
      const r = S.requests.find(x => x.id === el.dataset.id); const [u, i] = $('#tpl').value.split(':');
      r.use = u; r.level = +i; r.work = R.fromTemplate(USES[u].levels[+i].items); r.replyAuto = true; render();
    },
    redraft(el) { const r = S.requests.find(x => x.id === el.dataset.id); r.replyAuto = true; render(); },
    sendask(el) { const r = S.requests.find(x => x.id === el.dataset.id); r.status = 'venter'; mail('sporsmal', r.email, r.id, { text: r.reply }); render(); toast(`Spørsmålet er sendt til ${r.email}. Se det i demo-innboksen.`); },
    sendoffer(el) {
      const r = S.requests.find(x => x.id === el.dataset.id);
      if (el.getAttribute('aria-disabled') === 'true') { const g = $('#guard'); if (g) { g.classList.remove('pulse'); void g.offsetWidth; g.classList.add('pulse'); } return say('Tilbudet kan ikke sendes ennå. ' + ($('#guard') ? $('#guard').textContent.trim() : '')); }
      const again = !!r.offered;
      r.prevOffered = again ? copyLines(r.offered) : null; r.offered = copyLines(r.work); r.offerAt = new Date(); r.version = (r.version || 0) + 1;
      r.status = 'tilbud'; r.offerText = r.reply; track('tilbud_sendt', { value: R.total(r.offered), currency: 'NOK', version: r.version });
      mail('tilbud', r.email, r.id, { v: r.version, items: copyLines(r.offered), text: r.offerText });
      render(); toast(`${again ? 'Det nye tilbudet' : 'Tilbudet'} er sendt til ${r.email}. Se det i demo-innboksen.`);
    },
    print() { window.print(); },
    presclose() { /* lenken gjør jobben */ },
    pressend(el) { S.presSend = el.dataset.v === '1'; render(); const t = S.presSend ? $('#pf-h') : app.querySelector('[data-act=pressend]'); if (t) { t.focus(); if (t.scrollIntoView) t.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); } },
    staffstart() {
      Object.assign(S, { use: null, exp: null, owned: new Set(), notes: {}, budget: null, level: null, lines: [], resolved: {}, remembered: new Set(), other: false, fromRequest: null, staff: true, presSend: false });
      go('#/veiviser/1');
    },
    staffoffer() { S.presSend = true; go('#/presentasjon'); },
    staffend() { S.staff = false; S.presSend = false; go('#/selger'); },
    offerpanel(el) {
      const k = el.dataset.k || null, was = S.offerPanel;
      S.offerPanel = k ? { id: el.dataset.id, k, reason: was && was.k === k ? was.reason : null, comment: was && was.k === k ? was.comment : '',
        text: el.dataset.prefill ? CHANGE_PREFILL[el.dataset.prefill] : (was && was.k === k ? was.text : '') } : null;
      keepInUrl('#/tilbud/' + el.dataset.id + (k ? '?svar=' + k : ''));
      render();
      if (k === 'endre') { const t = $('#c-text'); if (t) { t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length); } }
      else if (k) { const h = $('#dh'); if (h) h.focus({ preventScroll: true }); }
      else { const b = app.querySelector(`[data-fid="op-${was ? was.k : ''}"]`) || $('h1', app); if (b) b.focus({ preventScroll: true }); }
      const pn = $('#offer-panel'); if (k && pn && pn.scrollIntoView) pn.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    },
    csugg(el) {
      const t = $('#c-text'); if (!t) return;
      const cur = t.value.trim(); t.value = (cur ? cur + ' ' : '') + el.dataset.t + ' ';
      if (S.offerPanel) S.offerPanel.text = t.value;
      t.focus(); t.setSelectionRange(t.value.length, t.value.length);
      $('#e-ctext').hidden = true; t.removeAttribute('aria-invalid');
    },
    accept(el) {
      const r = S.requests.find(x => x.id === el.dataset.id);
      if (offerExpired(r)) return say('Tilbudet har gått ut. Be om et nytt tilbud.');
      r.status = 'godtatt'; r.work = copyLines(offerLines(r)); S.offerPanel = null;
      track('tilbud_godtatt', { value: R.total(r.work), currency: 'NOK' });
      S.use = r.use; S.level = r.level; S.owned = new Set(r.owned); S.notes = Object.assign({}, r.notes); S.exp = r.exp || 'litt';
      S.lines = copyLines(r.work);
      S.resolved = Object.assign({}, r.resolved); reqFindings(r).forEach(f => { if (f.level === 'kontroller') S.resolved[f.rule] = 'selger'; });
      S.draft = Object.assign({}, S.draft, { name: r.name, email: r.email }); S.fromRequest = r.id;
      track('begin_checkout', { value: R.total(S.lines), currency: 'NOK' }); go('#/kasse');
    },
  };

  document.addEventListener('click', e => {
    const row = e.target.closest('tr[data-href]');
    if (row && !e.target.closest('a, button')) { go(row.dataset.href); return; }
    const el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') { if (glossBtn && !e.target.closest('#gloss')) closeGloss(); return; }
    const a = ACT[el.dataset.act];
    if (a) a(el, e);
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.act === 'cmpdiff') { keepInUrl('#/forslag?vis=sammenlign' + (el.checked ? '&forskjeller=1' : '')); render(); return; }
    if (el.name === 'reason' && S.offerPanel) { S.offerPanel.reason = el.value; document.querySelectorAll('[data-hint]').forEach(h => { h.hidden = h.dataset.hint !== el.value; }); }
    if (el.dataset.act === 'own') { el.checked ? S.owned.add(el.value) : (S.owned.delete(el.value), delete S.notes[el.value]); if (el.value === 'xlrmic' && el.checked) S.owned.delete('usbmic'); if (el.value === 'usbmic' && el.checked) S.owned.delete('xlrmic'); S.budget = null; render(); }
  });
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.act === 'note') S.notes[el.dataset.k] = el.value;
    if (el.dataset.act === 'ctext' && S.offerPanel) { S.offerPanel.text = el.value; if (el.value.trim()) { $('#e-ctext').hidden = true; el.removeAttribute('aria-invalid'); } }
    if (el.dataset.act === 'dcomment' && S.offerPanel) S.offerPanel.comment = el.value;
    if (el.dataset.act === 'wsq') { S.wsQ = el.value; const tb = $('#caselist'); if (tb) tb.innerHTML = caseRows(); keepInUrl(listHref(S.wsView, el.value.trim())); }
    if (el.form && (el.form.id === 'reqform' || el.form.id === 'coform') && el.name) { S.draft = Object.assign({}, S.draft, { [el.name]: el.value }); saveAll(); }
    if (el.dataset.act === 'reply') { const r = S.requests.find(x => x.id === el.dataset.id); r.reply = el.value; r.replyAuto = false; saveAll(); }
    if (el.dataset.act === 'budget') {
      setTimeout(() => { const pv = $('#preview'); if (pv) pv.outerHTML = previewHTML(); }, 0);
      S.budget = +el.value; $('#budout').textContent = kr(S.budget);
      $('#budhint').textContent = budgetHint(R.proposals(S.use, S.owned, null), S.budget);
      const b = app.querySelector('[data-act="toProposals"]'); if (b) b.disabled = false;
    }
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'reqform') submitRequest(e.target);
    if (e.target.id === 'coform') submitCheckout(e.target);
    if (e.target.id === 'declineform') submitDecline(e.target);
    if (e.target.id === 'changeform') submitChange(e.target);
    if (e.target.id === 'presform') submitPresentation(e.target);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && glossBtn) { const b = glossBtn; closeGloss(); b.focus(); }
    else if (e.key === 'Escape' && document.body.dataset.view === 'presentasjon' && !$('dialog[open]')) { const a = app.querySelector('[data-act=presclose]'); if (a) location.hash = a.getAttribute('href'); }
    if (e.key === '/' && $('#wsq') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); $('#wsq').focus(); }
  });
  window.addEventListener('hashchange', render);
  window.addEventListener('resize', closeGloss);

  if (!loadShared()) { S.requests = seed(); S.orders = seedOrders(); S.mails = seedMails(); }
  S.orders = S.orders || []; S.mails = S.mails || [];
  loadSession();
  // Når en annen fane endrer forespørsler, bestillinger eller e-post, oppdateres denne fanen.
  // Spør før fanen lukkes hvis kunden har skrevet en tekst som ikke er sendt.
  window.addEventListener('beforeunload', e => {
    const f = app.querySelector('#reqform, #changeform, #declineform');
    if (f && [...f.querySelectorAll('textarea')].some(t => t.value.trim())) { e.preventDefault(); e.returnValue = ''; }
  });
  window.addEventListener('storage', e => {
    if (e.key !== STORE) return;
    if (!e.newValue) { location.reload(); return; }
    Object.assign(S, dec(e.newValue));
    const t = document.activeElement;
    if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName) && app.contains(t)) toast('Det har kommet noe nytt fra en annen fane.', () => render(), 'Vis');
    else render();
  });
  render();
  window.__PG_STATE = S; // for de automatiske gjennomgangene
})();
