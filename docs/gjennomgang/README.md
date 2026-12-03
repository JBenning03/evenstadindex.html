# KI-simulert gjennomgang av prototypen

> **Dette er ikke en brukertest med ekte personer.** Scenarioene under er skrevet med hjelp av en KI-assistent ut fra personaen Henrik og profilene til deltakerne i gruppas brukertest (D1–D5). Et skript (`tests/gjennomgang.js`) har utført stegene i en ekte nettleser, talt handlinger, tatt skjermbilder og notert hva prototypen viste. Gjennomgangen viser om prototypen oppfører seg slik spesifikasjonen sier for disse profilene. Den kan ikke si noe om hva ekte brukere forstår, føler eller ville valgt.

Kjørt 3. desember 2026. Alle observasjoner under er skrevet ut automatisk av skriptet.

## Oversikt

| Profil | Mål | Handlinger til pakken | Handlinger totalt | Feil i nettleseren |
| --- | --- | --- | --- | --- |
| Henrik (22), persona | Finne en pakke som virker med mikrofonen han har, innenfor budsjettet. | 10 | 14 | ingen |
| D1 (24), hobbymusiker | Sette sammen et anlegg og fjerne det han tror han ikke trenger. | 7 | 11 | ingen |
| D2 (27), litt erfaren | Se hva hun får for pengene. | 9 | 9 | ingen |
| D3 (51), erfaren | Bytte deler og få bekreftet at høyttalerne hans passer. | 10 | 19 | ingen |
| D4, podkast med en venn | Forstå hva delene gjør, og at begge kan høre seg selv. | 8 | 11 | ingen |
| D5, vil bli DJ | Kjøpe et DJ-oppsett og vite når det kommer. Selgeren sender pakken. | 9 | 15 | ingen |

«Handlinger» er klikk, avkrysninger og utfylte felt, talt fra forsiden.

## Henrik (22), persona

**Profil:** Vil streame. Har PC og en XLR-mikrofon han ikke vet modellen på. Nybegynner. Budsjett rundt 6 000 kr.

**Mål:** Finne en pakke som virker med mikrofonen han har, innenfor budsjettet.

1. Åpner forsiden
2. Trykker «Sett sammen pakken din»
   - *Observert:* Valgene for bruk: **Streaming og gaming, Podkast, Hjemmestudio, Band og arrangement, DJ, Noe annet, eller vet ikke helt**
3. Velger «streaming og gaming»
4. Velger «nybegynner»
5. Krysser av for «pc eller mac»
6. Krysser av for «mikrofon med xlr-plugg»
7. Skriver modell: «vet ikke»
8. Trykker «Neste»
   - *Observert:* Prismerker på budsjettskalaen: **Anbefalt 3 286 kr, Pluss 7 548 kr**
9. Setter budsjett til 6000 kr
   - *Observert:* Tekst under budsjettet: **Innenfor budsjettet: Anbefalt.**
10. Trykker «Vis pakkene»
   - *Observert:* Antall pakker vist: **2**
   - *Observert:* Anbefalt pakke: **Anbefalt, 3 286 kr**
   - *Observert:* Forklaring på at to nivåer ble slått sammen: **Med utstyret du har, ble to av pakkene like. Vi viser derfor bare 2.**
11. Velger den anbefalte pakken
   - *Observert:* Status for pakken: **Må kontrolleres av en selger**
   - *Observert:* Mikrofonen hans i koblingsskjemaet: **Må kontrolleres (gul lampe)**
12. Trykker på fagordet «inline-forsterker»
   - *Observert:* Forklaring som vises: **inline-forsterker: Liten boks mellom mikrofon og lydkort som gir +25 dB ekstra signal til mikrofoner som gir lite lyd.**
13. Sender pakken til en selger
14. Fyller inn navn og e-post
15. Sender
   - *Observert:* Kvitteringen sier hvor svaret kommer: **Svar på e-post / henrik@eksempel.no / Vanligvis innen én arbeidsdag. Kvitteringen ligger allerede i demo-innboksen.**

