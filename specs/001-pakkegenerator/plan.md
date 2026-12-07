# Plan 001: Pakkegeneratoren

Hvordan spesifikasjonen er bygget. Endres koden, skal denne planen følge med.

## Oppbygging

```
index.html
 ├─ src/data.js    produkter (generiske, eksempelpriser), pakkemaler, alternativer, ordliste
 ├─ src/rules.js   pakkesjekken: evaluate(), buildPackage(), proposals(), chain(), removalImpact() …
 ├─ src/icons.js   produktillustrasjoner som SVG
 └─ src/app.js     sider, ruter, handlinger og selgervisning
```

`data.js` og `rules.js` har ingen avhengigheter til nettleseren. De kan derfor lastes både i nettleseren og i Node, og testene kjører rett mot den samme koden som prototypen bruker.

## Datamodell

- **Produkt:** navn, pris, kategori, lagerstatus (`lager` eller `lev`), og `caps`: tekniske egenskaper reglene bruker, for eksempel `xlrmic`, `in: 2` (mikrofoninnganger), `hpout: 1` (hodetelefonutganger), `phantom` (48 V).
- **Pakkelinje:** `{ id, q, owned?, auto? }`. `owned` er utstyr kunden har fra før (pris 0). `auto` betyr at pakkesjekken la den til.
- **Kundens eget utstyr** med ukjent modell har egne produkter (`egen_xlrmic`, `egen_iface`, `egen_spk`) merket `unknown`. Reglene R5, R13 og R14 sender dem til kontroll.
- **Funn:** `{ rule, level, title, text, fix, items, escalate? }`. `fix` er et konkret forslag (`add` eller `swap`) som kan brukes med ett klikk.
- **Forespørsel (selger):** kundens svar, opprinnelig pakke (`lines`), selgerens arbeidskopi (`work`), avklarte punkter (`resolved`), beslutninger og status (Ny, Under arbeid, Venter på kunde, Tilbud sendt, Ønsker endringer, Godtatt, Bestilt, Avslått). Når tilbudet sendes, lagres en kopi (`offered`) med dato og versjon. Kundens ønsker om endringer (`changes`) og avslag med grunn (`declined`) lagres på forespørselen.

## Viktige funksjoner i rules.js

| Funksjon | Gjør |
| --- | --- |
| `evaluate(lines, ctx)` | Kjører R1–R15 og returnerer funnene sortert etter alvor. |
| `status(findings)` | Status for hele pakken: feil, advarsel, kontroller eller ok. |
| `buildPackage(use, level, owned)` | Henter pakkemalen, trekker fra eget utstyr og fyller inn det som mangler. |
| `autoComplete(lines, ctx)` | Bruker forslagene til feil og advarsler til pakken henger sammen (maks åtte runder). |
| `removalImpact(lines, key, ctx)` | Nye feil og advarsler hvis en del fjernes. Brukes til dialogen og merket «Nødvendig». |
| `proposals(use, owned, budget)` | Tre nivåer, sammenslåing av like nivåer og anbefalt nivå ut fra budsjett. |
| `chain(lines, ctx)` | Koblingsskjemaet per bruksområde, med status for hver del. |
| `levelDiff(prev, cur)` | Hva man får mer på et nivå enn på nivået under. |
| `delivery(lines, dato)` | To virkedager fra lager, fem hvis noe sendes fra leverandør. |

## Lagring i prototypen

Forespørsler, bestillinger og e-poster ligger i `localStorage`, slik at alle faner i samme nettleser ser det samme. Når én fane lagrer, får de andre en `storage`-hendelse og tegner siden på nytt. Kundens pågående pakke ligger i `sessionStorage`, så den overlever at siden lastes på nytt, men følger fanen. Ingenting sendes til noen server. I drift erstattes dette av Evenstads ordre- og e-postsystem.

## Ruter

`#/`, `#/veiviser/1–4`, `#/forslag`, `#/pakke`, `#/sporsmal`, `#/sendt/:id`, `#/kasse`, `#/ordre`, `#/selger`, `#/selger/:id`, `#/selger/ordre`, `#/selger/ordre/:id`, `#/tilbud/:id`, `#/presentasjon`, `#/presentasjon/:id`, `#/epost`, `#/epost/:id`, `#/om`. Visninger og åpne paneler står i adressen: `#/forslag?vis=sammenlign&forskjeller=1`, `#/selger?vis=ferdig&q=kari`, `#/tilbud/:id?svar=avsla`. Snarveien `#/pakke/<bruk>/<nivå>?har=pc,xlrmic` bygger en pakke direkte og brukes i demo og tester.

## Målepunkter

Navnene følger anbefalte hendelser for netthandel i Google Analytics 4, pluss egne hendelser for pakkesjekken og selgeren. I prototypen samles de i minnet (`window.dataLayer`) og vises på `#/om`.

| Hendelse | Når | Gevinst den måler |
| --- | --- | --- |
| `view_promotion`, `select_promotion` | Inngangen vises og veiviseren startes | Andel som starter |
| `view_item_list`, `select_item` | Pakkene vises og et nivå velges | Andel som fullfører veiviseren |
| `add_to_cart`, `remove_from_cart` | Deler legges til, byttes eller fjernes | Hvor mye pakkene justeres |
| `pakkesjekk_varsel`, `pakkesjekk_fiks` | Advarsel ved fjerning, forslag tatt i bruk | Feilkjøp som unngås |
| `generate_lead` | Pakken sendes til en selger | Forespørsler og selgertid |
| `tilbud_sendt`, `tilbud_godtatt` | Selgeren sender tilbud, kunden godtar | Forespørsler som blir salg |
| `tilbud_endring`, `tilbud_avslatt` | Kunden ber om endringer eller avslår, med valgfri grunn | Hvorfor tilbud ikke blir salg |
| `pakke_sendt` | Selgeren sender bestillingen | Tid fra bestilling til sending |
| `begin_checkout`, `purchase` | Kassen og fullført ordre | Konvertering og ordreverdi |

## Beslutninger

1. **Regler, ikke KI.** Hver anbefaling kan forklares og testes. Det reglene ikke kan avgjøre, går til en selger.
2. **Ingen rammeverk.** Én `render()` bygger siden ut fra tilstanden. Klikk håndteres med `data-act` på elementene og én lytter på dokumentet. Fokus flyttes til overskriften ved nytt steg og tilbake til knappen ved oppdatering.
3. **Én kilde til sannhet.** Kundesiden, selgervisningen og testene bruker de samme funksjonene i `rules.js`.
4. **Eget utstyr er aldri godkjent automatisk.** Ukjente modeller får status «må kontrolleres» til en selger har avgjort.
5. **Dialog bare når det betyr noe.** Fjerning av en nødvendig del krever bekreftelse. Alt annet skjer med en gang og kan angres.

## Fra prototype til drift

1. Erstatt `data.js` med Evenstads produktfeed (navn, pris, lager, varenummer) og la selgerne vedlikeholde pakkemalene i et enkelt skjema.
2. Legg egenskapene (`caps`) inn som produktattributter, slik at reglene virker på ekte varer.
3. Send forespørsler til kundesenterets eksisterende e-post eller saksbehandling, og lagre dem med samtykke.
4. Koble målepunktene til GA4 med samtykkebanner.
