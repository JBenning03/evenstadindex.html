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
    assert.equal(await p.locator('main a.btn.primary, main button.btn.primary').count(), 1);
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

  await t.test('mobil: ingen sider er bredere enn skjermen', async () => {
    for (const h of ['#/', '#/veiviser/1', '#/pakke/live/2?har=', '#/pakke/stream/1?har=pc,xlrmic', '#/selger', '#/selger/kari', '#/om']) {
      const p = await open(browser, h, { width: 360, height: 780 });
      const w = await p.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(w <= 360, `${h}: ${w}px`);
      assert.deepEqual(p.errors, []);
      await p.close();
    }
  });
});