![Henrik (22), persona: henrik-forslag.png](henrik-forslag.png)
![Henrik (22), persona: henrik-pakke.png](henrik-pakke.png)
![Henrik (22), persona: henrik-kvittering.png](henrik-kvittering.png)

## D1 (24), hobbymusiker

**Profil:** Nybegynner. Skal spille live og har ikke noe utstyr. Budsjett rundt 20 000 kr.

**Mål:** Sette sammen et anlegg og fjerne det han tror han ikke trenger.

1. Åpner forsiden
2. Trykker «Sett sammen pakken din»
   - *Observert:* Valgene for bruk: **Streaming og gaming, Podkast, Hjemmestudio, Band og arrangement, DJ, Noe annet, eller vet ikke helt**
3. Velger «band og arrangement»
4. Velger «nybegynner»
5. Trykker «Jeg har ingenting av dette»
   - *Observert:* Prismerker på budsjettskalaen: **Start 14 742 kr, Anbefalt 25 316 kr, Pluss 40 884 kr**
6. Setter budsjett til 20000 kr
   - *Observert:* Tekst under budsjettet: **Innenfor budsjettet: Start.**
7. Trykker «Vis pakkene»
   - *Observert:* Anbefalt pakke: **Start, 14 742 kr**
8. Velger den anbefalte pakken
9. Prøver å fjerne mikseren
   - *Observert:* Advarsel før fjerning: **Mikrofonene mangler mikser. Mikrofoner kobles til en mikser, som sender lyden videre til høyttalerne. Høyttalerne mangler lydkilde. PA-høyttalerne trenger en mikser eller DJ-kontroller som sender lyd til dem.**
10. Fjerner likevel
   - *Observert:* Status etter fjerning: **Pakken kan ikke kobles sammen**
   - *Observert:* Brudd i koblingsskjemaet: **Mikser**
11. Legger mikseren tilbake fra koblingsskjemaet
   - *Observert:* Status etter reparasjon: **Alt henger sammen**
12. Fjerner én av fire mikrofonstativer
   - *Observert:* Pakkesjekken etter færre stativ: **Pakkesjekk: 1 ting å se på**

![D1 (24), hobbymusiker: d1-advarsel.png](d1-advarsel.png)
![D1 (24), hobbymusiker: d1-brudd.png](d1-brudd.png)

## D2 (27), litt erfaren

**Profil:** Skal spille live. Har mikrofon og stativ fra før. Budsjettet er lavt, rundt 8 000 kr.

**Mål:** Se hva hun får for pengene.

1. Åpner forsiden
2. Trykker «Sett sammen pakken din»
   - *Observert:* Valgene for bruk: **Streaming og gaming, Podkast, Hjemmestudio, Band og arrangement, DJ, Noe annet, eller vet ikke helt**
3. Velger «band og arrangement»
4. Velger «litt erfaren»
5. Krysser av for «mikrofon med xlr-plugg»
6. Krysser av for «mikrofonstativ eller -arm»
7. Trykker «Neste»
   - *Observert:* Prismerker på budsjettskalaen: **Start 13 203 kr, Anbefalt 23 777 kr, Pluss 39 345 kr**
8. Setter budsjett til 8000 kr
   - *Observert:* Tekst under budsjettet: **Den rimeligste komplette pakken koster 13 203 kr. Vi viser den likevel, og en selger kan se etter rimeligere løsninger.**
9. Trykker «Vis pakkene»
   - *Observert:* Melding når budsjettet er under den rimeligste pakken: **Ingen komplett pakke koster under 8 000 kr. Den rimeligste koster 13 203 kr. Du kan velge den og fjerne det du klarer deg uten (pakken sier fra hvis noe blir nødvendig), eller be en selger finne noe rimeligere.**
   - *Observert:* Antall pakker vist: **3**
