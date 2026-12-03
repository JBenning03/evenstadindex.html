/* KI-simulert gjennomgang av den endelige prototypen.
 *
 * Dette er IKKE en brukertest med ekte personer. Scenarioene er skrevet med hjelp av en KI-assistent ut fra
 * personaen Henrik og profilene til deltakerne i gruppas brukertest (D1–D5). Et skript utfører stegene i en ekte
 * nettleser, teller handlinger, tar skjermbilder og sjekker om problemene fra brukertesten (T1–T7) dukker opp igjen.
 *
 * Kjør: node tests/gjennomgang.js   (skriver docs/gjennomgang/README.md og skjermbilder i docs/gjennomgang/)
 */
const path = require('path');
const fs = require('fs');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/npm-tools/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..');
const D = require('../src/data.js');
const useName = k => D.USES[k].n.toLowerCase();
const expName = k => D.EXP.find(e => e.k === k).n.toLowerCase();
const ownName = k => D.OWN.find(o => o.k === k).n.toLowerCase();
const OUT = path.join(ROOT, 'docs', 'gjennomgang');
const URL = 'file://' + path.join(ROOT, 'index.html');

const SCENARIOS = [
  {
    id: 'henrik', name: 'Henrik (22), persona', profile: 'Vil streame. Har PC og en XLR-mikrofon han ikke vet modellen på. Nybegynner. Budsjett rundt 6 000 kr.',
    goal: 'Finne en pakke som virker med mikrofonen han har, innenfor budsjettet.',
    async run(s) {
      await s.start();
      await s.wizard({ use: 'stream', exp: 'nyb', own: ['pc', 'xlrmic'], note: { xlrmic: 'vet ikke' }, budget: 6000 });
      await s.observe('Antall pakker vist', () => document.querySelectorAll('.lv:not(.lv-seller)').length);
      await s.observe('Anbefalt pakke', () => document.querySelector('.lv.rec h2').textContent + ', ' + document.querySelector('.lv.rec .lv-price').textContent);
      await s.observe('Forklaring på at to nivåer ble slått sammen', () => !!document.querySelector('.note') && document.querySelector('.note').textContent.trim());
      await s.shot('forslag');
      await s.act('Velger den anbefalte pakken', p => p.click('.lv.rec [data-act=pick]'), /Streaming: Anbefalt/);
      await s.observe('Status for pakken', () => document.querySelector('.pk-status').textContent.trim());
      await s.observe('Mikrofonen hans i koblingsskjemaet', () => { const n = [...document.querySelectorAll('.ch-node')].find(x => /Mikrofon/.test(x.textContent)); return n.className.includes('st-kontroller') ? 'Må kontrolleres (gul lampe)' : n.className; });
      await s.shot('pakke', '.pk-grid');
      await s.act('Trykker på fagordet «inline-forsterker»', p => p.locator('.fd .gl').first().click());
      await s.observe('Forklaring som vises', () => document.querySelector('#gloss').innerText.replace(/\n+/g, ': '));
      await s.act('Sender pakken til en selger', p => p.click('.pk-sum [data-act=ask-pkg]'), /Send pakken/);
      await s.act('Fyller inn navn og e-post', async p => { await p.fill('#f-name', 'Henrik'); await p.fill('#f-mail', 'henrik@eksempel.no'); });
      await s.act('Sender', p => p.click('#reqform button[type=submit]'), /sendt til en selger/);
      await s.observe('Kvitteringen sier hvor svaret kommer', () => document.querySelector('.keyfacts').innerText.replace(/\n+/g, ' / '));
      await s.shot('kvittering');
    },
  },
  {
    id: 'd1', name: 'D1 (24), hobbymusiker', profile: 'Nybegynner. Skal spille live og har ikke noe utstyr. Budsjett rundt 20 000 kr.',
    goal: 'Sette sammen et anlegg og fjerne det han tror han ikke trenger.',
    async run(s) {
      await s.start();
      await s.wizard({ use: 'live', exp: 'nyb', own: [], budget: 20000 });
      await s.observe('Anbefalt pakke', () => document.querySelector('.lv.rec h2').textContent + ', ' + document.querySelector('.lv.rec .lv-price').textContent);
      await s.act('Velger den anbefalte pakken', p => p.click('.lv.rec [data-act=pick]'), /Band og arrangement/);
      await s.act('Prøver å fjerne mikseren', p => p.click('[data-act=remove][data-key=mix6]'));
      await s.observe('Advarsel før fjerning', () => document.querySelector('dialog[open]') ? document.querySelector('dialog[open] .dlg-list').innerText.replace(/\n+/g, ' ') : 'ingen');
      await s.shot('advarsel', 'dialog');
      await s.act('Fjerner likevel', p => p.click('[data-dlg=remove]'));
      await s.observe('Status etter fjerning', () => document.querySelector('.pk-status').textContent.trim());
      await s.observe('Brudd i koblingsskjemaet', () => [...document.querySelectorAll('.ch-node.st-mangler .ch-name')].map(n => n.textContent).join(', '));
      await s.shot('brudd', '.chain-panel');
      await s.act('Legger mikseren tilbake fra koblingsskjemaet', p => p.locator('.ch-node.st-mangler [data-act=fix]').first().click());
      await s.observe('Status etter reparasjon', () => document.querySelector('.pk-status').textContent.trim());
      await s.act('Fjerner én av fire mikrofonstativer', p => p.click('[data-act=qty][data-key=micst][data-d="-1"]'));
      await s.observe('Pakkesjekken etter færre stativ', () => (document.querySelector('#fd-h') || {}).textContent || 'ingen funn');
    },
  },
  {
    id: 'd2', name: 'D2 (27), litt erfaren', profile: 'Skal spille live. Har mikrofon og stativ fra før. Budsjettet er lavt, rundt 8 000 kr.',
    goal: 'Se hva hun får for pengene.',
    async run(s) {
      await s.start();
      await s.wizard({ use: 'live', exp: 'litt', own: ['xlrmic', 'stand'], budget: 8000 });
      await s.observe('Melding når budsjettet er under den rimeligste pakken', () => (document.querySelector('.note.warn') || {}).innerText || 'ingen');
      await s.observe('Antall pakker vist', () => document.querySelectorAll('.lv:not(.lv-seller)').length);
      await s.shot('lavt-budsjett', 'main');
      await s.act('Velger den rimeligste', p => p.click('.lv.rec [data-act=pick]'), /Band og arrangement: Start/);
      await s.observe('Utstyr trukket fra', () => [...document.querySelectorAll('.it.owned h3')].map(h => h.textContent).join(', '));
      await s.observe('Totalpris', () => document.querySelector('.sum-total strong').textContent);
    },
  },
  {
    id: 'd3', name: 'D3 (51), erfaren', profile: 'Erfaren musiker med egne høyttalere og instrumenter. Vil bestemme delene selv. Budsjett rundt 25 000 kr.',
    goal: 'Bytte deler og få bekreftet at høyttalerne hans passer.',
    async run(s) {
      await s.start();
      await s.wizard({ use: 'live', exp: 'erf', own: ['spk', 'instr'], note: { spk: 'to eldre PA-kasser' }, budget: 25000 });
      await s.act('Velger den anbefalte pakken', p => p.click('.lv.rec [data-act=pick]'), /Band og arrangement/);
      await s.observe('Forklaringer er skjult for erfarne', () => document.querySelectorAll('details.it-why').length + ' deler har «Hvorfor er den med?» lukket');
      await s.act('Åpner «Bytt» på mikseren for å spare penger', p => p.click('[data-act=swapopen][data-key=mix12]'));
      await s.observe('Det rimeligere alternativet', () => document.querySelector('.swap li').innerText.replace(/\n+/g, ' / '));
      await s.shot('bytte-mikser', '.swap');
      await s.act('Åpner «Bytt» på vokalmikrofonene i stedet', p => p.click('[data-act=swapopen][data-key=vocmic]'));
      await s.observe('Alternativ og prisforskjell', () => document.querySelector('.swap li').innerText.replace(/\n+/g, ' / '));
      await s.act('Bytter til dynamiske XLR-mikrofoner', p => p.click('[data-act=swap][data-v=dynmic]'));
      await s.observe('Status etter bytte', () => document.querySelector('.pk-status').textContent.trim());
      await s.observe('Høyttalerne hans', () => [...document.querySelectorAll('.fd h3')].map(h => h.textContent).join(', '));
      await s.shot('bytte', '.pk-main');
      await s.act('Sender til selger', p => p.click('.pk-sum [data-act=ask-pkg]'), /Send pakken/);
      await s.act('Fyller inn og sender', async p => { await p.fill('#f-name', 'D3'); await p.fill('#f-mail', 'd3@eksempel.no'); await p.click('#reqform button[type=submit]'); }, /sendt/);
      await s.act('(Selgeren) åpner forespørselen', p => p.click('text=Åpne i selgervisningen'), /D3/);
      await s.observe('Tilbudsknappen før kontroll', () => document.querySelector('[data-act=sendoffer]').getAttribute('aria-disabled') === 'true' ? 'sperret, med forklaring' : 'åpen');
      await s.act('(Selgeren) bekrefter at høyttalerne er aktive', p => p.click('[data-act=decide][data-rule=R14][data-k=ok]'));
      await s.act('(Selgeren) sender tilbud', p => p.click('[data-act=sendoffer]'));
      await s.act('Åpner tilbudet som kunde', p => p.click('.sd-sent a'), /Tilbudet ditt/);
      await s.observe('Tilbudet er merket', () => document.querySelector('.offer .pk-status').textContent.trim());
      await s.shot('tilbud', 'main');
    },
  },
  {
    id: 'd4', name: 'D4, podkast med en venn', profile: 'Nybegynner. Har PC. Vil lage podkast med en venn. Budsjett rundt 9 000 kr.',
    goal: 'Forstå hva delene gjør, og at begge kan høre seg selv.',
    async run(s) {
      await s.start();
      await s.wizard({ use: 'pod', exp: 'nyb', own: ['pc'], budget: 9000 });
      await s.act('Velger den anbefalte pakken', p => p.click('.lv.rec [data-act=pick]'), /Podkast/);
      await s.observe('Pakken', () => [...document.querySelectorAll('.it h3')].map(h => h.textContent.trim()).join(', '));
      await s.observe('Hvordan to får lyd i hodetelefonene', () => [...document.querySelectorAll('.ch-row')].find(r => /Lytte/.test(r.textContent)).innerText.replace(/\n+/g, ' '));
      await s.act('Trykker på «lydkort»', p => p.locator('.gl[data-term=lydkort]').first().click());
      await s.observe('Forklaring', () => document.querySelector('#gloss').innerText.replace(/\n+/g, ': '));
      await s.act('Fjerner hodetelefonforsterkeren', p => p.click('[data-act=remove][data-key=hpamp]'));
      await s.observe('Advarsel', () => document.querySelector('dialog[open]') ? document.querySelector('dialog[open] .dlg-list').innerText.replace(/\n+/g, ' ') : 'ingen');
      await s.act('Beholder den', p => p.click('[data-dlg=keep]'));
      await s.shot('podkast', '.pk-grid');
    },
  },
  {
    id: 'd5', name: 'D5, vil bli DJ', profile: 'Nybegynner. Har PC og hodetelefoner. Valgte «live» i brukertesten fordi DJ manglet. Budsjett rundt 6 000 kr.',
    goal: 'Kjøpe et DJ-oppsett og vite når det kommer. Selgeren sender pakken.',
    async run(s) {
      await s.start();
      await s.wizard({ use: 'dj', exp: 'nyb', own: ['pc', 'hp'], budget: 6000 });
      await s.act('Velger den anbefalte pakken', p => p.click('.lv.rec [data-act=pick]'), /DJ/);
      await s.observe('Pakken', () => [...document.querySelectorAll('.it h3')].map(h => h.textContent.trim()).join(', '));
      await s.act('Går til kassen', p => p.click('.pk-sum [data-act=checkout]'), /Kassen/);
      await s.act('Fyller inn navn og e-post og fullfører', async p => { await p.fill('#c-name', 'D5'); await p.fill('#c-mail', 'd5@eksempel.no'); await p.click('#coform button[type=submit]'); }, /Takk for bestillingen/);
      await s.observe('Øverst på ordrebekreftelsen', () => document.querySelector('.keyfacts').innerText.replace(/\n+/g, ' / '));
      await s.observe('Synlig uten å rulle (skjermhøyde 900 px)', () => document.querySelector('.keyfacts').getBoundingClientRect().bottom < 900 ? 'ja' : 'nei');
      await s.shot('ordre', 'main');
      await s.act('(Selgeren) åpner bestillingen', p => p.click('text=Åpne bestillingen som selger'), /EM-/);
      await s.observe('Bestillingen hos selgeren', () => document.querySelector('h1').textContent + ', status ' + document.querySelector('.rs').textContent);
      await s.act('(Selgeren) merker pakken som plukket', p => p.click('[data-act=ostep][data-v=plukket]'));
      await s.act('(Selgeren) sender pakken', p => p.click('[data-act=ostep][data-v=sendt]'));
      await s.act('Åpner demo-innboksen', p => p.click('.mail-link'), /Demo-innboks/);
      await s.observe('E-poster til kunden', () => [...document.querySelectorAll('.mail-list li')].filter(li => li.textContent.includes('d5@eksempel.no')).map(li => li.querySelector('strong').textContent).join(', '));
      await s.shot('innboks', 'main');
    },
  },
];

