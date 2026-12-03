# Kontekst

Dette dokumentet samler det som må være kjent før noen endrer spesifikasjonen eller koden. Det bygger på gruppas arbeid i fasene undersøkelse og analyse, idégenerering og pitch, og på brukertesten.

## Casen

Evenstad Musikk i Grimstad selger musikkutstyr i butikk og på nett. Kundesenteret tilbyr allerede å sette sammen pakkeløsninger for PA og backline, men det skjer manuelt, på telefon og e-post. Konkurrenter som Thomann, Gear4music og 4Sound selger ferdige pakker på nett.

## Problemet

Kunder som er nye i lydutstyr, vet ofte ikke hva som må til for at utstyret skal virke sammen. En XLR-mikrofon kan for eksempel ikke kobles rett i en PC, og kabler følger sjelden med i esken. Det gir feilkjøp, returer og mange spørsmål til butikken. Kunden er i praksis usikker på om pakken vil fungere, ikke bare på hva hun skal velge.

## Brukerne

- **Henrik (22)** er personaen fra analysen. Han vil streame og har en PC og en mikrofon fra før, men vet ikke hva mer han trenger. Budsjettet er rundt 6 000 kr.
- **Andre kunder** fra brukertesten: hobbymusikere som skal spille live, en erfaren musiker med eget utstyr, to som vil lage podkast og en som vil bli DJ.
- **Selgerne** i butikken setter sammen pakker i dag. I løsningen eier de pakkemalene og kontrollerer det reglene ikke kan avgjøre.

## Funn fra brukertesten

Fem deltakere testet en tidlig klikkbar versjon. Funnene er grunnlaget for kravene i spesifikasjonen:

| Nr. | Funn |
| --- | --- |
| T1 | To startknapper gjorde det uklart hvor man skulle begynne. |
| T2 | DJ manglet som bruksområde. |
| T3 | Budsjettintervallene var gjetninger. Laveste intervall ga «Ingen pakke», og de to høyeste ga samme pakke. |
| T4 | En deltaker fjernet en nødvendig del uten å få noen advarsel. |
| T5 | En erfaren deltaker ville bytte enkeltdeler, ikke bare fjerne dem. |
| T6 | Ord som «USB-lydgrensesnitt» og «PA» ble ikke forstått. |
| T7 | Tre av fem så ikke leveringstiden og e-postinformasjonen på ordrebekreftelsen. |

## Tilbakemeldinger

- **Veileder:** prioriter advarselen når en nødvendig del fjernes, og vis hvordan kunden kan fikse pakken. La gjerne en selger motta, rette og svare på en konkret forespørsel.
- **Jury:** vis bilder og forklaringer for nybegynnere, tilby flere og dyrere pakker, la behov og egenskaper styre anbefalingen sammen med pris, og gjør det tydelig om KI brukes.

## Føringer

1. **Ingen gjetting.** Kompatibilitet avgjøres av faste regler. Det reglene ikke kan avgjøre (kundens eget utstyr), får status «må kontrolleres» og går til en selger. Ukjent vises aldri som godkjent.
2. **Selgeren eier pakkene.** Pakkemalene er laget ut fra det selgerne anbefaler. Pakkegeneratoren erstatter ikke selgeren. Den tar seg av de enkle sakene, så selgeren får tid til de vanskelige.
3. **Lite og skarpt.** Én kundereise (fra behov til ordre) og selgerens kontroll. Ingen innlogging, betaling eller lagerintegrasjon i prototypen.
4. **Enkel teknologi.** Ren HTML, CSS og JavaScript, få avhengigheter, lett å lese.
5. **Personvern.** Prototypen sender og lagrer ingenting. Skjemaene sier det der de står.
6. **Universell utforming.** Private virksomheter i Norge må følge WCAG-kravene i forskrift om universell utforming av IKT. Prototypen skal kunne brukes med tastatur og skjermleser og på mobil.

## Ordliste

- **Pakkemal:** en ferdig sammensatt pakke for ett bruksområde og ett nivå (Start, Anbefalt, Pluss).
- **Pakkesjekk:** reglene R1–R15 som kontrollerer at delene i en pakke passer sammen.
- **Koblingsskjema:** visningen «Slik kobles det sammen», der hver del har en signallampe.
- **Må kontrolleres:** status for utstyr vi ikke kjenner modellen på. En selger avgjør.
