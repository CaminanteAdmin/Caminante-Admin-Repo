# Caminante Admin

Internt admin-verktøy for Caminante – Events, Tours & Adventures (Jan Tore). Caminante Travel AS avvikles. Statiske HTML-sider i `site/`,
Cloudflare Worker i `worker.js`, Supabase som database og innlogging.

## Git-arbeidsflyt

Vidar beholder godkjenningen og kontrollen. Claude håndterer selve Git-arbeidet.

1. Claude gjør kodeendringene.
2. Vidar tester manuelt og godkjenner.
3. **Ikke commit eller push mens vi utvikler eller tester.**
4. Når Vidar sier at endringen er godkjent, foreslår Claude en kort og
   beskrivende commitmelding.
5. Før commit viser Claude hvilke filer som vil bli inkludert.
6. Når Vidar eksplisitt godkjenner commit/push, gjør Claude både commit og push.
7. Ikke inkluder andre endrede filer uten å gjøre Vidar oppmerksom på det først.
8. **Aldri force-push eller omskriv publisert Git-historikk** uten at Vidar
   uttrykkelig ber om det.

Punkt 3 og 6 er absolutte: ingen commit eller push uten en eksplisitt
godkjenning fra Vidar i den aktuelle økten. En godkjenning gjelder for den ene
endringen den ble gitt for, ikke for senere endringer.

## Hvorfor arbeidsflyten er slik

- Ingen tester, ingen linting, ingen CI. Ingenting fanger feil automatisk.
- Ingen staging. Push til `main` kan gå rett i produksjon via Cloudflare.
- Autolagring skriver til produksjonsdatabasen 1,5-2,5 sekunder etter en
  endring, så en feil som korrumperer tilstand i UI blir fort permanent.

Manuell testing er derfor den eneste ekte kontrollen før produksjon, og den må
være gjort før noe committes.

## Lokal testing

`node`, `npm` og `wrangler` er ikke installert på utviklingsmaskinen. Start
testserveren slik i stedet, fra `site/`:

```bash
python3 -m http.server 8788 --bind 127.0.0.1
```

Det dekker alt unntatt `/api/bildebank/*` (R2-opplasting), som krever worker.
Supabase-URL og anon-nøkkel er hardkodet i `site/shared/supabase-client.js`, så
innlogging, kalkyler og forslag virker uten worker. Merk at lokal testing går
mot **produksjonsdatabasen** - bruk forslag og kalkyler som kan ofres.

## Felles kode med Caminante Admin / OK Admin (fra 28.12.2026)
Caminante Admin og OK Admin bruker samme kode. Det eneste som skal være forskjellig i `site/` er
`site/shared/firma.js` (navn, tekster, farger, logo, selskapsinfo, meny, moduler, Supabase- og R2-adresser).
I tillegg er `wrangler.jsonc` og `package.json` forskjellige.

Caminante skal bare ha modulene OK bruker og vedlikeholder (besluttet 29.12.2026), så Jan Tore kan teste
og melde feil på det OK faktisk bruker. Påmeldingsturer, bibelcamper, påmeldinger, skoleoversikt og neste samtale
er fjernet fra Caminante, og det samme er EuroBonus og Scandic Bonusnetter (dataene ligger fortsatt
i databasen). Caminante har ingen egen oversiktsside: `FIRMA.startside` er `forslag.html`, og
`index.html` sender videre dit (se `firma-oppsett.js`).
**Prisberegning** (priskalkulatoren, enkel og utvidet) er slått på igjen i Caminante fra 3.1.2027 (`FIRMA.moduler.kalkyle = true`), så begge har den likt. I menyen og skjermbildene heter den «Prisberegning»; filene og tabellen heter fortsatt `priskalkulator.html`, `kalkyle-*.html` og `kalkyler`.