10. Velger den rimeligste
   - *Observert:* Utstyr trukket fra: **Din mikrofon (XLR), Ditt mikrofonstativ**
   - *Observert:* Totalpris: **13 203 kr**

![D2 (27), litt erfaren: d2-lavt-budsjett.png](d2-lavt-budsjett.png)

## D3 (51), erfaren

**Profil:** Erfaren musiker med egne høyttalere og instrumenter. Vil bestemme delene selv. Budsjett rundt 25 000 kr.

**Mål:** Bytte deler og få bekreftet at høyttalerne hans passer.

1. Åpner forsiden
2. Trykker «Sett sammen pakken din»
   - *Observert:* Valgene for bruk: **Streaming og gaming, Podkast, Hjemmestudio, Band og arrangement, DJ, Noe annet, eller vet ikke helt**
3. Velger «band og arrangement»
4. Velger «erfaren»
5. Krysser av for «høyttalere»
6. Skriver modell: «to eldre PA-kasser»
7. Krysser av for «instrument»
8. Trykker «Neste»
   - *Observert:* Prismerker på budsjettskalaen: **Start 7 762 kr, Anbefalt 15 336 kr, Pluss 30 904 kr**
9. Setter budsjett til 25000 kr
   - *Observert:* Tekst under budsjettet: **Innenfor budsjettet: Start og Anbefalt.**
10. Trykker «Vis pakkene»
11. Velger den anbefalte pakken
   - *Observert:* Forklaringer er skjult for erfarne: **7 deler har «Hvorfor er den med?» lukket**
12. Åpner «Bytt» på mikseren for å spare penger
   - *Observert:* Det rimeligere alternativet: **Analog mikser, 6 kanaler / Samler mikrofonene og styrer volumet ut til høyttalerne. Har fire mikrofoninnganger. / Passer ikke med resten av pakken: 4 mikrofoner og 2 DI-bokser trenger 6 innganger, men mikseren har bare 4. / Passer ikke**
13. Åpner «Bytt» på vokalmikrofonene i stedet
   - *Observert:* Alternativ og prisforskjell: **Dynamisk XLR-mikrofon / Robust mikrofon som tar opp stemmen din og lite av rommet rundt, for eksempel PC-vifta og tastaturet. Kobles med XLR-kabel til et lydkort eller en mikser. / Velg / (+2 000 kr)**
14. Bytter til dynamiske XLR-mikrofoner
   - *Observert:* Status etter bytte: **Må kontrolleres av en selger**
   - *Observert:* Høyttalerne hans: **Høyttalerne dine må kontrolleres**
15. Sender til selger
16. Fyller inn og sender
17. (Selgeren) åpner forespørselen
   - *Observert:* Tilbudsknappen før kontroll: **sperret, med forklaring**
18. (Selgeren) bekrefter at høyttalerne er aktive
19. (Selgeren) sender tilbud
20. Åpner tilbudet som kunde
   - *Observert:* Tilbudet er merket: **Kontrollert av en selger**

![D3 (51), erfaren: d3-bytte-mikser.png](d3-bytte-mikser.png)
![D3 (51), erfaren: d3-bytte.png](d3-bytte.png)
![D3 (51), erfaren: d3-tilbud.png](d3-tilbud.png)

## D4, podkast med en venn

**Profil:** Nybegynner. Har PC. Vil lage podkast med en venn. Budsjett rundt 9 000 kr.

**Mål:** Forstå hva delene gjør, og at begge kan høre seg selv.

1. Åpner forsiden
2. Trykker «Sett sammen pakken din»
   - *Observert:* Valgene for bruk: **Streaming og gaming, Podkast, Hjemmestudio, Band og arrangement, DJ, Noe annet, eller vet ikke helt**
