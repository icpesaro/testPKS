# ♠ Torneo Poker

Web app per gestire tornei di Texas Hold'em dal vivo tra amici. Funziona nel browser
di PC, telefono e TV, senza installare nulla.

## Funzionalità

- **Configurazione generale** (⚙️ in alto), usata come base per ogni nuovo torneo e
  modificabile torneo per torneo:
  - quota per il montepremi generale (20 €), per il **Gufo** (1 €, solo fino all'11ª
    giornata) e per la **Civetta** (1 €)
  - fiches di partenza (35.000) e per i **ritardatari** (30.000)
  - costi totali di organizzazione e di chi ospita, tolti dal montepremi generale
  - tavoli da massimo 8, tavolo finale da 9, struttura dei blind
- **Tavoli**: assegnazione manuale con un tocco (T1, T2…), spostamento a piacere su
  qualsiasi tavolo e posto (con scambio se il posto è occupato), oppure sorteggio
  casuale; bilanciamento automatico con il minor numero di spostamenti e lista degli
  spostamenti da comunicare

- **Accesso organizzatori**: tutti vedono timer, tavoli e classifiche; solo chi fa il
  login (🔒 Accedi) può modificare. Il blocco è applicato dal database.
- **Anagrafica giocatori** con foto: l'elenco generale del gruppo, da cui si iscrivono
  i presenti a ogni giornata; si può aggiungere, rinominare, cambiare foto e
  disattivare chi non partecipa più
- **Canzone di fine livello**: un MP3 caricato dalla configurazione, suonato a volume
  massimo quando il livello finisce da solo (con pulsante per fermarlo)
- **Timer dei blind** con avanzamento automatico, pausa e ripresa, ±1 minuto, avviso
  sonoro e schermata a tutto schermo per la TV, con lo schermo che non si spegne
- **Strutture già pronte** (turbo, standard, lenta), modificabili livello per livello,
  anche a torneo in corso
- **Giocatori**: iscrizione rapida dall'elenco degli amici, rebuy, add-on, eliminazioni,
  annullamento di un'eliminazione sbagliata, rientro
- **Sorteggio di tavoli e posti**, con tavoli bilanciati
- **Montepremi** calcolato da solo e ripartizione automatica o personalizzata
- **Classifica finale** e **storico** di tutti i tornei
- **Classifica di stagione**: punti, vittorie, piazzamenti a premio, saldo, con il
  totale accumulato di Gufo e Civetta e dei costi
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
   (Se l'avevi già eseguito con una versione precedente, esegui solo le righe che
   riguardano la tabella `settings`.)
   Poi esegui allo stesso modo [`supabase/import-giocatori.sql`](supabase/import-giocatori.sql)
   per importare l'anagrafica dei giocatori.
3. **Organizzatori**: in *Authentication → Sign In / Providers* disattiva *Allow new users
   to sign up*; poi in *Authentication → Users → Add user → Create new user* crea un
   utente (email e password, con *Auto Confirm User*) per ogni organizzatore.
4. In **Project Settings → API** copia *Project URL* e *anon public key*.
5. Copia `.env.example` in `.env` e inserisci i due valori.
6. Riavvia `npm run dev`: in alto comparirà il badge "online".

> La chiave "anon"/"publishable" è pubblica per natura: chiunque abbia il link può
> **vedere** i tornei, ma solo gli organizzatori con login possono **modificarli**.

## Pubblicazione online

L'app è un sito statico (`npm run build` crea la cartella `dist/`). Si può pubblicare
gratis su Netlify, Vercel o Cloudflare Pages:

- comando di build: `npm run build`
- cartella da pubblicare: `dist`
- indirizzo e chiave pubblica del database sono in `.env.production`

## Come si usa la sera del torneo

1. **Nuovo torneo**: i valori arrivano dalla configurazione generale; giornata e stagione
   sono proposte da sole.
2. **Giocatori**: iscrivi i presenti e assegna a ciascuno il tavolo con i pulsanti T1, T2…
   (oppure usa il sorteggio casuale). Chi si iscrive a torneo iniziato è segnato come
   ritardatario.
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
