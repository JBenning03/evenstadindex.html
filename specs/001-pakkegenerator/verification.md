# Verifikasjon 001: Pakkegeneratoren

Siste kjøring: 3. desember 2026. Alt under kan kjøres på nytt med kommandoene i [README](../../README.md).

## Sammendrag

| Kontroll | Resultat |
| --- | --- |
| Regeltester (`tests/rules.test.js`) | 29 av 29 bestått. Hver regel R1–R15 slår til når den skal, ikke ellers, og forslaget løser problemet. Alle 15 pakkemaler er uten feil, og det samme gjelder 744 pakker bygget med alle 248 kombinasjoner av eget utstyr på alle tre nivåer. |
| Nettlesertester (`tests/ui.test.js`) | 23 av 23 bestått i Chromium, kjørt flere ganger på rad uten ustabile resultater. Blant dem: kunde og selger i hver sin fane, bestilling hos selgeren, e-post til kunden, at kunden kan avslå et tilbud eller be om endringer, at innboksen viser listen og e-posten hver for seg på mobil, og at visning, søk og åpne skjemaer står i adressen. |
| Retningslinjer for grensesnitt (Vercel Web Interface Guidelines) | Koden er gått gjennom punkt for punkt. Rettet blant annet: beløp og datoer formateres med `Intl`, faste paneler glir ikke inn under toppmenyen, fokus havner ikke bak menyen, trygge kanter på mobil, plassholdere og skjemafelt med navn og autofyll, visning og søk i adressen, angre når selgeren tar ut en del, og varsel før fanen lukkes med usendt tekst. |
| Tilgjengelighet (axe-core 4, WCAG 2.1 A og AA) | Ingen funn på 25 sider og tilstander, også sammenligningen, presentasjonen og butikkmodus: forside, veiviser steg 1 og 3, forslag, pakke, send til selger, kasse, arbeidslisten, forespørsler (også med ønske om endring og avslag), bestillinger, bestilling, tilbud til kunden (også med skjemaene for å avslå og be om endringer), demo-innboksen med og uten valgt e-post og «Slik fungerer anbefalingene». |
| Mobil | Ingen sider er bredere enn 360 px. Koblingsskjemaet legger seg loddrett. |
| Døde klikk (`tests/dode-klikk.js`) | Hver knapp og lenke på 32 sider og tilstander er trykket på (også sammenligningen, presentasjonen og butikkmodus), også skjemaene for å avslå og be om endringer. Alle gjør noe, bortsett fra lenker til siden man allerede står på og nivået som allerede er valgt. Gjennomgangen fant at «Usikker, eller noe annet?» i veiviseren ikke gjorde noe, og at Tilbake fra selgerskjemaet gikk til forsiden. Begge er rettet og har fått egen test. Senere kom det fram at kunden bare kunne godta et tilbud, ikke avslå det. Det er også rettet (F24–F26). |
| Konsollfeil | Ingen i noen av testene eller i gjennomgangen. |
| Skriptet gjennomgang (`tests/gjennomgang.js`) | Seks profiler gjennomført uten feil. Fire svakheter funnet og rettet (se under). |

Kontrollene sier at prototypen gjør det spesifikasjonen sier. De sier ikke om ekte kunder og selgere synes løsningen er nyttig. Det må testes med mennesker (se backlog).

## Fra brukertestfunn til endring og test

| Funn | Endring i prototypen | Krav | Kontrollert av |
| --- | --- | --- | --- |
| T1 To startknapper | Én startknapp. «Spør en selger» er en lenke i teksten under. | F1 | ui: forsiden |
| T2 DJ manglet | DJ er eget bruksområde med tre nivåer. «Noe annet» går til en selger. | F2 | ui: Henrik, gjennomgang D5 |
| T3 Budsjett var gjetning, «Ingen pakke» | Skalaen viser prisen på de faktiske pakkene. Lavt budsjett gir den rimeligste pakken og vei til selger. | F3, F5 | regler + ui: budsjett, gjennomgang D2 |
| T4 Nødvendig del fjernet uten varsel | Dialog med konsekvens før fjerning, brudd i koblingsskjemaet og knapp som legger delen tilbake. Merket «Nødvendig» på delene. | F8 | regler + ui: fjerne, gjennomgang D1, D4 |
| T5 Ville bytte deler | «Bytt» med prisforskjell, hva pakkesjekken legger til eller fjerner, og alternativer som ikke passer, med grunnen. | F10 | ui: bytte, gjennomgang D3 |
| T6 Fagord ble ikke forstått | Fagord kan trykkes på og forklares der de står. Nybegynnere får forklaring til hver del. | F11 | ui: fagord, gjennomgang Henrik, D4 |
| T7 Levering og e-post ble oversett | Dato og e-post i to tydelige felt øverst på ordrebekreftelsen, synlige uten å rulle. | F16 | ui: Kari, gjennomgang D5 |
| Veileder: la en selger svare | Selgervisning med kontroll, endringer, svarutkast og sperre mot å sende før alt er avklart. Kunden kan godta, be om endringer eller avslå, og selgeren ser svaret og grunnen. Bestillinger plukkes og sendes av selgeren, og kunden får e-post. | F13, F14, F20, F21, F24–F26 | ui: forespørsel, Kari, kjøp gir bestilling, avslå tilbud, be om endringer, gjennomgang D3 og D5 |

