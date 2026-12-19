/* ============================================================
   AVVISO VISITE — un solo file per tutte le pagine.
   Conta solo le PERSONE: la visita parte quando qualcuno scorre, tocca, muove il mouse o usa la tastiera
   (oppure resta 20 secondi con la pagina davanti). I programmi che aprono la pagina e basta non contano.
   Manda a /api/visita (funzione del sito, api/visita.js) solo: pagina, sito di provenienza, «da» del QR/volantino,
   se arriva da un'altra pagina del sito, se ha provato il sito o chiesto il report, quanti secondi resta e fin dove scende nella pagina.
   Niente cookie, niente identificativi salvati sul dispositivo (solo la provenienza, per la scheda aperta).
   Sui dispositivi di Manuel non parte: basta aprire una volta futureai.it/?sono-io=1 (?sono-io=0 per riattivarlo).
   ============================================================ */
(function () {
  try {
    var io = new URLSearchParams(location.search).get('sono-io');
    if (io === '1') localStorage.setItem('futureai-io', '1');
    if (io === '0') localStorage.removeItem('futureai-io');
    if (localStorage.getItem('futureai-io') === '1') return;
  } catch (e) {}
  if (navigator.webdriver || /bot|crawl|spider|preview|headless|lighthouse|pagespeed/i.test(navigator.userAgent)) return;

  var ref = '', interna = false;
  try { if (document.referrer) { var h = new URL(document.referrer).hostname.replace(/^www\./, ''); interna = h === location.hostname.replace(/^www\./, ''); ref = interna ? '' : h; } } catch (e) {}
  var q = new URLSearchParams(location.search);
  /* «da» (QR, volantino, gioco…) si ricorda finché la scheda resta aperta, così anche le pagine dopo e il modulo del report sanno da dove è arrivata */
  var da = (q.get('da') || q.get('utm_source') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
  try { if (da) sessionStorage.setItem('futureai-da', da); else da = sessionStorage.getItem('futureai-da') || ''; } catch (e) {}
  var base = { p: location.pathname.slice(0, 80), r: ref.slice(0, 80), da: da, interna: interna };

  var inizio = Date.now(), persona = false, finito = false;
  var visibile = 0, dal = document.hidden ? 0 : Date.now(), scesa = 0, soglie = [60, 120, 300];

  function manda(t, extra) {
    var o = { t: t }, k;
    for (k in base) o[k] = base[k];
    for (k in extra || {}) o[k] = extra[k];
    var dati = JSON.stringify(o);
    try {
      if (navigator.sendBeacon) navigator.sendBeacon('/api/visita', new Blob([dati], { type: 'application/json' }));
      else fetch('/api/visita', { method: 'POST', body: dati, keepalive: true, headers: { 'Content-Type': 'application/json' } });
    } catch (e) {}
  }
  function secondi() { return Math.round((visibile + (dal ? Date.now() - dal : 0)) / 1000); }
  function misuraScroll() {
    var alta = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
    if (alta > 0) scesa = Math.max(scesa, Math.min(100, Math.round((window.scrollY + window.innerHeight) / alta * 100)));
  }
  function eccoUnaPersona() {
    if (persona || document.hidden) return;
    persona = true;
    misuraScroll();
    manda('vista');
  }
  /* un passaggio importante (ha provato il sito, ha chiesto il report): finisce nella visita come una pagina. Mai cosa ha scritto. */
  window.futureaiPasso = function (nome) { if (!persona) { persona = true; misuraScroll(); manda('vista'); } setTimeout(function () { manda('vista', { p: nome }); }, 400); };
  /* un gesto vero (non simulato) dopo almeno un secondo e mezzo sulla pagina */
  function gesto(ev) {
    if (ev && ev.isTrusted === false) return;
    misuraScroll();
    if (!persona && Date.now() - inizio > 1500) eccoUnaPersona();
  }
  ['scroll', 'wheel', 'pointermove', 'pointerdown', 'touchstart', 'keydown'].forEach(function (n) {
    window.addEventListener(n, gesto, { passive: true });
  });
  /* chi legge senza toccare niente: 20 secondi con la pagina davanti e la finestra attiva */
  setInterval(function () {
    if (finito || document.hidden) return;
    if (!persona && secondi() >= 20 && document.hasFocus && document.hasFocus()) eccoUnaPersona();
    if (persona && soglie.length && secondi() >= soglie[0]) { soglie.shift(); manda('tempo', { s: secondi(), sc: scesa }); }
  }, 5000);

  function fine() {
    if (persona) manda('tempo', { s: secondi(), sc: scesa });
    else if (!finito && secondi() >= 3) manda('scartata');
    finito = true;
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (dal) visibile += Date.now() - dal; dal = 0; if (persona) manda('tempo', { s: secondi(), sc: scesa }); }
    else { dal = Date.now(); finito = false; }
  });
  window.addEventListener('pagehide', fine);
})();
