# ♠ Torneo Poker

Web app per gestire tornei di Texas Hold'em dal vivo tra amici. Funziona nel browser
di PC, telefono e TV, senza installare nulla.

## Funzionalità

- **Timer dei blind** con avanzamento automatico, pausa e ripresa, ±1 minuto, avviso
  sonoro e schermata a tutto schermo per la TV, con lo schermo che non si spegne
- **Strutture già pronte** (turbo, standard, lenta), modificabili livello per livello,
  anche a torneo in corso
- **Giocatori**: iscrizione rapida dall'elenco degli amici, rebuy, add-on, eliminazioni,
  annullamento di un'eliminazione sbagliata, rientro
- **Sorteggio di tavoli e posti**, con tavoli bilanciati
- **Montepremi** calcolato da solo e ripartizione automatica o personalizzata
- **Classifica finale** e **storico** di tutti i tornei
- **Classifica di stagione** per anno: punti, vittorie, piazzamenti a premio, saldo
- **Sincronizzazione in tempo reale** tra tutti i dispositivi (con Supabase)

## Avvio in locale

```bash
npm install
npm run dev
```

Senza configurazione l'app salva i dati **solo sul dispositivo** (badge "locale" in alto).

## Storico condiviso e telefoni sincronizzati (Supabase, gratuito)

1. Crea un account su [supabase.com](https://supabase.com) e un nuovo progetto.
2. Apri **SQL Editor**, incolla il contenuto di [`supabase/schema.sql`](supabase/schema.sql) ed eseguilo.
3. In **Project Settings → API** copia *Project URL* e *anon public key*.
4. Copia `.env.example` in `.env` e inserisci i due valori.
5. Riavvia `npm run dev`: in alto comparirà il badge "online".

> La chiave "anon" è pubblica per natura: chiunque abbia il link dell'app può leggere e
> modificare i tornei. Per un gruppo di amici va bene, ma non pubblicare il link.

## Pubblicazione online

L'app è un sito statico (`npm run build` crea la cartella `dist/`). Si può pubblicare
gratis su Netlify, Vercel o Cloudflare Pages:

- comando di build: `npm run build`
- cartella da pubblicare: `dist`
- variabili d'ambiente: `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`

## Come si usa la sera del torneo

1. **Nuovo torneo**: scegli quote, fiches e struttura dei blind.
2. **Giocatori**: iscrivi i presenti; facoltativo il sorteggio dei posti.
3. **Timer → Inizia torneo**. Sulla TV apri "Schermo intero" e tocca lo schermo per
   attivare il suono.
4. Segna rebuy, add-on ed eliminazioni da qualsiasi telefono.
5. Quando resta un solo giocatore, premi **Concludi torneo**: premi e classifica di
   stagione si aggiornano da soli.

## Sviluppo

```bash
npm test        # test della logica (timer, premi, classifica, posti)
npm run lint
npm run build
```

Struttura del codice:

- `src/lib/`: logica pura (timer, montepremi, classifiche, strutture), coperta da test
- `src/store/`: salvataggio, locale (`localStorage`) o condiviso (Supabase)
- `src/pages/`, `src/components/`: interfaccia React

Il timer è condiviso tra i dispositivi senza scritture continue: nel database si salvano
solo il livello e l'istante di avvio, e ogni dispositivo calcola il tempo restante da sé.
Per questo l'orologio dei dispositivi deve essere giusto (sui telefoni lo è quasi sempre).