## Skriptet gjennomgang

Gjennomgangen er **ikke en brukertest med ekte personer**. Scenarioene er skrevet ut fra personaen Henrik og profilene til deltakerne i brukertesten (D1–D5). Et skript har utført stegene i en ekte nettleser og skrevet ned hva prototypen viste. Den fullstendige loggen med skjermbilder ligger i [docs/gjennomgang](../../docs/gjennomgang/README.md).

| Profil | Handlinger fra forsiden til pakken | Resultat |
| --- | --- | --- |
| Henrik, streaming, egen mikrofon, 6 000 kr | 10 | Fikk Anbefalt til 3 286 kr. Mikrofonen hans ble merket «må kontrolleres» og sendt til selger. |
| D1, live, nybegynner, 20 000 kr | 7 | Fikk advarsel da han prøvde å fjerne mikseren. Etter å ha fjernet den likevel la han den tilbake med ett klikk fra koblingsskjemaet. |
| D2, live, eget utstyr, 8 000 kr | 9 | Fikk se den rimeligste pakken (13 203 kr) med forklaring og tilbud om hjelp fra selger, ikke «Ingen pakke». |
| D3, live, erfaren, egne høyttalere | 10 | Byttet mikrofoner. Selgeren kunne ikke sende tilbud før høyttalerne var kontrollert. |
| D4, podkast for to, 9 000 kr | 8 | Fikk hodetelefonforsterker med, og advarsel da den ble fjernet. |
| D5, DJ, 6 000 kr | 9 | Fant DJ, kjøpte Start og så leveringsdato og e-post øverst på bekreftelsen. Selgeren sendte pakken, og kunden fikk ordrebekreftelse og «pakken er sendt» i innboksen. |

### Svakheter gjennomgangen fant, og som er rettet

1. **Regel R3 talte ikke DI-boksene.** D3 kunne bytte til en mikser med fire innganger selv om fire mikrofoner og to DI-bokser trenger seks. R3 teller nå begge, og testen er utvidet.
2. **Bytte kunne bli angret av pakkesjekken.** Valgte man en mikser som var for liten, byttet pakkesjekken den straks tilbake. Nå vises slike alternativer som «Passer ikke» med grunnen.
3. **Hodetelefonforsterkeren manglet i koblingsskjemaet for podkast.** Den var i pakken, men ble ikke vist. Rettet, med egen test.
4. **Forklaringen til den dynamiske mikrofonen handlet bare om PC-bruk**, også når den ble foreslått til scene. Teksten er skrevet om.

## Backlog: det som gjenstår

| Nr. | Gjenstår | Hvorfor det betyr noe |
| --- | --- | --- |
| B1 | Teste den endelige versjonen med ekte kunder | Gjennomgangen over kan bare vise at prototypen oppfører seg som planlagt, ikke at den er forståelig for nye kunder. |
| B2 | Teste selgervisningen med en selger i butikken | Veilederen foreslo det. Arbeidsflyten og svartiden «innen én arbeidsdag» er antakelser. |
| B3 | Ekte produktdata, priser og lager fra Evenstads produktfeed | Prototypen bruker generiske produkter og eksempelpriser. |
| B4 | Et enkelt verktøy der selgerne vedlikeholder pakkemalene | Pakkene må følge sortimentet. |
| B5 | Sende ekte e-post og lagre forespørsler og bestillinger på server med samtykke, koblet til kundesenterets e-post og ordresystemet | Prototypen lagrer bare i nettleseren og viser e-postene i en demo-innboks. |
| B6 | Koble målepunktene til GA4 med samtykke | Gevinstene må kunne måles. |
| B7 | Tilpasse nivåbeskrivelsen når eget utstyr er trukket fra | For eksempel står «Med studiomonitorer» selv om kunden bruker egne høyttalere. |
| B8 | Flere regler: passive høyttalere og forsterker, kabellengder, strøm, hodetelefoner med høy impedans | Dekker flere av de vanlige feilkjøpene. |
| B9 | Teste manuelt i Safari og Firefox og med skjermleser (VoiceOver, NVDA) | Automatiske tester er gjort i Chromium. |
| B10 | En KI-assistent som tolker kundens fritekst og forklarer anbefalingene, mens reglene fortsatt avgjør | Veikartet beskriver denne arbeidsdelingen. Krever en språkmodell og testing av svarene. |
