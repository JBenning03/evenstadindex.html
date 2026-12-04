/* Pakkegeneratoren – produktbilder.
 * Tegnet for prototypen som enkle «produktfoto» i SVG, med materialer (grafitt, metall, nett) og skygge.
 * Strekikonene i icons.js brukes fortsatt der det er lite plass, for eksempel i koblingsskjemaet.
 * Prototypen har ikke ekte produktbilder fra Evenstad Musikk. De kommer fra produktkatalogen i en ekte løsning.
 */
(function (root) {
  'use strict';

  // Felles materialer. Legges inn én gang i dokumentet og brukes av alle bildene.
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
    <linearGradient id="pg-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b4b50"/><stop offset="1" stop-color="#1e1e21"/></linearGradient>
    <linearGradient id="pg-body-h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#232326"/><stop offset=".38" stop-color="#55555b"/><stop offset="1" stop-color="#1b1b1e"/></linearGradient>
    <linearGradient id="pg-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5c5c62"/><stop offset="1" stop-color="#3a3a3f"/></linearGradient>
    <linearGradient id="pg-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f6"/><stop offset="1" stop-color="#b4b4ba"/></linearGradient>
    <linearGradient id="pg-metal-h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9c9ca3"/><stop offset=".42" stop-color="#f5f5f7"/><stop offset="1" stop-color="#8d8d94"/></linearGradient>
    <linearGradient id="pg-cone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3c3c41"/><stop offset="1" stop-color="#121214"/></linearGradient>
    <pattern id="pg-mesh" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#d8d8dd"/><circle cx="1.5" cy="1.5" r=".75" fill="#55555b"/></pattern>
    <pattern id="pg-grille" width="3.2" height="3.2" patternUnits="userSpaceOnUse"><rect width="3.2" height="3.2" fill="#2a2a2e"/><circle cx="1.6" cy="1.6" r=".7" fill="#101012"/></pattern>
    <pattern id="pg-foam" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#2c2c30"/><path d="M0 3h6M3 0v6" stroke="#1d1d20" stroke-width="1.2"/></pattern>
    <filter id="pg-blur" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="2.6"/></filter>
  </defs></svg>`;

  const shadow = (cx = 60, w = 34, y = 108) => `<ellipse cx="${cx}" cy="${y}" rx="${w}" ry="4.5" fill="#000" opacity=".16" filter="url(#pg-blur)"/>`;
  const led = (x, y, c = '#34c759') => `<circle cx="${x}" cy="${y}" r="1.6" fill="${c}"/>`;
  const knob = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#pg-metal)" stroke="#2a2a2e" stroke-width=".8"/><path d="M${x} ${y - r + 1.2}V${y - r * .35}" stroke="#2a2a2e" stroke-width="1.2" stroke-linecap="round"/>`;
  const combo = (x, y) => `<circle cx="${x}" cy="${y}" r="6.2" fill="#111113" stroke="#77777d" stroke-width="1"/><circle cx="${x}" cy="${y}" r="2.2" fill="#3a3a3f"/><circle cx="${x - 3.2}" cy="${y - 2}" r=".7" fill="#8e8e93"/><circle cx="${x + 3.2}" cy="${y - 2}" r=".7" fill="#8e8e93"/><circle cx="${x}" cy="${y + 3.6}" r=".7" fill="#8e8e93"/>`;
  const fader = (x, y, h, pos) => `<rect x="${x - .8}" y="${y}" width="1.6" height="${h}" rx=".8" fill="#0e0e10"/><rect x="${x - 3.2}" y="${y + pos}" width="6.4" height="4" rx="1" fill="url(#pg-metal)" stroke="#1d1d20" stroke-width=".5"/>`;
  const driver = (cx, cy, r, dust = .32) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#0f0f11"/><circle cx="${cx}" cy="${cy}" r="${r * .86}" fill="url(#pg-cone)"/><circle cx="${cx}" cy="${cy}" r="${r * dust}" fill="#2c2c30" stroke="#4a4a4f" stroke-width=".6"/>`;

  const PHOTO = {
    // Dynamisk håndholdt mikrofon, litt på skrå
    'mic': `${shadow(62, 26)}<g transform="rotate(-24 60 60)">
      <path d="M52 52h16l-3 44a5 5 0 0 1-5 4.5h0a5 5 0 0 1-5-4.5z" fill="url(#pg-body-h)"/>
      <rect x="52" y="49" width="16" height="6" rx="1.5" fill="#2a2a2e"/>
      <path d="M47 33a13 13 0 0 1 26 0v12a5 5 0 0 1-5 5H52a5 5 0 0 1-5-5z" fill="url(#pg-mesh)" stroke="#a1a1a6" stroke-width="1.2"/>
      <path d="M47 40h26" stroke="#a1a1a6" stroke-width="1.2"/>
      <path d="M55 99h10" stroke="#8e8e93" stroke-width="1.4"/></g>`,
    // USB-mikrofon på bordfot
    'mic-usb': `${shadow(60, 30)}
      <ellipse cx="60" cy="101" rx="26" ry="6" fill="url(#pg-body)"/><rect x="57" y="78" width="6" height="22" fill="url(#pg-body-h)"/>
      <path d="M40 54v14a20 20 0 0 0 40 0V54" fill="none" stroke="#3a3a3f" stroke-width="4" stroke-linecap="round"/>
      <rect x="47" y="16" width="26" height="60" rx="13" fill="url(#pg-body-h)"/>
      <path d="M49 30a11 11 0 0 1 22 0v14H49z" fill="url(#pg-mesh)"/>
      <circle cx="60" cy="56" r="4" fill="url(#pg-metal)" stroke="#1d1d20" stroke-width=".8"/>${led(60, 66)}
      <circle cx="80" cy="62" r="2.4" fill="url(#pg-metal)"/><circle cx="40" cy="62" r="2.4" fill="url(#pg-metal)"/>`,
    // Kringkastingsmikrofon med bøyle
    'mic-broadcast': `${shadow(58, 30)}
      <path d="M84 44c10 0 12 10 6 18l-10 14" fill="none" stroke="#2c2c30" stroke-width="5" stroke-linecap="round"/>
      <rect x="22" y="36" width="64" height="30" rx="14" fill="url(#pg-body)"/>
      <path d="M22 51a14 14 0 0 1 14-15h8v30h-8a14 14 0 0 1-14-15z" fill="url(#pg-foam)"/>
      <rect x="52" y="34" width="6" height="34" rx="2" fill="url(#pg-metal)"/>
      <circle cx="73" cy="51" r="3" fill="url(#pg-metal)" stroke="#1d1d20" stroke-width=".6"/>
      <path d="M78 76l-6 26M66 102h16" stroke="#3a3a3f" stroke-width="4" stroke-linecap="round"/>`,
    // Kondensatormikrofon i opphengsring
    'mic-condenser': `${shadow(60, 28)}
      <circle cx="60" cy="58" r="30" fill="none" stroke="#3a3a3f" stroke-width="3"/>
      <path d="M33 46l14 6M87 46l-14 6M33 70l14-6M87 70l-14-6" stroke="#8e8e93" stroke-width="1.3"/>
      <rect x="46" y="14" width="28" height="70" rx="14" fill="url(#pg-body-h)"/>
      <path d="M48 28a12 12 0 0 1 24 0v20H48z" fill="url(#pg-mesh)"/>
      <rect x="46" y="50" width="28" height="3" fill="url(#pg-metal)"/>
      <circle cx="60" cy="40" r="5.5" fill="none" stroke="#6e6e73" stroke-width="1"/>
      <path d="M60 88v14M50 102h20" stroke="#3a3a3f" stroke-width="4" stroke-linecap="round"/>`,
    // USB-lydkort
    'interface': `${shadow(60, 40, 92)}
      <path d="M18 54l8-10h68l8 10z" fill="url(#pg-top)"/>
      <rect x="18" y="54" width="84" height="34" rx="4" fill="url(#pg-body)"/>
      ${combo(32, 71)}${combo(50, 71)}
      <circle cx="74" cy="70" r="9.5" fill="url(#pg-metal)" stroke="#1d1d20" stroke-width=".8"/><circle cx="74" cy="70" r="6.5" fill="none" stroke="#b4b4ba" stroke-width=".6"/>
      <circle cx="93" cy="72" r="3" fill="#0e0e10" stroke="#6e6e73" stroke-width=".8"/>
      ${led(40, 60)}${led(44, 60)}${led(48, 60, '#ffd60a')}
      <rect x="26" y="47" width="22" height="3" rx="1.5" fill="#6e6e73"/>`,
    // Podkastmikser
    'podmixer': `${shadow(60, 44, 96)}
      <path d="M12 86l10-44h76l10 44z" fill="url(#pg-top)"/><path d="M12 86h96v6H12z" fill="#1c1c1f"/>
      ${fader(32, 58, 22, 10)}${fader(46, 58, 22, 4)}${fader(60, 58, 22, 13)}${fader(74, 58, 22, 7)}
      <circle cx="32" cy="50" r="3" fill="url(#pg-metal)"/><circle cx="46" cy="50" r="3" fill="url(#pg-metal)"/><circle cx="60" cy="50" r="3" fill="url(#pg-metal)"/><circle cx="74" cy="50" r="3" fill="url(#pg-metal)"/>
      <rect x="84" y="50" width="8" height="8" rx="2" fill="#34c759" opacity=".85"/><rect x="94" y="50" width="8" height="8" rx="2" fill="#ff9f0a" opacity=".85"/>
      <rect x="84" y="61" width="8" height="8" rx="2" fill="#0a84ff" opacity=".85"/><rect x="94" y="61" width="8" height="8" rx="2" fill="#bf5af2" opacity=".85"/>
      ${knob(93, 79, 5)}`,
    // Analog mikser
    'mixer': `${shadow(60, 46, 98)}
      <path d="M10 90l12-62h76l12 62z" fill="url(#pg-top)"/><path d="M10 90h100v6H10z" fill="#1c1c1f"/>
      ${[28, 40, 52, 64].map(x => `<circle cx="${x}" cy="38" r="3" fill="url(#pg-metal)"/><circle cx="${x}" cy="48" r="3" fill="#ff9f0a" opacity=".9"/><circle cx="${x}" cy="58" r="3" fill="#0a84ff" opacity=".9"/>`).join('')}
      ${fader(28, 66, 18, 6)}${fader(40, 66, 18, 10)}${fader(52, 66, 18, 4)}${fader(64, 66, 18, 8)}
      <rect x="76" y="36" width="20" height="26" rx="2" fill="#141416"/>${led(82, 44)}${led(82, 50)}${led(82, 56, '#ffd60a')}${led(90, 44)}${led(90, 50)}${led(90, 56, '#ffd60a')}
      ${fader(80, 66, 18, 5)}${fader(92, 66, 18, 5)}`,
    // DJ-kontroller
    'dj': `${shadow(60, 50, 94)}
      <path d="M6 84l8-36h92l8 36z" fill="url(#pg-top)"/><path d="M6 84h108v6H6z" fill="#1c1c1f"/>
      <ellipse cx="32" cy="64" rx="17" ry="11" fill="#141416" stroke="#77777d" stroke-width="1"/><ellipse cx="32" cy="64" rx="11" ry="7" fill="url(#pg-metal)"/><ellipse cx="32" cy="64" rx="3" ry="2" fill="#2a2a2e"/>
      <ellipse cx="88" cy="64" rx="17" ry="11" fill="#141416" stroke="#77777d" stroke-width="1"/><ellipse cx="88" cy="64" rx="11" ry="7" fill="url(#pg-metal)"/><ellipse cx="88" cy="64" rx="3" ry="2" fill="#2a2a2e"/>
      ${fader(54, 56, 18, 8)}${fader(66, 56, 18, 3)}<rect x="52" y="78" width="16" height="3" rx="1.5" fill="url(#pg-metal)"/>
      ${[16, 24, 40, 48].map(x => `<rect x="${x - 3}" y="78" width="6" height="4" rx="1" fill="#0a84ff" opacity=".85"/>`).join('')}
      ${[72, 80, 96, 104].map(x => `<rect x="${x - 3}" y="78" width="6" height="4" rx="1" fill="#ff375f" opacity=".85"/>`).join('')}`,
    // Inline-forsterker
    'inline': `${shadow(60, 30, 78)}
      <path d="M8 66c10 0 14-6 22-6" fill="none" stroke="#2c2c30" stroke-width="3"/><path d="M90 60c8 0 12 6 22 6" fill="none" stroke="#2c2c30" stroke-width="3"/>
      <rect x="30" y="50" width="60" height="20" rx="10" fill="url(#pg-metal-h)" transform="rotate(0)"/>
      <rect x="36" y="50" width="3" height="20" fill="#8e8e93" opacity=".6"/><rect x="81" y="50" width="3" height="20" fill="#8e8e93" opacity=".6"/>
      <text x="60" y="63.5" text-anchor="middle" font-family="Archivo, sans-serif" font-size="7" font-weight="700" fill="#3a3a3f">+25 dB</text>`,
    // Hodetelefonforsterker
    'hpamp': `${shadow(60, 40, 86)}
      <path d="M20 52l6-8h68l6 8z" fill="url(#pg-top)"/>
      <rect x="20" y="52" width="80" height="28" rx="3" fill="url(#pg-body)"/>
      ${[32, 50, 68, 86].map(x => `${knob(x, 62, 4.5)}<circle cx="${x}" cy="73" r="2.4" fill="#0e0e10" stroke="#6e6e73" stroke-width=".7"/>`).join('')}${led(96, 58)}`,
    // DI-boks
    'di': `${shadow(60, 30, 90)}
      <path d="M36 44l6-8h36l6 8z" fill="#9b9ba1"/>
      <rect x="36" y="44" width="48" height="42" rx="3" fill="url(#pg-metal)" stroke="#8e8e93" stroke-width=".8"/>
      <circle cx="48" cy="56" r="4" fill="#111113" stroke="#6e6e73"/><circle cx="72" cy="56" r="4" fill="#111113" stroke="#6e6e73"/>
      <rect x="54" y="68" width="12" height="6" rx="1.5" fill="#2a2a2e"/><rect x="56" y="69" width="4" height="4" rx="1" fill="#d1d1d6"/>
      <text x="60" y="82" text-anchor="middle" font-family="Archivo, sans-serif" font-size="6.5" font-weight="700" fill="#48484c">DI</text>`,
    // Popfilter
    'pop': `${shadow(56, 24)}
      <path d="M58 62c10 14 16 22 18 40" fill="none" stroke="#3a3a3f" stroke-width="3" stroke-linecap="round"/>
      <rect x="70" y="98" width="16" height="6" rx="2" fill="#2a2a2e"/>
      <circle cx="46" cy="44" r="24" fill="#2c2c30" opacity=".18"/><circle cx="46" cy="44" r="24" fill="none" stroke="#1d1d20" stroke-width="3"/>
      <path d="M28 36l36 16M26 46l34 16M32 28l32 14" stroke="#1d1d20" stroke-width=".6" opacity=".35"/>`,
    // Refleksjonsskjerm
    'shield': `${shadow(60, 36)}
      <path d="M22 30c24-10 52-10 76 0v42c-24 10-52 10-76 0z" fill="url(#pg-foam)"/>
      <path d="M22 30c24-10 52-10 76 0" fill="none" stroke="#8e8e93" stroke-width="2"/><path d="M22 72c24 10 52 10 76 0" fill="none" stroke="#8e8e93" stroke-width="2"/>
      <path d="M60 80v20M44 102h32" stroke="#3a3a3f" stroke-width="4" stroke-linecap="round"/>`,
    // XLR-kabel, kveilet
    'cable-xlr': `${shadow(60, 34, 96)}
      <ellipse cx="56" cy="66" rx="30" ry="22" fill="none" stroke="#1d1d20" stroke-width="4"/>
      <ellipse cx="56" cy="64" rx="24" ry="17" fill="none" stroke="#2c2c30" stroke-width="4"/>
      <ellipse cx="56" cy="62" rx="18" ry="12" fill="none" stroke="#1d1d20" stroke-width="4"/>
      <path d="M82 76c8 6 12 10 14 14" fill="none" stroke="#1d1d20" stroke-width="4"/>
      <rect x="90" y="84" width="10" height="16" rx="2.5" fill="url(#pg-metal-h)" transform="rotate(-30 95 92)"/>
      <path d="M30 56c-8-6-10-12-10-18" fill="none" stroke="#1d1d20" stroke-width="4"/>
      <rect x="14" y="22" width="12" height="18" rx="3" fill="url(#pg-body-h)"/><rect x="15" y="20" width="10" height="4" rx="1" fill="url(#pg-metal)"/>`,
    // Jack-kabel, kveilet
    'cable-jack': `${shadow(60, 34, 96)}
      <ellipse cx="56" cy="66" rx="30" ry="22" fill="none" stroke="#202024" stroke-width="3.5"/>
      <ellipse cx="56" cy="64" rx="24" ry="17" fill="none" stroke="#2e2e33" stroke-width="3.5"/>
      <ellipse cx="56" cy="62" rx="18" ry="12" fill="none" stroke="#202024" stroke-width="3.5"/>
      <path d="M82 76c8 6 12 10 14 14" fill="none" stroke="#202024" stroke-width="3.5"/>
      <g transform="rotate(-30 95 92)"><rect x="91" y="82" width="9" height="14" rx="2" fill="url(#pg-body-h)"/><rect x="94" y="96" width="3" height="9" fill="url(#pg-metal-h)"/></g>
      <path d="M30 56c-8-6-10-12-10-18" fill="none" stroke="#202024" stroke-width="3.5"/>
      <rect x="15.5" y="24" width="9" height="14" rx="2" fill="url(#pg-body-h)"/><rect x="18.5" y="15" width="3" height="9" fill="url(#pg-metal-h)"/>`,
    // Mikrofonarm
    'arm': `${shadow(40, 18, 106)}
      <rect x="28" y="94" width="22" height="10" rx="2" fill="url(#pg-body)"/><rect x="36" y="80" width="6" height="16" fill="#2a2a2e"/>
      <path d="M39 82L60 48L92 32" fill="none" stroke="#2c2c30" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M44 80L64 52" stroke="#8e8e93" stroke-width="1.2"/><path d="M64 46L90 34" stroke="#8e8e93" stroke-width="1.2"/>
      <circle cx="60" cy="48" r="4" fill="url(#pg-metal)" stroke="#2a2a2e"/>
      <rect x="88" y="26" width="8" height="22" rx="4" fill="url(#pg-body-h)" transform="rotate(14 92 37)"/>`,
    // Bordstativ
    'deskstand': `${shadow(60, 26)}
      <ellipse cx="60" cy="100" rx="24" ry="6" fill="url(#pg-body)"/><rect x="58" y="50" width="4" height="50" fill="url(#pg-metal-h)"/>
      <path d="M54 46h12l-2 6h-8z" fill="#2a2a2e"/><path d="M53 40c0-4 3-6 7-6s7 2 7 6" fill="none" stroke="#2a2a2e" stroke-width="3"/>`,
    // Gulvstativ med bom
    'floorstand': `${shadow(58, 34)}
      <path d="M58 48v42M58 90L34 104M58 90L82 104M58 90l2 14" stroke="#2c2c30" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M58 48L96 22" stroke="#3a3a3f" stroke-width="3" stroke-linecap="round"/><path d="M58 48L44 58" stroke="#3a3a3f" stroke-width="3" stroke-linecap="round"/>
      <circle cx="40" cy="61" r="5" fill="url(#pg-body)"/><circle cx="58" cy="48" r="3.4" fill="url(#pg-metal)" stroke="#2a2a2e"/>
      <path d="M92 18l8-4 2 4-8 4z" fill="#2a2a2e"/>`,
    // Høyttalerstativ
    'spkstand': `${shadow(60, 32)}
      <rect x="58" y="12" width="4" height="78" fill="url(#pg-metal-h)"/><rect x="56" y="50" width="8" height="40" fill="url(#pg-body-h)"/>
      <path d="M60 90L36 104M60 90L84 104M60 90v14" stroke="#2c2c30" stroke-width="3.5" stroke-linecap="round"/>
      <rect x="54" y="46" width="12" height="5" rx="1.5" fill="#2a2a2e"/><path d="M50 12h20" stroke="#2a2a2e" stroke-width="3" stroke-linecap="round"/>`,
    // Lukkede hodetelefoner
    'headphones': `${shadow(60, 34)}
      <path d="M30 70V56c0-17 13-30 30-30s30 13 30 30v14" fill="none" stroke="#2a2a2e" stroke-width="6" stroke-linecap="round"/>
      <path d="M33 34c7-8 16-12 27-12s20 4 27 12" fill="none" stroke="url(#pg-metal)" stroke-width="2"/>
      <rect x="20" y="62" width="20" height="34" rx="9" fill="url(#pg-body-h)"/><rect x="80" y="62" width="20" height="34" rx="9" fill="url(#pg-body-h)"/>
      <rect x="36" y="66" width="7" height="26" rx="3.5" fill="#3a3a3f"/><rect x="77" y="66" width="7" height="26" rx="3.5" fill="#3a3a3f"/>
      <rect x="27" y="60" width="6" height="4" rx="1" fill="url(#pg-metal)"/><rect x="87" y="60" width="6" height="4" rx="1" fill="url(#pg-metal)"/>`,
    // Aktive høyttalere / studiomonitorer, par
    'monitor': `${shadow(60, 46, 104)}
      <g><rect x="14" y="26" width="40" height="76" rx="4" fill="url(#pg-body)"/>${driver(34, 44, 7.5)}${driver(34, 76, 15)}${led(48, 96)}</g>
      <g><rect x="66" y="26" width="40" height="76" rx="4" fill="url(#pg-body)"/>${driver(86, 44, 7.5)}${driver(86, 76, 15)}</g>`,
    // Aktiv PA-høyttaler, sett forfra, med håndtak og horn bak grillen
    'pa': `${shadow(60, 30, 108)}
      <path d="M34 10h52a4 4 0 0 1 4 4l4 86a4 4 0 0 1-4 4H30a4 4 0 0 1-4-4l4-86a4 4 0 0 1 4-4z" fill="url(#pg-body)"/>
      <rect x="48" y="14" width="24" height="5" rx="2.5" fill="#0e0e10"/>
      <path d="M35 24h50l3.4 74H31.6z" fill="url(#pg-grille)" stroke="#5a5a60" stroke-width=".8"/>
      <path d="M48 30h24l-4 12H52z" fill="#0b0b0d" opacity=".55"/>
      <circle cx="60" cy="70" r="20" fill="#0b0b0d" opacity=".35"/>
      <rect x="54" y="92" width="12" height="2.4" rx="1.2" fill="url(#pg-metal)"/>`,
    // Subwoofer
    'sub': `${shadow(60, 42, 104)}
      <rect x="16" y="22" width="88" height="80" rx="4" fill="url(#pg-body)"/>
      ${driver(60, 62, 32, .26)}
      <rect x="22" y="28" width="14" height="3" rx="1.5" fill="#6e6e73"/>`,
    // Scenemonitor (kile)
    'wedge': `${shadow(60, 46, 98)}
      <path d="M12 94L30 44h66l12 50z" fill="url(#pg-body)"/>
      <path d="M33 50h60l9 38H20z" fill="url(#pg-grille)"/>
      <path d="M12 94h96" stroke="#141416" stroke-width="3"/>`,
    // Webkamera
    'camera': `${shadow(60, 26, 100)}
      <rect x="32" y="40" width="56" height="26" rx="13" fill="url(#pg-body-h)"/>
      <circle cx="60" cy="53" r="9" fill="#0e0e10" stroke="url(#pg-metal)" stroke-width="2"/><circle cx="60" cy="53" r="4" fill="#1f2a44"/><circle cx="58" cy="51" r="1.4" fill="#cfd8ff" opacity=".8"/>
      ${led(78, 50)}
      <path d="M52 66l-6 30h28l-6-30" fill="#2a2a2e"/>`,
    // LED-lys med bordstativ
    'light': `${shadow(60, 24)}
      <rect x="32" y="16" width="56" height="40" rx="5" fill="url(#pg-body)"/>
      <rect x="36" y="20" width="48" height="32" rx="3" fill="#f2f2f4"/>
      <g fill="#ffffff" opacity=".9">${[42, 50, 58, 66, 74].map(x => [26, 33, 40, 47].map(y => `<circle cx="${x + 2}" cy="${y}" r="1.4"/>`).join('')).join('')}</g>
      <path d="M60 56v42M48 100h24" stroke="#2c2c30" stroke-width="4" stroke-linecap="round"/>`,
    // Kundens egen PC
    'laptop': `${shadow(60, 46, 98)}
      <rect x="26" y="26" width="68" height="46" rx="4" fill="url(#pg-body)"/><rect x="30" y="30" width="60" height="38" rx="1.5" fill="#1c2733"/>
      <path d="M16 74h88l-6 14H22z" fill="url(#pg-metal)"/><path d="M50 74h20" stroke="#8e8e93" stroke-width="2"/>`,
    // Kundens eget instrument
    'guitar': `${shadow(58, 24)}
      <g transform="rotate(-28 60 60)">
      <rect x="56" y="6" width="8" height="54" rx="2" fill="#3a2a1d"/><rect x="54" y="2" width="12" height="10" rx="2" fill="#2a1f16"/>
      <path d="M60 52c-14 0-20 8-18 18 1 6-4 10-4 18 0 12 10 20 22 20s22-8 22-20c0-8-5-12-4-18 2-10-4-18-18-18z" fill="#8a5a2b"/>
      <circle cx="60" cy="78" r="7" fill="#24180f"/><rect x="54" y="94" width="12" height="3" rx="1" fill="#24180f"/>
      <path d="M58.5 8v88M61.5 8v88" stroke="#e5e5ea" stroke-width=".5"/></g>`,
  };

  function photo(kind, size, label) {
    const body = PHOTO[kind];
    if (!body) return '';
    const a = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
    return `<svg class="photo" viewBox="0 0 120 120" width="${size || 120}" height="${size || 120}" ${a}>${body}</svg>`;
  }
  function installDefs(doc) {
    if (!doc || doc.getElementById('pg-defs')) return;
    const wrap = doc.createElement('div'); wrap.id = 'pg-defs'; wrap.innerHTML = DEFS;
    doc.body.insertBefore(wrap, doc.body.firstChild);
  }
  const api = { photo, installDefs, kinds: Object.keys(PHOTO) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.EvenstadProducts = api; if (root.document) installDefs(root.document); }
})(typeof window !== 'undefined' ? window : globalThis);
