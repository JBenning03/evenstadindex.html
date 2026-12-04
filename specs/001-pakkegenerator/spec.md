# Spesifikasjon 001: Pakkegeneratoren

Status: implementert i prototypen. Kontekst og funn står i [docs/context.md](../../docs/context.md).

## Mål

Kunden skal kunne kjøpe en komplett lydpakke og være trygg på at den virker. Butikken skal bruke mindre tid på enkle spørsmål og mer tid på kundene som trenger en selger.

## Brukerhistorier

| ID | Som … | vil jeg … | slik at … |
| --- | --- | --- | --- |
| H1 | nybegynner (Henrik) | få en komplett pakke ut fra hva jeg skal gjøre | jeg ikke må vite hva alle delene heter |
| H2 | kunde med eget utstyr | få trukket fra det jeg har | jeg ikke betaler for noe jeg har |
| H3 | kunde | se hvordan delene kobles sammen | jeg forstår hvorfor hver del er med |
| H4 | kunde | bytte og fjerne deler og få beskjed hvis pakken slutter å virke | jeg kan tilpasse uten å gjøre feil |
| H5 | kunde som er usikker | sende pakken til en selger | et menneske sjekker det maskinen ikke kan |
| H6 | selger | se hva kunden trenger og hva som må sjekkes | jeg kan svare raskt og riktig |
| H7 | selger | rette pakken og sende et tilbud | kunden får en pakke som er kontrollert |
| H8 | kunde | se leveringsdato og hvor bekreftelsen er sendt | jeg vet hva som skjer etter kjøpet |

## Funksjonelle krav

