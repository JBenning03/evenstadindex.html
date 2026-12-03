# Slik endrer du prototypen

Disse føringene gjelder alle i gruppa som endrer koden.

1. Les [docs/context.md](docs/context.md) og [spec.md](specs/001-pakkegenerator/spec.md) først. En endring skal kunne spores til et krav (F1–F26, N1–N6) eller en regel (R1–R15).
2. Kompatibilitet avgjøres bare i `src/rules.js`, av regler som er skrevet ut. Ingen regel skal gjette. Det som ikke kan avgjøres, får nivået `kontroller` og går til en selger.
3. Ukjent utstyr skal aldri vises som godkjent før en selger har kontrollert det.
4. En ny eller endret regel krever tester i `tests/rules.test.js`: at den slår til, at den ikke slår til når den ikke skal, og at forslaget løser problemet. Legg regelen til i `RULES` og i tabellen i spec.md.
5. Hold `data.js` og `rules.js` fri for nettleserkode, slik at testene kan kjøre i Node.
6. Ren HTML, CSS og JavaScript. Ingen rammeverk, byggesteg, eksterne skript eller sporing.
7. Tekst i grensesnittet er på bokmål, i klart språk og med vanlige ord. Fagord forklares der de står (ordlisten i `data.js`).
8. Tilgjengelighet: knapper er `<button>`, lenker er `<a>`, alle skjemafelt har etikett, fokus er synlig, og nye beskjeder leses opp.
9. Prototypemerkingen og teksten om at ingenting sendes, skal stå til løsningen eventuelt tas i bruk av Evenstad Musikk.
10. Kjør `npm test` og `npm run test:ui` før du publiserer, og oppdater [verification.md](specs/001-pakkegenerator/verification.md).

## Commits og grener

- Lag en egen gren for hver endring, og slå den sammen til `main` med en pull request.
- Skriv commit-meldingen på norsk og i imperativ, for eksempel «Legg til regel for passive høyttalere».
- `main` publiseres automatisk på GitHub Pages.
