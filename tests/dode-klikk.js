// Kjør: node tests/dode-klikk.js. Klikker på hver knapp og lenke på 32 sider og melder fra om klikk som ikke gjør noe.
// Finner «døde klikk»: knapper og lenker som ikke endrer noe når man trykker på dem.
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/npm-tools/node_modules/playwright')); }
const path = require('path');
const U = 'file://' + path.resolve(__dirname, '..', 'index.html');
const SETUPS = {
  'home': async p => { await p.goto(U + '#/'); },
  'wz1': async p => { await p.goto(U + '#/veiviser/1'); },
  'wz2': async p => { await p.goto(U + '#/veiviser/1'); await p.click('[data-v=stream]'); },
  'wz3': async p => { await SETUPS.wz2(p); await p.waitForTimeout(100); await p.click('[data-v=nyb]'); await p.waitForTimeout(100); await p.check('input[value=xlrmic]'); },
  'wz4': async p => { await SETUPS.wz3(p); await p.waitForTimeout(100); await p.click('.wz-nav .btn.primary'); },
  'forslag': async p => { await SETUPS.wz4(p); await p.waitForTimeout(100); await p.click('[data-act=nobudget]'); },
  'pakke': async p => { await p.goto(U + '#/pakke/stream/1?har=pc,xlrmic'); },
  'pakke-live': async p => { await p.goto(U + '#/pakke/live/2?har='); },
  'sporsmal': async p => { await SETUPS.forslag(p); await p.waitForTimeout(100); await p.click('.lv-seller a'); },
  'kasse': async p => { await SETUPS.pakke(p); await p.waitForTimeout(100); await p.click('.pk-sum [data-act=checkout]'); },
  'ordre': async p => { await SETUPS.kasse(p); await p.waitForTimeout(100); await p.fill('#c-name', 'A B'); await p.fill('#c-mail', 'a@b.no'); await p.click('#coform button[type=submit]'); },
  'selger': async p => { await p.goto(U + '#/selger'); },
  'kari': async p => { await p.goto(U + '#/selger/kari'); },
  'sander': async p => { await p.goto(U + '#/selger/sander'); },
  'ordre-selger': async p => { await p.goto(U + '#/selger/ordre/EM-48217'); },
  'tilbud': async p => { await p.goto(U + '#/tilbud/martin'); },
  'forslag': async p => { await p.goto(U + '#/pakke/stream/1?har=pc'); await p.waitForTimeout(100); await p.goto(U + '#/forslag'); },
  'sammenlign': async p => { await p.goto(U + '#/pakke/stream/1?har=pc'); await p.waitForTimeout(100); await p.goto(U + '#/forslag?vis=sammenlign'); },
  'presentasjon': async p => { await p.goto(U + '#/pakke/live/1?har='); await p.waitForTimeout(100); await p.goto(U + '#/presentasjon'); },
  'presentasjon-selger': async p => { await p.goto(U + '#/presentasjon/martin'); },
  'butikk': async p => { await p.goto(U + '#/selger'); await p.waitForTimeout(100); await p.click('[data-act=staffstart]'); await p.waitForTimeout(400); await p.goto(U + '#/pakke/pod/1?har=pc'); },
  'tilbud-avsla': async p => { await p.goto(U + '#/tilbud/martin'); await p.click('[data-act=offerpanel][data-k=avsla]'); await p.click('label.chip:has-text("For dyrt")'); },
  'tilbud-endre': async p => { await p.goto(U + '#/tilbud/martin'); await p.click('[data-act=offerpanel][data-k=endre]'); },
  'tilbud-avslatt': async p => { await p.goto(U + '#/tilbud/lina'); },
  'tilbud-endring': async p => { await p.goto(U + '#/tilbud/jonas'); },
  'jonas': async p => { await p.goto(U + '#/selger/jonas'); },
  'lina': async p => { await p.goto(U + '#/selger/lina'); },
  'epost': async p => { await p.goto(U + '#/epost/mevaordre'); },
  'epost-liste': async p => { await p.goto(U + '#/epost'); },
  'epost-mobil': async p => { await p.setViewportSize({ width: 390, height: 844 }); await p.goto(U + '#/epost/mmartin'); },
  'kasse-full': async p => { await p.goto(U + '#/pakke/stream/1?har=pc'); await p.waitForTimeout(100); await p.click('.pk-sum [data-act=checkout]'); },
  'om': async p => { await p.goto(U + '#/om'); },
};
(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const dead = [], errs = [];
  for (const [name, setup] of Object.entries(SETUPS)) {
    const ctx0 = await b.newContext({ viewport: { width: 1280, height: 900 } });
    const p0 = await ctx0.newPage(); await setup(p0); await p0.waitForTimeout(250);
    const n = await p0.evaluate(() => [...document.querySelectorAll('main a[href], main button, header a, footer a, footer button')].filter(e => e.offsetParent !== null && !e.closest('details:not([open])')).length);
    await ctx0.close();
    for (let i = 0; i < n; i++) {
      const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
      const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
      await setup(p); await p.waitForTimeout(200);
      const info = await p.evaluate(i => { const els = [...document.querySelectorAll('main a[href], main button, header a, footer a, footer button')].filter(e => e.offsetParent !== null && !e.closest('details:not([open])')); const el = els[i]; if (!el) return null; el.setAttribute('data-crawl', '1'); return { t: (el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 50), act: el.dataset.act || '', href: el.getAttribute('href') || '', dis: el.disabled || el.getAttribute('aria-disabled') === 'true', blank: el.target === '_blank' }; }, i);
      if (!info || info.dis || info.blank || /^https?:/.test(info.href)) { await ctx.close(); continue; }
      const snap = () => p.evaluate(() => [location.hash, document.querySelector('main').innerHTML.length + ':' + document.querySelector('main').innerHTML.slice(0, 2000).length, !!document.querySelector('dialog[open]'), !document.querySelector('#toast').hidden, !document.querySelector('#gloss').hidden, document.activeElement && document.activeElement.id, [...document.querySelectorAll('main textarea, main input')].map(e => e.value).join('¦'), document.querySelector('main').innerHTML].join('|'));
      const before = await snap();
      try { await p.click('[data-crawl="1"]', { timeout: 2000 }); } catch (e) { dead.push(`${name}: «${info.t}» kunne ikke klikkes (${e.message.split('\n')[0]})`); await ctx.close(); continue; }
      await p.waitForTimeout(250);
      const after = await snap();
      if (before === after) dead.push(`${name}: «${info.t}» [${info.act || info.href}]`);
      await ctx.close();
    }
  }
  console.log('DØDE KLIKK:\n' + (dead.join('\n') || 'ingen'));
  console.log('FEIL:\n' + (errs.join('\n') || 'ingen'));
  await b.close();
})();
