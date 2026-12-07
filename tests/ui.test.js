/* Automatiske tester av grensesnittet i en ekte nettleser (Playwright).
 * Kjør: npm install && npx playwright install chromium && node --test tests/ui.test.js
 * Testene går gjennom de viktigste stegene og sjekker kravene fra brukertesten og veilederens tilbakemelding.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  try { ({ chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/npm-tools/node_modules/playwright')); } catch (e2) { chromium = null; }
}
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const launch = () => chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

async function open(browser, hash, viewport) {
  const page = await browser.newPage({ viewport: viewport || { width: 1280, height: 900 } });
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
  await page.goto(URL + (hash || ''));
  await page.waitForSelector('h1');
  return page;
}
const text = (page, sel) => page.locator(sel).first().innerText();
// Sidebytter skjer når adressen endres (hashchange), så vi venter til riktig overskrift står på siden.
const onPage = (page, re) => page.waitForFunction(src => { const h = document.querySelector('h1'); return h && new RegExp(src).test(h.textContent); }, re.source);

test('grensesnittet', { skip: !chromium && 'Playwright er ikke installert' }, async (t) => {
  const browser = await launch();
  t.after(() => browser.close());

  await t.test('forsiden har én startknapp og prototypemerking', async () => {
    const p = await open(browser, '#/');
    assert.equal(await p.locator('main a.btn, main button.btn').count(), 1, 'én knapp på forsiden');
    assert.equal(await p.locator('[data-act=start]').count(), 1);
    assert.match(await text(p, '.proto-bar'), /Studentprototype/);
    assert.deepEqual(p.errors, []);
  });

  await t.test('Henrik: veiviseren gir to pakker innenfor budsjett, ingen blindvei', async () => {
    const p = await open(browser, '#/veiviser/1');
    await p.click('[data-act=use][data-v=stream]');
    await onPage(p, /Hvor mye vet du/);
    await p.click('[data-act=exp][data-v=nyb]');
    await onPage(p, /Har du noe/);
    await p.check('input[value=pc]');
    await p.check('input[value=xlrmic]');
    await p.click('text=Neste');
    await onPage(p, /Hvor mye vil du/);
    await p.locator('#bud').fill('6000');
    assert.match(await text(p, '#budhint'), /Innenfor budsjettet: Anbefalt/);
    await p.click('[data-act=toProposals]');
    await onPage(p, /pakker for streaming/);
    assert.equal(await p.locator('.lv:not(.lv-seller)').count(), 2);
    assert.match(await text(p, '.lv.rec'), /Passer budsjettet ditt/);
    await p.click('.lv.rec [data-act=pick]');
    await onPage(p, /Streaming: Anbefalt/);
    assert.match(await text(p, '.pk-status'), /Må kontrolleres av en selger/);
    assert.deepEqual(p.errors, []);
  });

  await t.test('«Usikker, eller noe annet?» går til en selger, og Tilbake går dit kunden kom fra', async () => {
    const p = await open(browser, '#/');
    await p.click('[data-act=start]'); await onPage(p, /Hva skal du bruke/);
    await p.click('[data-act=ask-other]'); await onPage(p, /Spør en selger/);
    await p.click('main .back'); await onPage(p, /Hva skal du bruke/);
    await p.click('[data-act=use][data-v=pod]'); await onPage(p, /Hvor mye vet du/);
    await p.click('[data-act=exp][data-v=litt]'); await onPage(p, /Har du noe/);
    await p.click('text=Jeg har ingenting av dette'); await onPage(p, /Hvor mye vil du/);
    await p.click('[data-act=nobudget]'); await onPage(p, /pakker for podkast/);
    await p.click('.lv-seller a'); await onPage(p, /Spør en selger/);
    await p.click('main .back'); await onPage(p, /pakker for podkast/);
    await p.goBack(); await onPage(p, /Spør en selger/);
    await p.goBack(); await onPage(p, /pakker for podkast/);
    await p.goBack(); await onPage(p, /Hvor mye vil du/);
  });

  await t.test('budsjett under den rimeligste pakken viser likevel pakker og en vei videre', async () => {
    const p = await open(browser, '#/veiviser/1');
    await p.click('[data-act=use][data-v=live]');
    await onPage(p, /Hvor mye vet du/);
    await p.click('[data-act=exp][data-v=nyb]');
    await onPage(p, /Har du noe/);
    await p.click('text=Jeg har ingenting av dette');
    await onPage(p, /Hvor mye vil du/);
    await p.locator('#bud').fill(await p.locator('#bud').getAttribute('min'));
    await p.click('[data-act=toProposals]');
    await onPage(p, /pakker for band/);
    assert.equal(await p.locator('.lv:not(.lv-seller)').count(), 3);
    assert.match(await text(p, '.note.warn'), /be en selger finne noe rimeligere/);
  });

  await t.test('fjerne en nødvendig del: advarsel, konsekvens og vei tilbake', async () => {
    const p = await open(browser, '#/pakke/stream/1?har=pc');
    await p.click('[data-act=remove][data-key=iface2]');
    assert.ok(await p.locator('dialog[open]').isVisible());
    assert.match(await text(p, 'dialog'), /Mikrofonen mangler lydkort/);
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('[data-key=iface2]').count() > 0, true, 'Esc lukker uten å fjerne');
    await p.click('[data-act=remove][data-key=iface2]');
    await p.click('[data-dlg=remove]');
    assert.match(await text(p, '.pk-status'), /kan ikke kobles sammen/);
    assert.ok(await p.locator('.ch-node.st-mangler').count() >= 1, 'bruddet vises i koblingsskjemaet');
    await p.locator('.ch-node.st-mangler [data-act=fix]').first().click();
    assert.match(await text(p, '.pk-status'), /Alt henger sammen/);
  });

  await t.test('fjerne tilbehør skjer uten advarsel og kan angres', async () => {
    const p = await open(browser, '#/pakke/stream/1?har=pc');
    await p.click('[data-act=remove][data-key=pop]');
    assert.equal(await p.locator('dialog[open]').count(), 0);
    await p.click('[data-act=undo]');
    assert.equal(await p.locator('[data-act=remove][data-key=pop]').count(), 1);
  });

  await t.test('bytte til USB-mikrofon fjerner deler som ikke trengs', async () => {
    const p = await open(browser, '#/pakke/stream/1?har=pc');
    await p.click('[data-act=swapopen][data-key=dynmic]');
    assert.match(await text(p, '.swap'), /trengs ikke lenger/);
    await p.click('[data-act=swap][data-v=usbmic]');
    assert.equal(await p.locator('[data-key=iface2]').count(), 0);
    assert.match(await text(p, '.pk-status'), /Alt henger sammen/);
  });

  await t.test('fagord forklares der de står', async () => {
    const p = await open(browser, '#/pakke/stream/1?har=pc');
    await p.locator('.gl[data-term=lydkort]').first().click();
    assert.match(await text(p, '#gloss'), /kobler mikrofoner og instrumenter til PC-en/);
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('#gloss').isHidden(), true);
  });

  await t.test('forespørsel til selger kommer fram i selgervisningen, og tilbud kan ikke sendes før alt er avklart', async () => {
    const p = await open(browser, '#/pakke/stream/1?har=pc,xlrmic');
    await p.click('.pk-sum [data-act=ask-pkg]');
    await onPage(p, /Send pakken til en selger/);
    await p.click('#reqform button[type=submit]');
    assert.equal(await p.locator('#e-name').isVisible(), true, 'feilmelding vises');
    await p.fill('#f-name', 'Henrik Larsen');
    await p.fill('#f-mail', 'henrik@eksempel.no');
    await p.click('#reqform button[type=submit]');
    await onPage(p, /sendt til en selger/);
    await p.click('text=Åpne i selgervisningen');
    await onPage(p, /Henrik Larsen/);
    assert.equal(await p.locator('[data-act=sendoffer]').getAttribute('aria-disabled'), 'true');
    await p.click('[data-act=decide][data-rule=R5][data-k=ok]');
    assert.equal(await p.locator('[data-act=sendoffer]').getAttribute('aria-disabled'), null);
    await p.click('[data-act=sendoffer]');
    await p.click('.sd-sent a');
    await onPage(p, /Tilbudet ditt/);
    await p.click('[data-act=accept]');
    await onPage(p, /Kassen/);
    assert.equal(await p.locator('.note.warn').count(), 0, 'kontrollert av selger: ingen advarsel i kassen');
  });

  await t.test('Kari: selgeren avklarer passive høyttalere, og kunden får ordrebekreftelse med dato og e-post øverst', async () => {
    const p = await open(browser, '#/selger/kari');
    await p.click('[data-act=decide][data-rule=R14][data-k=fix]');
    assert.match(await p.locator('#reply').inputValue(), /aktive PA-høyttalere/);
    await p.click('[data-act=sendoffer]');
    await p.click('.sd-sent a');
    await onPage(p, /Tilbudet ditt/);
    assert.match(await text(p, '.offer-items'), /Lagt til av selgeren/);
    await p.click('[data-act=accept]');
    await onPage(p, /Kassen/);
    await p.click('#coform button[type=submit]');
    await onPage(p, /Takk for bestillingen/);
    const facts = await text(p, '.keyfacts');
    assert.match(facts, /Levering/);
    assert.match(facts, /kari@eksempel\.no/);
    assert.match(await text(p, 'main'), /14 dagers angrerett/);
    assert.deepEqual(p.errors, []);
  });

  await t.test('kunde og selger i hver sin fane: forespørselen dukker opp hos selgeren uten å laste siden på nytt', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const seller = await ctx.newPage(); await seller.goto(URL + '#/selger'); await seller.waitForSelector('h1');
    const before = await seller.locator('table.inbox tbody tr').count();
    const cust = await ctx.newPage(); await cust.goto(URL + '#/pakke/stream/1?har=pc,xlrmic'); await cust.waitForSelector('h1');
    await cust.click('.pk-sum [data-act=ask-pkg]'); await onPage(cust, /Send pakken/);
    await cust.fill('#f-name', 'Henrik Larsen'); await cust.fill('#f-mail', 'henrik@eksempel.no');
    await cust.click('#reqform button[type=submit]'); await onPage(cust, /sendt til en selger/);
    await seller.waitForFunction(n => document.querySelectorAll('table.inbox tbody tr').length === n + 1, before);
    assert.match(await text(seller, 'table.inbox tbody'), /Henrik Larsen/);
    await cust.goto(URL + '#/epost'); await cust.waitForSelector('.mail-list');
    assert.match(await text(cust, '.mail-list'), /Vi har mottatt forespørselen din/);
    await ctx.close();
  });

  await t.test('kjøp gir bestilling hos selgeren, og kunden får e-post når pakken sendes', async () => {
    const p = await open(browser, '#/pakke/dj/0?har=pc');
    await p.click('.pk-sum [data-act=checkout]'); await onPage(p, /Kassen/);
    await p.fill('#c-name', 'Dina Sol'); await p.fill('#c-mail', 'dina@eksempel.no');
    await p.click('#coform button[type=submit]'); await onPage(p, /Takk for bestillingen/);
    const no = (await text(p, 'main .muted')).match(/EM-\d+/)[0];
    await p.click('text=Åpne bestillingen som selger'); await onPage(p, new RegExp(no));
    await p.click('[data-act=ostep][data-v=plukket]');
    await p.click('[data-act=ostep][data-v=sendt]');
    assert.match(await text(p, '.rs'), /Sendt/);
    await p.goto(URL + '#/epost'); await p.waitForSelector('.mail-list');
    const list = await text(p, '.mail-list');
    assert.match(list, new RegExp('Pakken din er sendt \\(' + no + '\\)'));
    assert.match(list, new RegExp('Ordrebekreftelse ' + no));
    assert.deepEqual(p.errors, []);
  });

  await t.test('bestilling uten kontroll av eget utstyr kan ikke plukkes før selgeren har avklart det', async () => {
    const p = await open(browser, '#/selger/ordre/EM-48217');
    assert.equal(await p.locator('[data-act=ostep]').getAttribute('aria-disabled'), 'true');
    await p.click('[data-act=ocontact]');
    await p.click('[data-act=oresolve]');
    assert.equal(await p.locator('[data-act=ostep]').getAttribute('aria-disabled'), null);
    await p.goto(URL + '#/epost'); await p.waitForSelector('.mail-list');
    assert.match(await text(p, '.mail-list'), /Vi vil sjekke utstyret ditt/);
  });

  await t.test('selgeren finner kunder med søk, og det som haster står øverst', async () => {
    const p = await open(browser, '#/selger');
    assert.match(await text(p, 'table.inbox tbody tr'), /Over fristen/, 'saken som er over fristen står øverst');
    await p.keyboard.press('/');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'wsq', '/ hopper til søket');
    await p.keyboard.type('kari');
    assert.equal(await p.locator('#caselist tr').count(), 1);
    assert.match(await text(p, '#caselist'), /Kari Bakken/);
    await p.fill('#wsq', 'EM-48217');
    assert.match(await text(p, '#caselist'), /Thomas Berg/);
    await p.fill('#wsq', 'finnes ikke');
    assert.match(await text(p, '#caselist'), /Ingen saker passer/);
    await p.fill('#wsq', '');
    await p.click('.ws-nav a[data-v=ferdig]');
    await onPage(p, /Ferdige/);
    await p.click('#caselist tr >> nth=0');
    await p.waitForFunction(() => /#\/selger\//.test(location.hash));
    assert.match(await text(p, '.sd-need'), /Kundehistorikk/);
  });

  await t.test('kunden kan lagre pakken og åpne den igjen fra e-posten', async () => {
    const p = await open(browser, '#/pakke/stream/1?har=pc,xlrmic');
    await p.click('[data-act=savepkg]');
    await p.fill('#save-mail', 'henrik@eksempel.no');
    await p.click('[data-dlg=send]');
    await p.goto(URL + '#/epost'); await p.waitForSelector('.mail-list');
    await p.click('text=Pakken din er lagret');
    await p.click('.mail-body a.btn');
    await onPage(p, /Streaming: Anbefalt/);
    assert.match(await text(p, '.items'), /Din mikrofon/);
  });

  await t.test('kunden kan avslå et tilbud med grunn, selgeren ser grunnen, og kunden kan ombestemme seg', async () => {
    const p = await open(browser, '#/tilbud/martin');
    assert.equal(await p.locator('[data-act=offerpanel][data-k=avsla]').isVisible(), true, 'avslå står like synlig som be om endringer');
    await p.click('[data-act=offerpanel][data-k=avsla]');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'dh', 'fokus flyttes til skjemaet');
    assert.equal(await p.locator('[data-hint=pris]').isVisible(), false);
    await p.click('label.chip:has-text("For dyrt")');
    assert.equal(await p.locator('[data-hint=pris]').isVisible(), true, 'for dyrt gir tilbud om et rimeligere forslag');
    await p.fill('#d-com', 'Fant samme mikrofon billigere.');
    await p.click('#declineform button[type=submit]');
    assert.match(await text(p, '.offer-state'), /Du avslo tilbudet/);
    assert.match(await text(p, '.offer-state'), /gjelder fortsatt til/);
    await p.click('.proto-note >> text=Åpne saken som selger');
    await onPage(p, /Martin Strand/);
    assert.match(await text(p, '.rs'), /Avslått/);
    const says = await text(p, '.cust-says');
    assert.match(says, /For dyrt/);
    assert.match(says, /Fant samme mikrofon billigere/);
    assert.equal(await p.locator('[data-act=sendoffer]').count(), 0, 'et avslått tilbud kan ikke sendes på nytt ved et uhell');
    await p.goto(URL + '#/selger'); await p.waitForSelector('#caselist');
    await p.click('.ws-nav a[data-v=ferdig]');
    await onPage(p, /Ferdige/);
    assert.match(await text(p, '#caselist'), /Avslått: for dyrt/);
    await p.goto(URL + '#/epost'); await p.waitForSelector('.mail-list');
    assert.match(await text(p, '.mail-list'), /Du har avslått tilbudet/);
    await p.goto(URL + '#/tilbud/martin'); await p.waitForSelector('.offer-state');
    await p.click('.offer-state >> text=Godta likevel');
    await onPage(p, /Kassen/);
    assert.deepEqual(p.errors, []);
  });

  await t.test('kunden ber om endringer, og selgeren sender et nytt tilbud som viser hva som er endret', async () => {
    const p = await open(browser, '#/tilbud/martin');
    await p.click('[data-act=offerpanel][data-k=endre]');
    await p.click('#changeform button[type=submit]');
    assert.equal(await p.locator('#e-ctext').isVisible(), true, 'tomt ønske gir feilmelding');
    await p.click('[data-act=csugg] >> text=Lavere pris');
    assert.match(await p.locator('#c-text').inputValue(), /rimeligere/);
    await p.click('#changeform button[type=submit]');
    assert.match(await text(p, '.offer-state'), /Du ba om endringer/);
    await p.goto(URL + '#/selger'); await p.waitForSelector('#caselist');
    assert.match(await text(p, '#caselist'), /Martin Strand[\s\S]*Lag nytt tilbud/, 'saken er tilbake i Krever handling');
    await p.goto(URL + '#/selger/martin'); await onPage(p, /Martin Strand/);
    assert.match(await text(p, '.cust-says'), /rimeligere/);
    assert.equal(await p.locator('[data-act=sendoffer]').getAttribute('aria-disabled'), 'true', 'kan ikke sende et likt tilbud uten forklaring');
    await p.click('[data-act=srm][data-key^=pop]');
    assert.equal(await p.locator('[data-act=sendoffer]').getAttribute('aria-disabled'), null);
    assert.match(await p.locator('#reply').inputValue(), /Tok ut popfilter/);
    assert.match(await p.locator('#reply').inputValue(), /mindre enn i forrige tilbud/);
    await p.click('[data-act=sendoffer]');
    assert.equal(await p.locator('[data-act=sqty]').count(), 0, 'et sendt tilbud er låst');
    await p.click('.sd-sent a');
    await onPage(p, /Nytt tilbud til deg/);
    assert.match(await text(p, '.offer-items'), /Popfilter[\s\S]*Tatt ut/);
    assert.match(await text(p, '.offer-was'), /mindre enn forrige tilbud/);
    await p.goto(URL + '#/epost'); await p.waitForSelector('.mail-list');
    assert.match(await text(p, '.mail-list'), /Nytt tilbud til deg/);
    assert.match(await text(p, '.mail-list'), /Vi har fått ønsket ditt/);
    assert.deepEqual(p.errors, []);
  });

  await t.test('innboksen viser navn og tydelige knapper, og på mobil vises listen og e-posten hver for seg', async () => {
    const p = await open(browser, '#/epost/mmartin');
    assert.match(await text(p, '.ml.cur'), /Martin Strand/);
    assert.match(await text(p, '.mail-body .mail-cta .btn'), /Se tilbudet og svar/);
    await p.click('.mv-case');
    await onPage(p, /Martin Strand/);
    assert.match(await p.evaluate(() => location.hash), /#\/selger\/martin/);
    const m = await open(browser, '#/epost', { width: 390, height: 844 });
    assert.equal(await m.locator('.mail-view').isVisible(), false, 'bare listen vises på mobil');
    await m.click('.ml >> text=Ordrebekreftelse EM-48190');
    await m.waitForSelector('.mail-head');
    assert.equal(await m.locator('.mail-pane').isVisible(), false, 'bare e-posten vises når den er åpnet');
    await m.click('.mv-back');
    await m.waitForSelector('.mail-pane .ml');
    assert.equal(await m.locator('.mail-pane').isVisible(), true, 'Innboks-knappen går tilbake til listen');
    assert.deepEqual([...p.errors, ...m.errors], []);
  });

  await t.test('visning, søk og åpne skjemaer står i adressen, og selgeren kan angre', async () => {
    const p = await open(browser, '#/selger?vis=ferdig');
    assert.match(await text(p, 'h1'), /Ferdige/);
    await p.fill('#wsq', 'lina');
    assert.match(await p.evaluate(() => location.hash), /vis=ferdig&q=lina/);
    await p.reload(); await p.waitForSelector('#caselist');
    assert.equal(await p.locator('#wsq').inputValue(), 'lina', 'søket er med etter ny innlasting');
    assert.equal(await p.locator('#caselist tr').count(), 1);
    await p.click('#caselist a');
    await onPage(p, /Lina Aas/);
    assert.match(await p.locator('.back').getAttribute('href'), /vis=ferdig&q=lina/, 'Arbeidslisten går tilbake til samme visning og søk');
    await p.goto(URL + '#/tilbud/martin?svar=avsla'); await p.waitForSelector('#declineform');
    await p.click('#declineform [data-k=""]');
    assert.doesNotMatch(await p.evaluate(() => location.hash), /svar=/, 'Avbryt fjerner skjemaet fra adressen');
    await p.goto(URL + '#/selger/kari'); await onPage(p, /Kari Bakken/);
    const before = await p.locator('.sd-pkg tbody tr:not(.removed)').count();
    await p.click('.sd-pkg [data-act=srm] >> nth=0');
    assert.equal(await p.locator('.sd-pkg tbody tr:not(.removed)').count(), before - 1);
    await p.click('#toast [data-act=undo]');
    assert.equal(await p.locator('.sd-pkg tbody tr:not(.removed)').count(), before, 'angre setter delen tilbake');
    assert.deepEqual(p.errors, []);
  });

  await t.test('pakkene kan sammenlignes del for del, og forskjellene kan vises alene', async () => {
    const p = await open(browser, '#/veiviser/4');
    await p.goto(URL + '#/pakke/stream/1?har=pc'); await onPage(p, /Streaming/);
    await p.goto(URL + '#/veiviser/4'); await onPage(p, /Hvor mye vil du bruke/);
    await p.click('[data-act=nobudget], [data-act=toProposals] >> nth=0');
    await onPage(p, /pakker for/);
    assert.equal(await p.locator('.pv.gen').count(), 1, 'pakkene kommer til syne med en kort animasjon etter veiviseren');
    assert.equal(await p.locator('.lv .lv-stage .photo').count() > 0, true, 'kortene har produktbilder');
    await p.click('.seg-links a >> text=Sammenlign');
    await p.waitForSelector('table.cmp');
    assert.equal(await p.locator('table.cmp thead th').count(), 4, 'én kolonne per pakke');
    const all = await p.locator('table.cmp tbody tr:not(.cmp-foot)').count();
    await p.click('.tgl');
    await p.waitForFunction(() => /forskjeller=1/.test(location.hash));
    assert.equal(await p.locator('table.cmp tbody tr.same').count(), 0, 'like rader skjules');
    assert.ok(await p.locator('table.cmp tbody tr:not(.cmp-foot)').count() <= all);
    await p.click('table.cmp [data-act=pick] >> nth=1');
    await onPage(p, /Streaming: Anbefalt/);
    assert.deepEqual(p.errors, []);
  });

  await t.test('pakken kan vises som presentasjon for kunden, og Esc lukker den', async () => {
    const p = await open(browser, '#/pakke/live/1?har=');
    await onPage(p, /Band og arrangement/);
    await p.click('.pk-sum a >> text=Vis som presentasjon');
    await p.waitForSelector('.pres');
    assert.equal(await p.evaluate(() => document.body.dataset.view), 'presentasjon');
    assert.equal(await p.locator('.top').isVisible(), false, 'arbeidsverktøyet er skjult i presentasjonen');
    assert.match(await text(p, '.proto-bar'), /Studentprototype/, 'prototypemerkingen står fortsatt');
    assert.match(await text(p, '.pres-facts'), /Totalt/);
    assert.ok(await p.locator('.pres-items li').count() >= 5);
    await p.keyboard.press('Escape');
    await onPage(p, /Band og arrangement: Anbefalt/);
    assert.match(await p.evaluate(() => location.hash), /#\/pakke/);
    assert.deepEqual(p.errors, []);
  });

  await t.test('butikkmodus: en medarbeider setter sammen en pakke med kunden og sender den som tilbud', async () => {
    const p = await open(browser, '#/selger');
    await p.click('[data-act=staffstart]');
    await onPage(p, /Hva skal du bruke/);
    assert.equal(await p.locator('.staffbar').isVisible(), true, 'det er tydelig at man er i butikkmodus');
    await p.goto(URL + '#/pakke/pod/1?har=pc'); await onPage(p, /Podkast/);
    await p.click('.pk-sum [data-act=staffoffer]');
    await p.waitForSelector('#presform');
    await p.click('#presform button[type=submit]');
    assert.equal(await p.locator('#e-pname').isVisible(), true, 'navn må fylles ut');
    await p.fill('#p-name', 'Nora Lund'); await p.fill('#p-mail', 'nora@eksempel.no');
    await p.click('#presform button[type=submit]');
    await onPage(p, /Nora Lund/);
    assert.match(await text(p, '.rs'), /Tilbud sendt/);
    assert.match(await text(p, '.sd-need'), /Satt sammen i butikken/);
    assert.equal(await p.locator('.staffbar').isVisible(), false, 'butikkmodus avsluttes når tilbudet er sendt');
    await p.goto(URL + '#/epost'); await p.waitForSelector('.mail-list');
    assert.match(await text(p, '.mail-list'), /Nora Lund[\s\S]*Tilbudet ditt er klart/);
    await p.goto(URL + '#/tilbud/' + (await p.evaluate(() => JSON.parse(localStorage.getItem('pakkegeneratoren-demo-v2')).requests[0].id)));
    await onPage(p, /Tilbudet ditt, Nora/);
    assert.deepEqual(p.errors, []);
  });

  await t.test('mobil: ingen sider er bredere enn skjermen', async () => {
    for (const h of ['#/', '#/veiviser/1', '#/pakke/live/2?har=', '#/pakke/stream/1?har=pc,xlrmic', '#/forslag?vis=sammenlign', '#/presentasjon', '#/presentasjon/martin', '#/tilbud/martin', '#/tilbud/jonas', '#/selger', '#/selger/kari', '#/selger/jonas', '#/selger/ordre', '#/selger/ordre/EM-48217', '#/epost', '#/epost/mevaordre', '#/om']) {
      const p = await open(browser, h, { width: 360, height: 780 });
      const w = await p.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(w <= 360, `${h}: ${w}px`);
      assert.deepEqual(p.errors, []);
      await p.close();
    }
  });
});