| ID | Krav | Fra | Test |
| --- | --- | --- | --- |
| F1 | Forsiden har én startknapp. | T1 | ui: «forsiden har én startknapp» |
| F2 | Veiviseren har fire steg: bruk, erfaring, utstyr du har, budsjett. Bruksområdene er streaming, podkast, hjemmestudio, band og arrangement, DJ, og «noe annet» som går rett til en selger. | T2, H1 | ui: «Henrik» |
| F3 | Budsjettet velges på en skala der prisene på de faktiske pakkene er merket. Det finnes et valg uten budsjett. | T3 | ui: «Henrik», «budsjett under» |
| F4 | Kunden får tre nivåer (Start, Anbefalt, Pluss) med pris, leveringsdato, hovedgrunn og hva man får mer enn nivået under. Nivåer som blir like etter at eget utstyr er trukket fra, slås sammen. Et kort tilbyr tilbud fra selger for større behov. | Jury, H1 | regler: «nivåene blir dyrere», «Henrik» |
| F5 | Det anbefalte nivået er det høyeste innenfor budsjettet. Er budsjettet lavere enn den rimeligste pakken, vises pakkene likevel med en forklaring og en vei til en selger. Det finnes ingen blindvei. | T3 | regler: «budsjett under», ui: «budsjett under» |
| F6 | Utstyr kunden har fra før, trekkes fra. Det som da mangler for at pakken skal virke, legges inn automatisk og merkes. | H2 | regler: «eget utstyr: alle kombinasjoner» |
| F7 | Pakkesiden viser koblingsskjemaet med status for hver del: sjekket, din, må kontrolleres, mangler, ikke med i pakken. | H3 | regler: «koblingsskjemaet …» |
| F8 | Fjerner kunden en del som trengs, vises en dialog med konsekvensen før den fjernes. Kunden kan beholde delen, si at hun har den fra før, eller fjerne den likevel. Fjernes den, vises bruddet i koblingsskjemaet med en knapp som legger den tilbake. | T4, veileder | regler: «fjerne en nødvendig del», ui: «fjerne en nødvendig del» |
| F9 | Deler som ikke trengs av andre, fjernes uten dialog og kan angres. | T4 | ui: «fjerne tilbehør» |
| F10 | Deler kan byttes med alternativer som fyller samme rolle. Før byttet ser kunden prisforskjellen og hva pakkesjekken legger til eller fjerner. | T5 | regler: «alternativer», ui: «bytte til USB-mikrofon» |
| F11 | Fagord i forklaringene kan trykkes på og forklares der de står. Nybegynnere ser forklaringen til hver del. Erfarne ser den bak «Hvorfor er den med?». | T6, jury | ui: «fagord forklares» |
| F12 | Pakken kan sendes til en selger med navn, e-post og en valgfri melding. Kunden får en kvittering som forklarer hva som skjer videre. | H5, veileder | ui: «forespørsel til selger» |
| F13 | Selgeren ser forespørslene med status og hva som må sjekkes. For hvert punkt som må kontrolleres, kan selgeren godkjenne, rette eller spørre kunden. Endringer markeres, og svaret til kunden lages fra endringene. | H6, H7, veileder | ui: «forespørsel til selger», «Kari» |
| F14 | Et tilbud kan ikke sendes så lenge pakken har feil eller punkter som ikke er kontrollert. | Føring 1 | ui: «forespørsel til selger» |
| F15 | Kunden ser tilbudet med selgerens endringer og kan godta det og gå til kassen. | H7 | ui: «Kari» |
| F16 | Ordrebekreftelsen viser leveringsdato og e-postadressen øverst, deretter hva som skjer, angrerett og koblingsskjemaet. | T7, H8 | ui: «Kari» |
| F17 | Hver side er merket som studentprototype. Skjemaene sier at ingenting sendes eller lagres. | Føring 5 | ui: «forsiden …» |
| F18 | Viktige steg registrerer målepunkter med GA4-navn (se plan). | Gevinst | manuell: `#/om` |
| F19 | Forespørsler, bestillinger og e-poster deles mellom faner i samme nettleser, slik at kunde og selger kan demonstreres side om side. Demoen kan nullstilles. | Veileder | ui: «kunde og selger i hver sin fane» |
| F20 | Bestillinger vises hos selgeren, som merker dem som plukket og sendt eller klar til henting. En bestilling med eget utstyr som ikke er kontrollert, kan ikke plukkes før selgeren har avklart det. | H6, føring 1 | ui: «kjøp gir bestilling», «bestilling uten kontroll» |
| F22 | Selgeren har én arbeidsliste for forespørsler og bestillinger, med visninger, søk på navn, e-post, ordrenummer og produkt, frist (én arbeidsdag) og neste handling. Det som haster mest, står øverst. Hver sak viser kundens historikk. | H6, veileder | ui: «selgeren finner kunder med søk» |
| F23 | Mens kunden svarer i veiviseren, viser «Pakken din så langt» pakken, prisen og leveringsdatoen. Kunden kan lagre pakken og åpne den igjen fra en lenke i e-posten. | H1, T3 | ui: «kunden kan lagre pakken» |
| F21 | Kunden får e-post ved forespørsel, spørsmål fra selger, tilbud, ordrebekreftelse og sending. I prototypen vises e-postene i en demo-innboks. | H5, H8, T7 | ui: «kunde og selger», «kjøp gir bestilling» |
| F24 | Kunden kan svare på et tilbud på tre måter som er like lette å finne: godta, be om endringer eller avslå. Å avslå krever ingen grunn, men kunden kan velge en og skrive en kommentar. Kunden får bekreftelse på e-post og kan ombestemme seg så lenge tilbudet gjelder (14 dager). | H5, T7 | ui: «kunden kan avslå et tilbud» |
| F25 | Ber kunden om endringer, kommer saken tilbake i selgerens arbeidsliste med kundens ønske øverst. Selgeren kan ikke sende et likt tilbud uten å skrive hvorfor. Det nye tilbudet viser kunden hva som er lagt til, tatt ut og endret, og hva prisen er sammenlignet med forrige tilbud. | H6, T7 | ui: «kunden ber om endringer» |
| F26 | Et tilbud er låst når det er sendt, slik at kunden alltid ser det samme som i e-posten. Et avslått tilbud vises som ferdig hos selgeren, med kundens grunn. | H6 | ui: «kunden kan avslå», «kunden ber om endringer» |
| F27 | Forslagene kan sammenlignes del for del i en tabell, gruppert etter type del. Forskjellene er uthevet, og kunden kan velge å vise bare forskjellene. | H3, T2 | ui: «pakkene kan sammenlignes» |
| F28 | Pakken kan vises som en egen presentasjon for kunden, med produktbilder, pris, levering, koblingsskjema og hvorfor pakken passer. Presentasjonen kan skrives ut eller lagres som PDF, og Esc lukker den. | H5, H6 | ui: «pakken kan vises som presentasjon» |
| F29 | En medarbeider kan sette sammen en pakke sammen med en kunde i butikken (butikkmodus), presentere den og sende den som tilbud. Tilbudet blir en vanlig sak i arbeidslisten, merket «Satt sammen i butikken». | H6, H8 | ui: «butikkmodus» |
| F30 | Produktene vises med produktbilder der det er plass. I prototypen er bildene tegnet. I en ekte løsning kommer de fra produktkatalogen. | H5 | Skjermbilder i gjennomgangen |

