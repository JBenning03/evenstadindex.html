# Pakkegeneratoren

Klikkbar prototype av en pakkegenerator for lydutstyr, laget av gruppe 21 i IS-219 Digitalisering og tjenestedesign ved Universitetet i Agder, høsten 2026. Casen er Evenstad Musikk.

Kunden svarer på fire spørsmål og får tre komplette pakker. En fast regelsjekk (pakkesjekken) kontrollerer at delene passer sammen, viser hvordan de kobles, og sier fra hvis noe mangler. Utstyr kunden har fra før, og som vi ikke kjenner modellen på, sendes til en selger. Selgeren kan godkjenne eller rette pakken og sende et tilbud. Kunden kan godta tilbudet, be om endringer eller avslå det, og selgeren ser svaret i arbeidslisten. Selgeren plukker og sender også bestillingene. E-postene kunden får, vises i en demo-innboks.

Forespørsler, bestillinger og e-poster lagres i nettleseren. Åpne kundevisningen og selgervisningen i hver sin fane, så ser du at det kunden sender, dukker opp hos selgeren med en gang. «Nullstill demoen» nederst på siden legger inn eksempeldataene på nytt.

> Dette er en studentprototype og ikke en nettbutikk. Produktene er generiske, prisene er eksempler, og ingenting sendes. Det brukeren gjør, lagres bare i hennes egen nettleser.

## Prøv den

- Publisert prototype: <https://jbenning03.github.io/evenstadindex.html/>
- Lokalt: åpne `index.html` i en nettleser. Prototypen trenger ingen server eller installasjon.

Snarveier som er nyttige i demo og rapport:

| Lenke | Viser |
| --- | --- |
| `#/` | Forsiden |
| `#/veiviser/1` | Veiviseren fra start |
| `#/pakke/stream/1?har=pc,xlrmic` | Henriks pakke: streaming, Anbefalt, har PC og XLR-mikrofon |
| `#/pakke/live/2?har=` | Band og arrangement, Pluss |
| `#/selger` | Selgervisningen med eksempelforespørsler |
| `#/selger/kari` | Kari: egne høyttalere som må kontrolleres |
| `#/tilbud/martin` | Et tilbud kunden kan godta, be om endringer i eller avslå |
| `#/selger/jonas` | Jonas har bedt om endringer, og selgeren lager et nytt tilbud |
| `#/selger/lina` | Lina har avslått tilbudet og oppgitt en grunn |
| `#/selger/ordre` | Bestillingene selgeren skal plukke og sende |
| `#/selger/ordre/EM-48217` | Bestilling der kunden kjøpte uten at mikrofonen var kontrollert |
| `#/epost` | Demo-innboksen med e-postene kundene får |

I selgervisningen hopper tasten `/` til søket. Søk på navn, e-post, ordrenummer eller produkt.
| `#/om` | Slik fungerer anbefalingene, reglene og målepunktene |

## Mappestruktur

```
index.html                     Siden (laster skriptene under)
assets/styles.css              Stil
assets/fonts/                  Skrifttypen Archivo (SIL Open Font License)
src/data.js                    Produkter, pakkemaler, ordliste
src/rules.js                   Pakkesjekken: reglene R1–R15, pakkebygging, koblingsskjema
src/icons.js                   Produktillustrasjoner (SVG)
src/app.js                     Grensesnittet: sider, veiviser, selgervisning
tests/rules.test.js            Automatiske tester av reglene
tests/ui.test.js               Automatiske tester i nettleser (Playwright)
docs/context.md                Kontekst: case, brukere, funn og føringer
specs/001-pakkegenerator/      Spesifikasjon, plan og verifikasjon
.github/copilot-instructions.md  Føringer for alle som endrer koden
```

## Tester

Krever Node.js 20 eller nyere.

```bash
node --test tests/rules.test.js        # reglene, ingen installasjon nødvendig
npm install                            # bare for nettlesertestene
npx playwright install chromium
node --test tests/ui.test.js           # grensesnittet i en ekte nettleser
```

Resultatene står i [verification.md](specs/001-pakkegenerator/verification.md).

## Publisere på GitHub Pages

1. Last opp alle filene til repoet, med `index.html` i roten.
2. Gå til **Settings → Pages**, velg **Deploy from a branch**, branch `main` og mappe `/ (root)`.
3. Etter et minutt ligger prototypen på `https://<brukernavn>.github.io/<repo>/`.

## Teknologi og valg

- Ren HTML, CSS og JavaScript uten rammeverk eller byggesteg, slik at alle i gruppa kan lese og endre koden.
- Kompatibilitet avgjøres av regler som er skrevet ut på forhånd og testet. Prototypen bruker ingen KI eller språkmodell.
- Tilgjengelighet: tastaturnavigasjon, synlig fokus, beskjeder til skjermleser, respekt for redusert bevegelse og sider som fungerer ned til 360 px bredde.

## Gruppe 21

Storm Kvitting Haukom (gruppeleder), Amgad Mohamed, Marius Ragnvaldjord Kristiansen, Filip Nicolai Aulid, Youcef Kdida og Joachim Stephen Benning.
