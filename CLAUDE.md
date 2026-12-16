# Sito futureai.it

<!-- REGOLE COMUNI FUTURE AI — INIZIO (blocco copiato in automatico da _azienda/regole-progetti: non modificarlo qui, cambia il file originale) -->
## Regole comuni FUTURE AI

Questo progetto è di **FUTURE AI di Sidoni Manuel** (Rovetta, BG — info@futureai.it). Chi ti scrive è Manuel, spesso dal telefono mentre è fuori.

**Come parlare**
- Sempre in italiano, tono diretto e semplice, senza gergo tecnico.
- Spiega cosa hai trovato e cosa hai cambiato in poche righe, come lo diresti a un artigiano.
- Se hai provato solo con dati finti o in anteprima, dillo chiaro: «provato in anteprima», non «fatto».

**Pubblicare (la regola più importante)**
- Un push su `main` va **in produzione**: il sito o l'app cambia subito per i clienti veri.
- Lavora sempre su un **ramo a parte**. Vercel crea da solo il link di anteprima del ramo: dallo a Manuel perché lo provi.
- **Mai push o merge su `main` senza un ok esplicito di Manuel** in questa conversazione («ok, unisci», «pubblica»).
- Mai `vercel deploy` dal terminale: il progetto pubblica da solo da GitHub, un deploy per commit.
- Più correzioni sullo stesso progetto: raggruppale in un'unica pubblicazione, se Manuel non dice diversamente.

**Sicurezza e dati**
- Non leggere, non stampare e non modificare file `.env` o credenziali; non chiedere password o token.
- Non cancellare dati e non lanciare modifiche al database. Se serve una modifica al database (tabelle, colonne, policy), scrivi l'SQL in un file e spiegalo a Manuel: la lancia lui a mano.
- Su Supabase la sicurezza a livello di riga (RLS) resta sempre attiva. Ricorda che Supabase restituisce al massimo 1000 righe per lettura: se servono tutte, pagina.
- Non cambiare il sistema di invio delle email (mittente, servizio) senza chiedere.

**Cose che non si tolgono mai**
- La **firma FUTURE AI** nel piè di pagina.
- Il **simbolo del sito** (favicon) del cliente: mai rimettere il triangolo di Vercel o di Next.
- Il **banner dei cookie** con consenso e le pagine privacy/cookie, se ci sono.
- Il file **`/llms.txt`**, se c'è: aggiornalo quando cambiano servizi, orari, prezzi o contatti.

**Prima di dire che è fatto**
- Verifica che la build passi e prova la parte che hai toccato, anche da telefono (schermo stretto).
- Controlla di non aver rotto altro nella stessa pagina.

**Tieni aggiornate le note qui sotto**
- Se cambi qualcosa di importante (dove stanno le cose, come funziona una parte, una trappola scoperta), aggiorna la sezione «Note del progetto» **nello stesso commit**.
- Scrivi solo cose utili alla prossima persona che ci lavora, in breve.
<!-- REGOLE COMUNI FUTURE AI — FINE -->

## Note del progetto
- Sito aziendale di FUTURE AI (https://www.futureai.it). ⚠️ **Repo PUBBLICO**: non scrivere qui niente di riservato.
- Pubblica su due progetti Vercel (`futureai`, quello vero, e `futureai-landing`): ogni push li ricostruisce entrambi.
- Dal rifacimento di dicembre 2026 (nero e arancione) ogni pagina è un `index.html` statico che contiene il suo stile e il suo codice; niente build nel repo. Pagine: `/`, `/siti-web/`, `/app/`, `/intelligenza-artificiale/`, `/giochi/`, `/lavori/`, `/report-gratuito/` (+ `esempio/`, ditta inventata, noindex), `/contatti/`, `/privacy/`.
- ⚠️ Le pagine si **generano** dai sorgenti sul Mac di Manuel (cartella di lavoro «anteprima-hero-sito/sorgenti-9»: prima `unisci13.py` e `pagine/pagine.py`, poi `monta_sito.py`). Se correggi a mano una pagina qui (per esempio dal telefono), riporta la stessa modifica nei sorgenti, altrimenti al prossimo montaggio si perde. Barra, menu e piè di pagina sono ripetuti in tutte le pagine.
- File pesanti (video, fotogrammi, audio) **accanto come file separati** in `/img/` e `/voci/`, mai in base64. I fotogrammi della pagina Siti web sono in `/img/siti/b3`, `/img/siti/c3` e, per il telefono, `/img/m/b3`, `/img/m/c3`.
- Moduli: contatti (home e `/contatti/`) e «lascia la tua email» nel piè di pagina passano da EmailJS (`spedisci()`, libreria in `/vendor/email.min.js` caricata solo all'invio); il report va a `/api/report`, girato da Vercel al gestionale stAIsereno. Anti-spam a tempo, niente campi nascosti.
- Privacy: informativa in `/privacy/`; il riquadro cookie è di AICOOKIE (script in fondo alle pagine, colori ritoccati con `.fai-ck`); Vercel Analytics parte solo dopo «Accetto» (`avviaStatistiche`). Font in `/fonts/`, librerie in `/vendor/`. Ogni servizio nuovo va aggiunto alla tabella destinatari dell'informativa.
- Lavori: elenco fisso dentro `/lavori/`, più quelli aggiunti da stAIsereno (`api/sito-lavori`), che entrano dopo i primi quattro. Alcune schede restano fuori per scelta di Manuel: il filtro è nella chiamata in fondo alla pagina.
- Contenuti generati con IA (video hamburger e città, voci della telefonata, grafica del gioco): dichiarati nel piè di pagina e in `/privacy/`. Se ne aggiungi, aggiorna entrambi.
- Vecchie pagine `/prenotazioni/`, `/consulente-ai/`, `/automazioni/`, `/chiamate-ai/`: in `vercel.json` portano alla sezione giusta di `/intelligenza-artificiale/`. I loro file, con i video e gli script del vecchio sito (`assistente.js`, `musica.js`, `whatsapp.js`, `report-popup.js`, `stile.css`, `intro-*`, `burger-*`, `clip-*`), sono ancora nel repo ma le pagine nuove non li usano.
- Il gioco sta in `/gioco/`. Esiste anche `/llms.txt`: aggiornalo se cambiano servizi o contatti.
- Visite: `visita.js` (in tutte le pagine) conta solo le persone (gesto vero o 20 s) e manda a `api/visita.js`, che aggiunge città/paese di Vercel e passa tutto al gestionale stAIsereno. Niente cookie: se cambia cosa si raccoglie, aggiorna la riga «Guardi le pagine» in /privacy/.
- Provenienza «da» (es. `?da=gioco` dai link del gioco di Clusone, `?da=volantino`): `visita.js` la ricorda in sessionStorage (`futureai-da`) per la scheda aperta; la usa il modulo del report, così la richiesta risulta «gioco» in stAIsereno.