## Regler i pakkesjekken

Nivåene er **Kan ikke kobles** (feil), **Mangler** (advarsel), **Må kontrolleres** og **Til info**. Hver regel har tester som viser at den slår til, at den ikke slår til når den ikke skal, og at forslaget løser problemet.

| Regel | Når | Nivå | Forslag |
| --- | --- | --- | --- |
| R1 | XLR-mikrofon uten lydkort eller mikser | Kan ikke kobles | Lydkort, eller mikser på scene |
| R2 | Færre XLR-kabler enn mikrofoner og scenemonitorer | Mangler | Kablene som mangler |
| R3 | Flere mikrofoner enn mikrofoninnganger | Kan ikke kobles | Lydkort eller mikser med flere innganger, eller ingen forslag hvis ingen passer |
| R4 | Mikrofon med lav utgang uten inline-forsterker | Mangler | Én forsterker per mikrofon |
| R5 | Kundens egen XLR-mikrofon til streaming eller podkast | Må kontrolleres | Selger avgjør, forsterker kan legges til |
| R6 | Flere hodetelefoner enn hodetelefonutganger | Mangler | Hodetelefonforsterker |
| R7 | PA-høyttalere uten mikser eller DJ-kontroller | Kan ikke kobles | Mikser |
| R8 | Færre signalkabler enn PA-høyttalere | Mangler | Signalkablene som mangler |
| R9 | Scenemonitorer uten monitorutganger på mikseren | Kan ikke kobles | Mikser med monitorutganger |
| R10 | Studiomonitorer eller aktive høyttalere uten kabler | Mangler | Kabler |
| R11 | Flere mikrofoner enn stativ og armer | Mangler | Stativ eller arm |
| R12 | Utstyr som kobles til PC, og kunden har ikke PC | Til info | Ingen, PC er ikke med |
| R13 | Kundens eget lydkort eller egen mikser | Må kontrolleres | Selger sjekker innganger, 48 V og monitorutganger |
| R14 | Kundens egne høyttalere | Må kontrolleres | Selger sjekker om de er aktive eller passive |
| R15 | DJ-kontroller uten hodetelefoner | Mangler | DJ-hodetelefoner |

Status for hele pakken er det alvorligste åpne funnet. «Må kontrolleres» blir først godkjent når en selger har kontrollert punktet.

## Ikke-funksjonelle krav

| ID | Krav |
| --- | --- |
| N1 | Fungerer i oppdaterte versjoner av Chrome, Edge, Firefox og Safari, og ned til 360 px bredde uten vannrett rulling. |
| N2 | Kan brukes med tastatur alene. Fokus er synlig. Dialoger lukkes med Esc. Endringer leses opp for skjermleser. |
| N3 | Ingen funn i automatisk tilgjengelighetskontroll (axe, WCAG 2.1 A og AA). |
| N4 | Ingen feil i nettleserkonsollen. |
| N5 | Ingen data sendes. Det brukeren gjør, lagres bare lokalt i nettleseren og kan nullstilles. Ingen eksterne skript eller sporing. |
| N6 | Kjører fra en vanlig fil eller statisk webhotell uten byggesteg. |

## Utenfor denne versjonen

Ekte produktdata og lagerstatus, betaling, innlogging, ekte utsending av e-post, lagring på server og tilgangsstyring for selgere. Se backlog i [verification.md](verification.md).