3. Velger «podkast»
4. Velger «nybegynner»
5. Krysser av for «pc eller mac»
6. Trykker «Neste»
   - *Observert:* Prismerker på budsjettskalaen: **Start 7 963 kr, Anbefalt 9 061 kr, Pluss 16 738 kr**
7. Setter budsjett til 9000 kr
   - *Observert:* Tekst under budsjettet: **Innenfor budsjettet: Start.**
8. Trykker «Vis pakkene»
9. Velger den anbefalte pakken
   - *Observert:* Pakken: **2 × Dynamisk XLR-mikrofon, USB-lydkort, 2 innganger, 2 × XLR-kabel, 3 m, Hodetelefonforsterker, 4 utganger, 2 × Lukkede hodetelefoner, 2 × Bordstativ til mikrofon**
   - *Observert:* Hvordan to får lyd i hodetelefonene: **Lytte Lydkort USB-lydkort, 2 innganger , sjekket Hodetelefonforsterker Hodetelefonforsterker, 4 utganger , sjekket Hodetelefoner × 2 Lukkede hodetelefoner , sjekket**
10. Trykker på «lydkort»
   - *Observert:* Forklaring: **lydkort: Boks som kobler mikrofoner og instrumenter til PC-en, og som har utgang til hodetelefoner og høyttalere. Kalles også lydgrensesnitt.**
11. Fjerner hodetelefonforsterkeren
   - *Observert:* Advarsel: **For få hodetelefonutganger. 2 hodetelefoner, men bare 1 utgang å koble dem i. Alle deltakerne må høre seg selv.**
12. Beholder den

![D4, podkast med en venn: d4-podkast.png](d4-podkast.png)

## D5, vil bli DJ

**Profil:** Nybegynner. Har PC og hodetelefoner. Valgte «live» i brukertesten fordi DJ manglet. Budsjett rundt 6 000 kr.

**Mål:** Kjøpe et DJ-oppsett og vite når det kommer. Selgeren sender pakken.

1. Åpner forsiden
2. Trykker «Sett sammen pakken din»
   - *Observert:* Valgene for bruk: **Streaming og gaming, Podkast, Hjemmestudio, Band og arrangement, DJ, Noe annet, eller vet ikke helt**
3. Velger «dj»
4. Velger «nybegynner»
5. Krysser av for «pc eller mac»
6. Krysser av for «hodetelefoner»
7. Trykker «Neste»
   - *Observert:* Prismerker på budsjettskalaen: **Start 4 679 kr, Anbefalt 7 179 kr, Pluss 16 767 kr**
8. Setter budsjett til 6000 kr
   - *Observert:* Tekst under budsjettet: **Innenfor budsjettet: Start.**
9. Trykker «Vis pakkene»
10. Velger den anbefalte pakken
   - *Observert:* Pakken: **DJ-kontroller, 2 kanaler, Lydkabel RCA–jack, 3 m, Dine hodetelefoner, Aktive høyttalere, par (4")**
11. Går til kassen
12. Fyller inn navn og e-post og fullfører
   - *Observert:* Øverst på ordrebekreftelsen: **Levering / mandag 7. desember / Hele pakken kommer samlet. / Ordrebekreftelse sendt til / d5@eksempel.no / Kommer den ikke, sjekk søppelpost. Se e-posten i demo-innboksen.**
   - *Observert:* Synlig uten å rulle (skjermhøyde 900 px): **ja**
13. (Selgeren) åpner bestillingen
   - *Observert:* Bestillingen hos selgeren: **EM-49234: D5, status Ny**
14. (Selgeren) merker pakken som plukket
15. (Selgeren) sender pakken
16. Åpner demo-innboksen
   - *Observert:* E-poster til kunden: **Pakken din er sendt (EM-49234), Ordrebekreftelse EM-49234**

![D5, vil bli DJ: d5-ordre.png](d5-ordre.png)
![D5, vil bli DJ: d5-innboks.png](d5-innboks.png)
