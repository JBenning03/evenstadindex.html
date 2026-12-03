/* Pakkegeneratoren – produktillustrasjoner som enkle strektegninger (SVG).
 * Tegnet for prototypen, slik at produktene er gjenkjennelige uten ekte produktbilder.
 */
(function (root) {
  'use strict';
  const F = 'fill="var(--ill)"';
  const I = {
    'mic': `<rect x="18" y="4" width="12" height="18" rx="6" ${F}/><path d="M18 11h12M18 15h12"/><path d="M20 22h8l-1.5 15h-5z"/><path d="M22 37h4v6h-4z"/>`,
    'mic-usb': `<rect x="17" y="4" width="14" height="22" rx="7" ${F}/><path d="M17 12h14M17 17h14"/><path d="M12 18c0 8 5 12 12 12s12-4 12-12"/><path d="M24 30v8M16 42h16M24 38v4"/><path d="M36 42c4 0 6-2 8-4" stroke-dasharray="2 3"/>`,
    'mic-broadcast': `<rect x="6" y="15" width="28" height="14" rx="6" ${F}/><path d="M28 15v14M31 15v14"/><path d="M10 22h14"/><path d="M14 29v6c0 3 2 5 5 5h10"/><path d="M34 22h6M40 18v8"/>`,
    'mic-condenser': `<rect x="17" y="4" width="14" height="22" rx="7" ${F}/><path d="M20 9v12M24 8v14M28 9v12"/><circle cx="24" cy="15" r="13" stroke-dasharray="3 3"/><path d="M24 28v10M18 43h12M24 38v5"/>`,
    'interface': `<rect x="5" y="14" width="38" height="20" rx="3" ${F}/><circle cx="14" cy="24" r="4.5"/><circle cx="26" cy="24" r="4.5"/><circle cx="14" cy="24" r="1.5"/><circle cx="26" cy="24" r="1.5"/><path d="M35 20v8M38.5 20v8"/>`,
    'podmixer': `<rect x="4" y="11" width="40" height="26" rx="3" ${F}/><path d="M12 17v14M20 17v14M28 17v14M36 17v14"/><rect x="9.5" y="25" width="5" height="3" rx="1"/><rect x="17.5" y="20" width="5" height="3" rx="1"/><rect x="25.5" y="23" width="5" height="3" rx="1"/><rect x="33.5" y="19" width="5" height="3" rx="1"/>`,
    'mixer': `<path d="M4 36 L9 12 H39 L44 36 Z" ${F}/><circle cx="14" cy="18" r="2"/><circle cx="21" cy="18" r="2"/><circle cx="28" cy="18" r="2"/><circle cx="35" cy="18" r="2"/><path d="M13 24v8M20 24v8M27 24v8M34 24v8"/><path d="M11 28h4M18 26h4M25 29h4M32 27h4"/>`,
    'dj': `<rect x="3" y="13" width="42" height="24" rx="4" ${F}/><circle cx="14" cy="25" r="7"/><circle cx="34" cy="25" r="7"/><circle cx="14" cy="25" r="1.5"/><circle cx="34" cy="25" r="1.5"/><path d="M24 18v11M21 32h6"/>`,
    'inline': `<rect x="13" y="19" width="22" height="10" rx="5" ${F}/><path d="M6 24h7M35 24h7"/><path d="M21 24h6M24 21v6"/>`,
    'hpamp': `<rect x="5" y="15" width="38" height="18" rx="3" ${F}/><circle cx="12" cy="21" r="2.2"/><circle cx="20" cy="21" r="2.2"/><circle cx="28" cy="21" r="2.2"/><circle cx="36" cy="21" r="2.2"/><circle cx="12" cy="28" r="1.2"/><circle cx="20" cy="28" r="1.2"/><circle cx="28" cy="28" r="1.2"/><circle cx="36" cy="28" r="1.2"/>`,
    'di': `<rect x="12" y="13" width="24" height="22" rx="3" ${F}/><circle cx="24" cy="22" r="4"/><path d="M18 30h12"/><path d="M4 22h8M36 22h8"/>`,
    'pop': `<circle cx="20" cy="18" r="12" ${F}/><path d="M12 12l16 12M10 18l14 10M16 8l14 12" opacity=".5"/><path d="M28 27c6 5 8 9 8 15M32 42h8"/>`,
    'shield': `<path d="M8 12c10-6 22-6 32 0v20c-10 6-22 6-32 0z" ${F}/><path d="M14 13v22M24 10v26M34 13v22" opacity=".5"/><path d="M24 36v8M18 44h12"/>`,
    'cable-xlr': `<circle cx="20" cy="24" r="12"/><circle cx="20" cy="24" r="7"/><path d="M32 24h4"/><rect x="36" y="19" width="8" height="10" rx="2" ${F}/><circle cx="40" cy="22.5" r=".8"/><circle cx="42" cy="25.5" r=".8"/><circle cx="38" cy="25.5" r=".8"/>`,
    'cable-jack': `<circle cx="20" cy="24" r="12"/><circle cx="20" cy="24" r="7"/><path d="M32 24h3"/><rect x="35" y="20.5" width="6" height="7" rx="1.5" ${F}/><path d="M41 24h4"/><path d="M43 23v2" />`,
    'arm': `<path d="M8 42h10M13 42V34"/><path d="M13 34 L22 18 L36 12"/><path d="M22 18 L30 26" opacity=".5"/><rect x="34" y="6" width="8" height="14" rx="4" ${F} transform="rotate(20 38 13)"/>`,
    'deskstand': `<rect x="19" y="5" width="10" height="16" rx="5" ${F}/><path d="M24 21v15"/><ellipse cx="24" cy="39" rx="11" ry="3.5" ${F}/>`,
    'floorstand': `<path d="M24 22v16M24 38l-9 7M24 38l9 7M24 38v7"/><path d="M24 22 L40 12"/><rect x="36" y="6" width="7" height="11" rx="3.5" ${F} transform="rotate(-30 40 11)"/><circle cx="24" cy="22" r="2"/>`,
    'spkstand': `<path d="M24 6v32M24 38l-10 7M24 38l10 7M24 38v7"/><rect x="18" y="4" width="12" height="4" rx="1" ${F}/><path d="M21 22h6"/>`,
    'headphones': `<path d="M9 28v-4c0-8.3 6.7-15 15-15s15 6.7 15 15v4"/><rect x="6" y="26" width="9" height="14" rx="3" ${F}/><rect x="33" y="26" width="9" height="14" rx="3" ${F}/>`,
    'monitor': `<rect x="13" y="5" width="22" height="38" rx="3" ${F}/><circle cx="24" cy="29" r="8"/><circle cx="24" cy="29" r="3"/><circle cx="24" cy="13" r="3.5"/>`,
    'pa': `<path d="M12 4h24l3 36H9z" ${F}/><circle cx="24" cy="26" r="9"/><circle cx="24" cy="26" r="3"/><path d="M19 11h10"/><path d="M14 44h20"/>`,
    'sub': `<rect x="6" y="8" width="36" height="34" rx="3" ${F}/><circle cx="24" cy="25" r="12"/><circle cx="24" cy="25" r="4"/>`,
    'wedge': `<path d="M4 38 L12 14 H40 L44 38 Z" ${F}/><circle cx="22" cy="27" r="7"/><circle cx="36" cy="24" r="3"/>`,
    'camera': `<rect x="10" y="12" width="28" height="16" rx="8" ${F}/><circle cx="24" cy="20" r="5"/><circle cx="24" cy="20" r="1.5"/><path d="M24 28v4M16 36h16M24 32v4"/>`,
    'light': `<rect x="10" y="6" width="28" height="18" rx="3" ${F}/><path d="M15 11h18M15 15h18M15 19h18" opacity=".55"/><path d="M24 24v14M16 42h16M24 38v4"/>`,
    'laptop': `<rect x="10" y="10" width="28" height="19" rx="2" ${F}/><path d="M5 34h38l-3 4H8z"/>`,
    'guitar': `<path d="M41 4l3 3M42 6L26 22"/><path d="M26 22c-2-3-7-3-9 0-1 2-1 3-3 3-5 1-7 6-4 10 3 5 10 5 13 1 1-2 1-3 3-4 4-1 5-6 0-10z" ${F}/><circle cx="18" cy="30" r="3"/><path d="M14 36l5-5"/>`,
  };
  function icon(kind, size) {
    const body = I[kind] || I['interface'];
    return `<svg class="ill" viewBox="0 0 48 48" width="${size || 48}" height="${size || 48}" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  }
  const api = { icon, kinds: Object.keys(I) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PGICONS = api;
})(this);
