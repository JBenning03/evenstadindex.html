# Pakkegeneratoren

Klikkbar prototype av en pakkegenerator for lydutstyr, laget av gruppe 21 i IS-219 Digitalisering og tjenestedesign ved Universitetet i Agder, høsten 2026. Casen er Evenstad Musikk.

Kunden svarer på fire spørsmål og får tre komplette pakker. En fast regelsjekk (pakkesjekken) kontrollerer at delene passer sammen, viser hvordan de kobles, og sier fra hvis noe mangler. Utstyr kunden har fra før, og som vi ikke kjenner modellen på, sendes til en selger. Selgeren kan godkjenne eller rette pakken og sende et tilbud. Kunden kan godta tilbudet, be om endringer eller avslå det, og selgeren ser svaret i arbeidslisten. I butikkmodus kan en medarbeider sette sammen en pakke sammen med kunden, vise den som presentasjon og sende den som tilbud. Selgeren plukker og sender også bestillingene. E-postene kunden får, vises i en demo-innboks.

Forespørsler, bestillinger og e-poster lagres i nettleseren. Åpne kundevisningen og selgervisningen i hver sin fane, så ser du at det kunden sender, dukker opp hos selgeren med en gang. «Nullstill demoen» nederst på siden legger inn eksempeldataene på nytt.

> Dette er en studentprototype og ikke en nettbutikk. Produktene er generiske, prisene er eksempler, og ingenting sendes. Det brukeren gjør, lagres bare i hennes egen nettleser.

## Prøv den

- Publisert prototype: <https://jbenning03.github.io/evenstadindex.html/>
- Demovideo av hele brukerreisen (4 min): <https://jbenning03.github.io/evenstadindex.html/docs/demovideo.mp4>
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
| `#/selger?vis=ferdig&q=lina` | Arbeidslisten med en bestemt visning og et søk |
| `#/tilbud/martin?svar=avsla` | Tilbudet med skjemaet for å avslå åpent |
| `#/forslag?vis=sammenlign` | Pakkene side om side, del for del |
| `#/presentasjon` | Pakken som presentasjon for kunden (kan skrives ut som PDF) |
| `#/presentasjon/martin` | Tilbudet i en sak, presentert for kunden |
| `#/selger/ordre` | Bestillingene selgeren skal plukke og sende |
| `#/selger/ordre/EM-48217` | Bestilling der kunden kjøpte uten at mikrofonen var kontrollert |
| `#/epost` | Demo-innboksen med e-postene kundene får |
| `#/om` | Slik fungerer anbefalingene, reglene og målepunktene |

I selgervisningen hopper tasten `/` til søket. Søk på navn, e-post, ordrenummer eller produkt.

## Mappestruktur

```
index.html                     Siden (laster skriptene under)
assets/styles.css              Stil
assets/fonts/                  Skrifttypen Archivo (SIL Open Font License)
src/data.js                    Produkter, pakkemaler og ordliste
src/rules.js                   Pakkesjekken: reglene R1–R15, pakkebygging og koblingsskjema
src/icons.js                   Strekikoner (SVG), brukt i koblingsskjemaet
src/products.js                Produktbilder tegnet i SVG
src/app.js                     Grensesnittet: kundens sider, selgervisningen og demo-innboksen
tests/rules.test.js            Tester av reglene
tests/ui.test.js               Tester i en ekte nettleser (Playwright)
tests/dode-klikk.js            Trykker på alle knapper og lenker og sier fra om noe ikke reagerer
tests/gjennomgang.js           Skriptet gjennomgang med personaen Henrik og profilene fra brukertesten
docs/context.md                Case, brukere, funn og føringer
docs/design.md                 Designprinsipper og inspirasjon
docs/gjennomgang/              Resultatet av gjennomgangen, med skjermbilder
specs/001-pakkegenerator/      Spesifikasjon, plan og verifisering
CONTRIBUTING.md                Føringer for alle som endrer koden
```

## Tester

Krever Node.js 20 eller nyere.

```bash
npm test                       # reglene, ingen installasjon nødvendig
npm install                    # bare for testene i nettleseren
npx playwright install chromium
npm run test:ui                # grensesnittet i en ekte nettleser
npm run sjekk:klikk            # finner knapper og lenker som ikke gjør noe
npm run gjennomgang            # kjører gjennomgangen og skriver docs/gjennomgang/README.md
```

Resultatene står i [verification.md](specs/001-pakkegenerator/verification.md).

## Publisere på GitHub Pages

Prototypen publiseres fra `main` (**Settings → Pages**, **Deploy from a branch**, mappe `/ (root)`). Et minutt etter at en endring er slått sammen til `main`, ligger den ute på <https://jbenning03.github.io/evenstadindex.html/>.

## Teknologi og valg

- Ren HTML, CSS og JavaScript uten rammeverk eller byggesteg, slik at alle i gruppa kan lese og endre koden.
- Kompatibilitet avgjøres av regler som er skrevet ut på forhånd og testet. Prototypen bruker ingen KI eller språkmodell.
- Tilgjengelighet: tastaturnavigasjon, synlig fokus, beskjeder til skjermleser, respekt for redusert bevegelse og sider som fungerer ned til 360 px bredde.

## Gruppe 21

Storm Kvitting Haukom (gruppeleder), Amgad Mohamed, Marius Ragnvaldjord Kristiansen, Filip Nicolai Aulid, Youcef Kdida og Joachim Stephen Benning.
