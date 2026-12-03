/* Pakkegeneratoren – produktdata og pakkemaler.
 * Alle produkter er generiske og alle priser er eksempelpriser (mock-data).
 * Ekte priser, lager og varenummer skal i en ferdig løsning hentes fra Evenstads produktfeed.
 */
(function (root) {
  'use strict';

  // caps = tekniske egenskaper som reglene i pakkesjekken bruker.
  //   xlrmic/usbmic: mikrofontype, lowgain: gir lite signal, phantom_need: trenger 48 V
  //   iface/mixer: knutepunkt for mikrofoner, in: mikrofoninnganger, hpout: hodetelefonutganger
  //   phantom: kan gi 48 V, aux: egne monitorutganger, inamp: inline-forsterker
  //   xlr: XLR-kabel, sig: signalkabler til PA, linecab: linjekabel til monitorer/høyttalere
  //   stand: mikrofonstativ, hp: hodetelefoner, mon: par studiomonitorer/aktive høyttalere
  //   pa: én PA-høyttaler, smon: scenemonitor, djctrl: DJ-kontroller, needsPc: kobles til PC
  const PRODUCTS = {
    // Mikrofoner
    usbmic: { n: 'USB-mikrofon', p: 1290, kind: 'mic-usb', cat: 'mic', s: 'lager', caps: { usbmic: 1, needsPc: 1 },
      spec: 'USB-C, kardioide', why: 'Kobles rett i PC-en med USB. Den enkleste løsningen, og du trenger ikke lydkort.' },
    dynmic: { n: 'Dynamisk XLR-mikrofon', p: 1590, kind: 'mic', cat: 'mic', s: 'lager', caps: { xlrmic: 1 },
      spec: 'XLR, dynamisk', why: 'Robust mikrofon som tar opp stemmen din og lite av rommet rundt, for eksempel PC-vifta og tastaturet. Kobles med XLR-kabel til et lydkort eller en mikser.' },
    bcmic: { n: 'Kringkastingsmikrofon', p: 4290, kind: 'mic-broadcast', cat: 'mic', s: 'lev', caps: { xlrmic: 1, lowgain: 1 },
      spec: 'XLR, dynamisk, lav utgang', why: 'Typen mange podkastere og streamere bruker. Den gir svært lite signal, så den trenger en inline-forsterker eller et kraftig lydkort.' },
    condmic: { n: 'Kondensatormikrofon for sang', p: 1890, kind: 'mic-condenser', cat: 'mic', s: 'lager', caps: { xlrmic: 1, phantom_need: 1 },
      spec: 'XLR, kondensator, 48 V', why: 'Fanger detaljer i stemmen og i akustiske instrumenter. Trenger fantommating fra lydkortet, og det har alle lydkortene i pakkene.' },
    vocmic: { n: 'Vokalmikrofon', p: 1090, kind: 'mic', cat: 'mic', s: 'lager', caps: { xlrmic: 1 },
      spec: 'XLR, dynamisk, scene', why: 'Solid scenemikrofon som tåler å bli holdt i hånda og tar lite lyd fra høyttalerne, så det blir mindre fare for hyl.' },
    // Lydkort og miksere
    iface2: { n: 'USB-lydkort, 2 innganger', p: 1490, kind: 'interface', cat: 'hub', s: 'lager', caps: { iface: 1, in: 2, hpout: 1, phantom: 1, needsPc: 1 },
      spec: '2 × XLR/jack, 48 V, USB-C', why: 'Lydkortet gjør om signalet fra mikrofonen til noe PC-en forstår. En XLR-mikrofon kan ikke kobles rett i PC-en uten.' },
    iface4: { n: 'USB-lydkort, 4 innganger', p: 2990, kind: 'interface', cat: 'hub', s: 'lev', caps: { iface: 1, in: 4, hpout: 2, phantom: 1, needsPc: 1 },
      spec: '4 × XLR/jack, 48 V, 2 hodetelefonutg.', why: 'Som lydkortet med to innganger, men med plass til fire mikrofoner eller instrumenter samtidig.' },
    podmix: { n: 'Podkastmikser, 4 innganger', p: 3990, kind: 'podmixer', cat: 'hub', s: 'lev', caps: { iface: 1, in: 4, hpout: 4, phantom: 1, needsPc: 1 },
      spec: '4 × XLR, 4 hodetelefonutg., USB', why: 'Lydkort og mikser i ett, laget for samtaler. Hver deltaker får egen volumknapp og egen hodetelefonutgang.' },
    mix6: { n: 'Analog mikser, 6 kanaler', p: 1990, kind: 'mixer', cat: 'hub', s: 'lager', caps: { mixer: 1, in: 4, hpout: 1, phantom: 1 },
      spec: '4 mikrofoninnganger, 48 V', why: 'Samler mikrofonene og styrer volumet ut til høyttalerne. Har fire mikrofoninnganger.' },
    mix12: { n: 'Mikser, 12 kanaler med effekter', p: 4990, kind: 'mixer', cat: 'hub', s: 'lager', caps: { mixer: 1, in: 8, hpout: 1, phantom: 1, aux: 1 },
      spec: '8 mikrofoninnganger, romklang, 2 monitorutg.', why: 'Plass til et helt band, innebygd romklang og egne utganger til scenemonitorer.' },
    djctrl: { n: 'DJ-kontroller, 2 kanaler', p: 2990, kind: 'dj', cat: 'hub', s: 'lager', caps: { djctrl: 1, hpout: 1, needsPc: 1 },
      spec: '2 decker, USB, RCA ut', why: 'Styrer musikken i DJ-programmet på PC-en, med to «decker», en liten mikser og egen utgang for hodetelefoner.' },
    djctrl4: { n: 'DJ-kontroller, 4 kanaler med skjermer', p: 7990, kind: 'dj', cat: 'hub', s: 'lev', caps: { djctrl: 1, hpout: 1, needsPc: 1 },
      spec: '4 decker, skjermer, XLR ut', why: 'Større kontroller med skjermer og balanserte utganger, laget for å spille på fest og arrangement.' },
    // Tilbehør
    inamp: { n: 'Inline-forsterker (+25 dB)', p: 1390, kind: 'inline', cat: 'acc', s: 'lager', caps: { inamp: 1, phantom_need: 1 },
      spec: '+25 dB, drives av 48 V', why: 'En liten boks mellom mikrofonen og lydkortet som gir mer signal, så du slipper å skru lydkortet helt opp og få sus.' },
    hpamp: { n: 'Hodetelefonforsterker, 4 utganger', p: 799, kind: 'hpamp', cat: 'acc', s: 'lager', caps: { hpout: 4 },
      spec: '4 × jack med eget volum', why: 'Lydkortet har bare én hodetelefonutgang. Denne gjør at alle deltakerne kan høre seg selv.' },
    di: { n: 'DI-boks', p: 449, kind: 'di', cat: 'acc', s: 'lager', caps: { di: 1 },
      spec: 'Passiv, jack inn, XLR ut', why: 'Gjør om signalet fra gitar, bass eller keyboard slik at det tåler lang kabel til mikseren uten støy.' },
    pop: { n: 'Popfilter', p: 199, kind: 'pop', cat: 'acc', s: 'lager', caps: {},
      spec: 'Klemmefeste', why: 'Demper p- og b-lyder som ellers gir «smell» i opptaket.' },
    shield: { n: 'Refleksjonsskjerm', p: 990, kind: 'shield', cat: 'acc', s: 'lev', caps: {},
      spec: 'For mikrofonstativ', why: 'Skjermer mikrofonen mot ekko fra rommet når du ikke har et lydisolert rom.' },
    // Kabler
    xlr3: { n: 'XLR-kabel, 3 m', p: 199, kind: 'cable-xlr', cat: 'cable', s: 'lager', caps: { xlr: 1 },
      spec: 'XLR hunn–han', why: 'Kabelen mellom mikrofonen og lydkortet. Den følger ikke med mikrofonen.' },
    xlr6: { n: 'XLR-kabel, 6 m', p: 299, kind: 'cable-xlr', cat: 'cable', s: 'lager', caps: { xlr: 1 },
      spec: 'XLR hunn–han', why: 'Kabel fra mikrofonen til mikseren. På en scene trengs lengre kabler enn hjemme.' },
    jack3: { n: 'Instrumentkabel, 3 m', p: 249, kind: 'cable-jack', cat: 'cable', s: 'lager', caps: { jack: 1 },
      spec: '6,3 mm jack', why: 'Kobler gitaren eller bassen rett i lydkortet.' },
    moncab: { n: 'Lydkabler jack–XLR, par', p: 399, kind: 'cable-jack', cat: 'cable', s: 'lager', caps: { linecab: 1, sig: 2 },
      spec: '2 × 3 m, balansert', why: 'Kobler lydkortet eller kontrolleren til høyttalerne. Kablene følger ikke med høyttalerne.' },
    rcacab: { n: 'Lydkabel RCA–jack, 3 m', p: 199, kind: 'cable-jack', cat: 'cable', s: 'lager', caps: { linecab: 1, sig: 2 },
      spec: '2 × RCA til 2 × jack', why: 'Kobler utgangen på DJ-kontrolleren til høyttalerne.' },
    spkcab: { n: 'Signalkabel til PA, 10 m', p: 349, kind: 'cable-xlr', cat: 'cable', s: 'lager', caps: { sig: 1 },
      spec: 'XLR, 10 m', why: 'Sender lyden fra mikseren ut til én høyttaler. Strømkabel følger med høyttaleren, signalkabel gjør ikke.' },
    // Stativ
    arm: { n: 'Mikrofonarm til bordet', p: 699, kind: 'arm', cat: 'stand', s: 'lager', caps: { stand: 1 },
      spec: 'Bordklemme', why: 'Holder mikrofonen nær munnen uten at den står i veien for tastaturet.' },
    armhd: { n: 'Kraftig mikrofonarm', p: 1190, kind: 'arm', cat: 'stand', s: 'lager', caps: { stand: 1 },
      spec: 'Tåler opptil 2 kg', why: 'Stivere arm som tåler tunge mikrofoner uten å synke ned.' },
    desk: { n: 'Bordstativ til mikrofon', p: 349, kind: 'deskstand', cat: 'stand', s: 'lager', caps: { stand: 1 },
      spec: 'Tung fot', why: 'Enkelt stativ som står på bordet foran hver deltaker.' },
    micst: { n: 'Mikrofonstativ med bom', p: 449, kind: 'floorstand', cat: 'stand', s: 'lager', caps: { stand: 1 },
      spec: 'Gulv, justerbar bom', why: 'Gulvstativ som kan stilles i høyde og vinkel, for sang eller foran en gitarforsterker.' },
    spkst: { n: 'Høyttalerstativ', p: 699, kind: 'spkstand', cat: 'stand', s: 'lager', caps: { spkst: 1 },
      spec: '35 mm, opptil 2 m', why: 'Løfter høyttaleren over hodene til publikum, så lyden når hele rommet.' },
    // Lytte og høyttalere
    hp: { n: 'Lukkede hodetelefoner', p: 699, kind: 'headphones', cat: 'hp', s: 'lager', caps: { hp: 1 },
      spec: 'Lukket, 3,5/6,3 mm', why: 'Lukkede hodetelefoner lekker lite lyd, så lyden ikke havner i mikrofonen.' },
    hpst: { n: 'Studiohodetelefoner', p: 1490, kind: 'headphones', cat: 'hp', s: 'lager', caps: { hp: 1 },
      spec: 'Lukket, avtakbar kabel', why: 'Mer nøyaktig lyd og bedre komfort i lange økter.' },
    djhp: { n: 'DJ-hodetelefoner', p: 1290, kind: 'headphones', cat: 'hp', s: 'lager', caps: { hp: 1 },
      spec: 'Vridbare skåler, høyt volum', why: 'Lar deg lytte på neste låt mens publikum hører den som spilles. Skålene kan vris, så du kan ha én på øret.' },
    pcspk: { n: 'Aktive høyttalere, par (4")', p: 1490, kind: 'monitor', cat: 'spk', s: 'lager', caps: { mon: 1 },
      spec: 'Par, RCA/jack inn', why: 'Små høyttalere med innebygd forsterker, nok til å øve hjemme.' },
    mon5: { n: 'Studiomonitorer, par (5")', p: 3990, kind: 'monitor', cat: 'spk', s: 'lager', caps: { mon: 1 },
      spec: 'Par, jack/XLR inn', why: 'Høyttalere som gjengir lyden nøytralt, slik at miksen din høres lik ut på andre anlegg.' },
    mon8: { n: 'Studiomonitorer, par (8")', p: 6990, kind: 'monitor', cat: 'spk', s: 'lev', caps: { mon: 1 },
      spec: 'Par, jack/XLR inn', why: 'Større monitorer med mer bass. Passer i litt større rom.' },
    pa10: { n: 'Aktiv PA-høyttaler 10"', p: 3490, kind: 'pa', cat: 'spk', s: 'lager', caps: { pa: 1 },
      spec: 'Aktiv, XLR/jack inn', why: '«Aktiv» betyr at forsterkeren er innebygd. Du trenger bare strøm og en signalkabel.' },
    pa12: { n: 'Aktiv PA-høyttaler 12"', p: 4990, kind: 'pa', cat: 'spk', s: 'lager', caps: { pa: 1 },
      spec: 'Aktiv, XLR/jack inn', why: 'Mer volum og bass enn 10-tommeren, nok til band og arrangement for rundt 150 personer.' },
    sub: { n: 'Aktiv subwoofer 15"', p: 7990, kind: 'sub', cat: 'spk', s: 'lev', caps: { sub: 1 },
      spec: 'Aktiv, XLR gjennomgang', why: 'Tar seg av de dypeste tonene, som bass og stortromme, så musikken får trøkk.' },
    smon: { n: 'Aktiv scenemonitor 10"', p: 3490, kind: 'wedge', cat: 'spk', s: 'lager', caps: { smon: 1 },
      spec: 'Aktiv, skråstilt', why: 'Høyttaler som peker mot dem som spiller, så de hører seg selv på scenen.' },
    // Bilde
    cam: { n: 'Webkamera 1080p', p: 990, kind: 'camera', cat: 'video', s: 'lager', caps: { needsPc: 1 },
      spec: '1080p, USB', why: 'Skarpere bilde enn kameraet i de fleste bærbare PC-er.' },
    light: { n: 'LED-lys med bordstativ', p: 799, kind: 'light', cat: 'video', s: 'lager', caps: {},
      spec: 'Justerbar farge', why: 'Jevnt lys i ansiktet gjør mer for bildet enn et dyrere kamera.' },
  };

  // Alternativer kunden kan bytte til (bare varer som fyller samme rolle i pakken).
  const ALTERNATIVES = {
    'mic:stream': ['usbmic', 'dynmic', 'bcmic'], 'mic:pod': ['dynmic', 'bcmic'], 'mic:studio': ['condmic', 'dynmic'],
    'mic:live': ['vocmic', 'dynmic'],
    'hub:stream': ['iface2', 'iface4'], 'hub:pod': ['iface2', 'iface4', 'podmix'], 'hub:studio': ['iface2', 'iface4'],
    'hub:live': ['mix6', 'mix12'], 'hub:dj': ['djctrl', 'djctrl4'],
    hp: ['hp', 'hpst', 'djhp'], stand: ['arm', 'armhd', 'desk', 'micst'], spk_mon: ['pcspk', 'mon5', 'mon8'], spk_pa: ['pa10', 'pa12'],
    cable_xlr: ['xlr3', 'xlr6'],
  };

  const USES = {
    stream: { key: 'stream', n: 'Streaming og gaming', short: 'Streaming', d: 'Stemmen din klar og tydelig på stream og i spill', icon: 'mic-broadcast',
      levels: [
        { n: 'Start', d: 'Enkelt, uten lydkort', items: { usbmic: 1, arm: 1, pop: 1, hp: 1 },
          key: 'USB-mikrofon rett i PC-en. Ingen ekstra bokser å forstå.' },
        { n: 'Anbefalt', d: 'XLR-mikrofon og lydkort', items: { dynmic: 1, iface2: 1, xlr3: 1, arm: 1, pop: 1, hp: 1 },
          key: 'Bedre lyd enn USB, og lydkortet har plass til én mikrofon til senere.' },
        { n: 'Pluss', d: 'Kringkastingslyd, kamera og lys', items: { bcmic: 1, inamp: 1, iface2: 1, xlr3: 1, armhd: 1, hpst: 1, cam: 1, light: 1 },
          key: 'Samme type mikrofon som mange kjente streamere bruker, pluss bilde og lys.' } ],
      remember: [['USB-kabel følger med lydkort og USB-mikrofon', 'incl'], ['Ekstra XLR-kabel som reserve', 'xlr3'], ['LED-lys gir bedre bilde enn et dyrere kamera', 'light']] },
    pod: { key: 'pod', n: 'Podkast', short: 'Podkast', d: 'To til fire personer som snakker sammen', icon: 'podmixer',
      levels: [
        { n: 'Start', d: 'To personer, bordstativ', items: { dynmic: 2, iface2: 1, xlr3: 2, desk: 2, hp: 2, hpamp: 1 },
          key: 'Det minste som trengs for at to personer skal høre hverandre og bli tatt opp hver for seg.' },
        { n: 'Anbefalt', d: 'To personer, mikrofonarmer', items: { dynmic: 2, iface2: 1, xlr3: 2, arm: 2, pop: 2, hp: 2, hpamp: 1 },
          key: 'Mikrofonarmer holder mikrofonene i riktig avstand, og popfiltrene tar smell.' },
        { n: 'Pluss', d: 'Fire personer, podkastmikser', items: { dynmic: 4, podmix: 1, xlr3: 4, arm: 4, hp: 4 },
          key: 'Plass til gjester, og hver deltaker får sin egen volumknapp.' } ],
      remember: [['Hver mikrofon trenger sin egen XLR-kabel', 'incl'], ['Popfilter til hver mikrofon', 'pop'], ['PC eller Mac å ta opp på', 'info']] },
    studio: { key: 'studio', n: 'Hjemmestudio', short: 'Hjemmestudio', d: 'Spill inn sang og instrumenter hjemme', icon: 'mic-condenser',
      levels: [
        { n: 'Start', d: 'Sang og gitar med hodetelefoner', items: { iface2: 1, condmic: 1, xlr3: 1, micst: 1, pop: 1, hp: 1, jack3: 1 },
          key: 'Sang og gitar samtidig, med to innganger på lydkortet.' },
        { n: 'Anbefalt', d: 'Med studiomonitorer', items: { iface2: 1, condmic: 1, xlr3: 1, micst: 1, pop: 1, hpst: 1, jack3: 1, mon5: 1, moncab: 1 },
          key: 'Studiomonitorer gjør det mulig å mikse, ikke bare spille inn.' },
        { n: 'Pluss', d: 'Fire innganger og større monitorer', items: { iface4: 1, condmic: 1, dynmic: 1, xlr3: 2, micst: 2, pop: 1, hpst: 1, jack3: 1, mon8: 1, moncab: 1, shield: 1 },
          key: 'To mikrofoner samtidig, for eksempel sang og gitarforsterker.' } ],
      remember: [['Opptaksprogram følger ofte med lydkortet, spør oss om modellen', 'info'], ['Refleksjonsskjerm hvis rommet har mye ekko', 'shield'], ['Ekstra instrumentkabel som reserve', 'jack3']] },
    live: { key: 'live', n: 'Band og arrangement', short: 'Band og arrangement', d: 'Lyd i et lokale med publikum', icon: 'pa',
      levels: [
        { n: 'Start', d: 'Tale og sang, opptil ca. 80 personer', items: { pa10: 2, mix6: 1, vocmic: 2, xlr6: 2, micst: 2, spkst: 2, spkcab: 2 },
          key: 'To mikrofoner og to høyttalere, nok til taler, allsang og et lite arrangement.' },
        { n: 'Anbefalt', d: 'Band og arrangement, ca. 150 personer', items: { pa12: 2, mix12: 1, vocmic: 4, xlr6: 4, micst: 4, spkst: 2, spkcab: 2, di: 2 },
          key: 'Plass til et helt band, og DI-bokser for gitar, bass eller keyboard.' },
        { n: 'Pluss', d: 'Med subwoofer og scenemonitorer', items: { pa12: 2, sub: 1, mix12: 1, vocmic: 4, xlr6: 6, micst: 4, spkst: 2, spkcab: 2, di: 2, smon: 2 },
          key: 'Bassen får trøkk, og bandet hører seg selv på scenen.' } ],
      remember: [['Strømkabler følger med høyttalerne', 'incl'], ['Ekstra XLR-kabel som reserve', 'xlr6'], ['Skjøteledning og gaffatape til scenen', 'info']] },
    dj: { key: 'dj', n: 'DJ', short: 'DJ', d: 'Spill musikk for andre fra PC-en', icon: 'dj',
      levels: [
        { n: 'Start', d: 'Øve hjemme', items: { djctrl: 1, pcspk: 1, rcacab: 1, hp: 1 },
          key: 'Alt du trenger for å lære å mikse hjemme.' },
        { n: 'Anbefalt', d: 'Bedre lyd og DJ-hodetelefoner', items: { djctrl: 1, mon5: 1, rcacab: 1, djhp: 1 },
          key: 'Studiomonitorer gir lyd som også holder til en liten fest.' },
        { n: 'Pluss', d: 'Spille på fest og arrangement', items: { djctrl4: 1, pa10: 2, spkst: 2, moncab: 1, djhp: 1 },
          key: 'Kontroller med skjermer og PA-høyttalere for et helt lokale.' } ],
      remember: [['USB-kabel følger med kontrolleren', 'incl'], ['DJ-programmet: spør oss hva som følger med kontrolleren', 'info'], ['Høyttalerstativ når du spiller for publikum', 'spkst']] },
  };

  const OWN = [
    { k: 'pc', n: 'PC eller Mac', d: 'Til streaming, podkast, opptak og DJ' },
    { k: 'hp', n: 'Hodetelefoner', d: 'Som du vil bruke videre' },
    { k: 'xlrmic', n: 'Mikrofon med XLR-plugg', d: 'Rund plugg med tre pinner', note: 'Vet du modellen? (valgfritt)' },
    { k: 'usbmic', n: 'USB-mikrofon', d: 'Kobles rett i PC-en' },
    { k: 'iface', n: 'Lydkort eller mikser', d: 'Boks med mikrofoninnganger', note: 'Modell eller antall innganger (valgfritt)' },
    { k: 'spk', n: 'Høyttalere', d: 'PA-høyttalere eller studiomonitorer', note: 'Modell, eller aktive/passive (valgfritt)' },
    { k: 'stand', n: 'Mikrofonstativ eller -arm', d: '' },
    { k: 'instr', n: 'Instrument', d: 'Gitar, bass eller keyboard' },
  ];

  const EXP = [
    { k: 'nyb', n: 'Nybegynner', d: 'Jeg vet lite om lydutstyr og vil ha det forklart' },
    { k: 'litt', n: 'Litt erfaren', d: 'Jeg kan det grunnleggende, men vil være sikker på at alt passer' },
    { k: 'erf', n: 'Erfaren', d: 'Jeg vet hva jeg trenger, vis meg pakkene' },
  ];

  // Ordliste: fagord som forklares der de står (testfunn: «USB-lydgrensesnitt» og «PA» ble ikke forstått).
  const GLOSS = {
    'XLR': 'Rund plugg med tre pinner. Standard for mikrofoner. En XLR-mikrofon må kobles til et lydkort eller en mikser, ikke rett i PC-en.',
    'lydkort': 'Boks som kobler mikrofoner og instrumenter til PC-en, og som har utgang til hodetelefoner og høyttalere. Kalles også lydgrensesnitt.',
    'fantommating': 'Strøm (48 volt) som lydkortet sender til mikrofonen gjennom XLR-kabelen. Kondensatormikrofoner og inline-forsterkere trenger det.',
    'PA': 'Høyttalere for publikum, som på en scene eller i et lokale. Står for «public address».',
    'aktiv': 'En aktiv høyttaler har innebygd forsterker og trenger bare strøm og signalkabel. En passiv høyttaler trenger en egen forsterker.',
    'DI-boks': 'Gjør om signalet fra gitar, bass eller keyboard så det tåler lang kabel til mikseren.',
    'inline-forsterker': 'Liten boks mellom mikrofon og lydkort som gir +25 dB ekstra signal til mikrofoner som gir lite lyd.',
    'kondensator': 'Mikrofontype som fanger mange detaljer, men også mer av rommet. Trenger fantommating.',
    'dynamisk': 'Robust mikrofontype som tar lite lyd fra rommet rundt. Trenger ikke strøm.',
    'decker': 'Avspillerne i et DJ-oppsett. To decker betyr at du kan ha to låter i gang og blande dem.',
  };

  const api = { PRODUCTS, ALTERNATIVES, USES, OWN, EXP, GLOSS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PGDATA = api;
})(this);