**Verktøy** (3.1.2027): Standardtekster ligger under menypunktet Verktøy (ikon `tool`), ikke under Gruppetilbud. Bare dem i tabellen `verktoy_tilgang` ser punktet og kan endre tekstene (`verktoy_har_tilgang()`, RLS på `standardtekster`; alle innloggede kan lese dem). `tilgang` i `FIRMA.meny` kaller `<tilgang>_har_tilgang` (`nav.js`). SQL: `sql/2027-01-02_verktoy_tilgang.sql`.
**Uten innlogging** (2.1.2027): ingen tabeller kan leses uten innlogging (reglene for `anon` fra den planlagte nettsiden er fjernet, `sql/2027-01-02_stenger_nettsidetabeller.sql`). Åpnes igjen bare når en offentlig nettside trenger det.
Standardtekstene for nye gruppetilbud redigeres i fanen Standardtekster (tabellen `standardtekster`,
`sql/2026-12-29_standardtekster.sql`, lest via `shared/standardtekster.js`).

- Ny side: legg `<script src="shared/firma.js"></script>` og `<script src="shared/firma-oppsett.js"></script>`
  rett etter `<title>`. Tilbuds- og kalkylesidene har `<meta name="firma-side" content="blaa">` foran,
  PDF-siden `content="print"`. Ingen ekstra attributter på script-taggene – PDF-workeren baker bare inn
  `<script src="shared/…"></script>`, og alt annet blir borte i PDF-en.
- Firmaord i HTML: `{{nøkkel}}` i et element med `data-f` (nøklene står i `FIRMA.tekst`). I JS: `FIRMA.tekst.…`.
- Det som bare finnes hos ett firma, styres med `FIRMA.moduler` (f.eks. `skoler`, `nesteSamtale`).
- En endring i en felles fil skal tas over i det andre repoet. Ikke legg firmanavn, farger eller nøkler
  direkte i felles filer.

## Nytt i felles kode 29.12.2026 (gjelder også Caminante)
- **Reisetype** (`forslag.reisetype`): Pakkereise, Kun fly, Uten fly.
- **Høydepunkter** er valgfrie i Caminante (`FIRMA.moduler.hoydepunkterPaakrevd = false`).
- **Linjen under prisen** er standardteksten `pris_antall_tekst` («Basert på min. {antall} betalende deltakere»).
- **Rutekart** mellom utreise og retur i PDF-en; «Tøm programmet» i Program-fanen.
- Slått av i Caminante: Hotelbeds, Claude (`FIRMA.moduler.ki`, ingen nøkkel i workeren), formalia i PDF-bunnteksten (`FIRMA.moduler.pdfFormalia`) og «Tilbud gitt av» (`FIRMA.moduler.bruktAv`). Caminantes PDF-bunntekst skal ikke endres.
- RGF-logoen i Caminantes PDF ble lagt inn for visuell test; det er ikke bekreftet at Jan Tores firma er medlem av Reisegarantifondet.
- **Meny i to nivåer** (31.12.2026): Gruppetilbud er nivå 1, med Reisemål, Hoteller, Personer og Standardtekster under (`under` og `ogsaa` i `FIRMA.meny`, se `nav.js`). Caminante har ikke Dashboard (`FIRMA.moduler.dashboard = false`, `dashboard.html` sender til Gruppetilbud). Ingen topplinje (fra 31.12.2026): bilde (fra Personer via `trip_leaders.profil_id`), fornavn og «Logg ut» står nederst i menyen (`nav.js`). Hver side har tittelen i sin egen verktøylinje, og tilbudet viser stien «Gruppetilbud / nr.».
- **Bilder fra stedet** (2.1.2027): bilder fra steder utenfor selve reisemålet (f.eks. Braga under Porto) lastes opp på høydepunktet i Reisemål (`reisemaal_bilder.hoydepunkt_id`, `sql/2027-01-02_hoydepunkt_bilder.sql`). I tilbudet brukes de bare når høydepunktet er valgt, og aldri som forside- eller avslutningsbilde (`bankBildeTillatt` i forslag-editor.html, også i workerens bildeplassering). Fjernes høydepunktet fra tilbudet, fjernes bildene (`ryddStedsbilder`).