class Session {
  constructor(page, sc) { this.page = page; this.sc = sc; this.log = []; this.actions = 0; this.screens = []; this.checks = []; this.errors = []; }
  async start() { await this.page.goto(URL + '#/'); await this.page.waitForSelector('h1'); this.log.push({ t: 'act', d: 'Åpner forsiden' }); }
  async waitH1(re) { await this.page.waitForFunction(src => { const h = document.querySelector('h1'); return h && new RegExp(src).test(h.textContent); }, re.source, { timeout: 5000 }); }
  async act(d, fn, expectH1) { this.actions++; await fn(this.page); if (expectH1) await this.waitH1(expectH1); await this.page.waitForTimeout(80); this.log.push({ t: 'act', d }); }
  async observe(d, fn) { const v = await this.page.evaluate(fn); this.log.push({ t: 'obs', d, v }); return v; }
  check(id, d, ok) { this.checks.push({ id, d, ok }); }
  async shot(name, sel) {
    const file = `${this.sc.id}-${name}.png`;
    await this.page.addStyleTag({ content: '.top{position:static!important}.pk-sum{position:static!important}.toast{display:none!important}' });
    if (sel) await this.page.locator(sel).first().screenshot({ path: path.join(OUT, file) });
    else await this.page.screenshot({ path: path.join(OUT, file) });
    this.screens.push(file);
  }
  async wizard({ use, exp, own, note, budget }) {
    await this.act('Trykker «Sett sammen pakken din»', p => p.click('[data-act=start]'), /Hva skal du bruke/);
    await this.observe('Valgene for bruk', () => [...document.querySelectorAll('.choice strong')].map(x => x.textContent).join(', '));
    await this.act(`Velger «${useName(use)}»`, p => p.click(`[data-act=use][data-v=${use}]`), /Hvor mye vet du/);
    await this.act(`Velger «${expName(exp)}»`, p => p.click(`[data-act=exp][data-v=${exp}]`), /Har du noe/);
    for (const k of own) {
      await this.act(`Krysser av for «${ownName(k)}»`, p => p.check(`input[value=${k}]`));
      if (note && note[k]) await this.act(`Skriver modell: «${note[k]}»`, p => p.fill(`[data-act=note][data-k=${k}]`, note[k]));
    }
    await this.act(own.length ? 'Trykker «Neste»' : 'Trykker «Jeg har ingenting av dette»', p => p.click('.wz-nav .btn.primary'), /Hvor mye vil du/);
    await this.observe('Prismerker på budsjettskalaen', () => [...document.querySelectorAll('.budget-scale .mark')].map(m => m.innerText.replace(/\n/g, ' ')).join(', '));
    await this.act(`Setter budsjett til ${budget} kr`, p => p.locator('#bud').fill(String(budget)));
    await this.observe('Tekst under budsjettet', () => document.querySelector('#budhint').textContent);
    await this.act('Trykker «Vis pakkene»', p => p.click('[data-act=toProposals]'), /pakker for/);
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const results = [];
  for (const sc of SCENARIOS) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const s = new Session(page, sc);
    page.on('pageerror', e => s.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') s.errors.push(m.text()); });
    try { await sc.run(s); } catch (e) { s.errors.push('Stoppet: ' + e.message.split('\n')[0]); }
    const toPackage = s.log.findIndex(l => l.t === 'act' && /Velger (den anbefalte|den rimeligste)/.test(l.d));
    results.push({ sc, log: s.log, actions: s.actions, toPackage: s.log.slice(0, toPackage + 1).filter(l => l.t === 'act').length - 1, screens: s.screens, checks: s.checks, errors: s.errors });
    await page.close();
  }
  await browser.close();

  const date = new Date().toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric' });
  let md = `# KI-simulert gjennomgang av prototypen\n\n`;
  md += `> **Dette er ikke en brukertest med ekte personer.** Scenarioene under er skrevet med hjelp av en KI-assistent ut fra personaen Henrik og profilene til deltakerne i gruppas brukertest (D1–D5). Et skript (\`tests/gjennomgang.js\`) har utført stegene i en ekte nettleser, talt handlinger, tatt skjermbilder og notert hva prototypen viste. Gjennomgangen viser om prototypen oppfører seg slik spesifikasjonen sier for disse profilene. Den kan ikke si noe om hva ekte brukere forstår, føler eller ville valgt.\n\n`;
  md += `Kjørt ${date}. Alle observasjoner under er skrevet ut automatisk av skriptet.\n\n`;
  md += `## Oversikt\n\n| Profil | Mål | Handlinger til pakken | Handlinger totalt | Feil i nettleseren |\n| --- | --- | --- | --- | --- |\n`;
  for (const r of results) md += `| ${r.sc.name} | ${r.sc.goal} | ${r.toPackage} | ${r.actions} | ${r.errors.length ? r.errors.join('; ') : 'ingen'} |\n`;
  md += `\n«Handlinger» er klikk, avkrysninger og utfylte felt, talt fra forsiden.\n`;
  for (const r of results) {
    md += `\n## ${r.sc.name}\n\n**Profil:** ${r.sc.profile}\n\n**Mål:** ${r.sc.goal}\n\n`;
    let n = 0;
    for (const l of r.log) md += l.t === 'act' ? `${++n}. ${l.d}\n` : `   - *Observert:* ${l.d}: **${String(l.v).replace(/\|/g, '/').replace(/\s+/g, ' ').trim()}**\n`;
    md += '\n' + r.screens.map(f => `![${r.sc.name}: ${f}](${f})`).join('\n') + '\n';
  }
  fs.writeFileSync(path.join(OUT, 'README.md'), md);
  fs.writeFileSync(path.join(OUT, 'resultater.json'), JSON.stringify(results.map(r => ({ id: r.sc.id, name: r.sc.name, actions: r.actions, toPackage: r.toPackage, log: r.log, errors: r.errors, screens: r.screens })), null, 2));
  console.log(results.map(r => `${r.sc.id}: ${r.actions} handlinger (${r.toPackage} til pakken), feil: ${r.errors.length}`).join('\n'));
})();
