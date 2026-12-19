/* POST /api/prova-sito {sito}  →  controllo veloce e VERO di un sito, per la casella in apertura di futureai.it.
   Apre la pagina come farebbe un telefono e misura quattro cose: velocità, telefono, Google, IA. Nessun servizio a pagamento, niente salvato.
   Sicurezza: solo siti pubblici (http/https sulle porte normali), l'indirizzo si controlla al momento del collegamento e a ogni rimando,
   così nessuno può usarlo per guardare dentro reti private. Peso e tempo hanno un tetto. */
const http = require("http"), https = require("https"), dns = require("dns"), net = require("net"), zlib = require("zlib");

const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 FutureAI-ProvaSito/1.0 (+https://www.futureai.it)";
const TETTO = 11000, MASSIMO = 3e6;

/* ---------- rete ---------- */
const VIETATI = new net.BlockList();
[["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3]].forEach(([a, n]) => VIETATI.addSubnet(a, n, "ipv4"));
const PUBBLICI6 = new net.BlockList(); PUBBLICI6.addSubnet("2000::", 3, "ipv6");
[["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]].forEach(([a, n]) => VIETATI.addSubnet(a, n, "ipv6"));
const ipBuono = (ip, f) => f === 6 ? PUBBLICI6.check(ip, "ipv6") && !VIETATI.check(ip, "ipv6") : !VIETATI.check(ip, "ipv4");
const errore = (tipo) => Object.assign(new Error(tipo), { tipo });

function cerca(nome, opz, fatto) {
  dns.lookup(nome, { all: true, family: opz.family || 0 }, (e, l) => {
    if (e) return fatto(e);
    if (!l.length || l.some(x => !ipBuono(x.address, x.family))) return fatto(errore("vietato"));
    const ord = [...l].sort((a, b) => a.family - b.family);
    opz.all ? fatto(null, ord) : fatto(null, ord[0].address, ord[0].family);
  });
}
function sicuro(u) {
  if (!/^https?:$/.test(u.protocol) || (u.port && !["80", "443"].includes(u.port)) || u.username || u.password) throw errore("vietato");
  const h = u.hostname.replace(/^\[|\]$/g, ""), f = net.isIP(h);
  if (f && !ipBuono(h, f)) throw errore("vietato");
  if (!f && (!h.includes(".") || /\.(local|internal|localhost|test|home|lan|arpa)\.?$/i.test(h))) throw errore("vietato");
}
/* una richiesta. corpo=false: si legge solo l'intestazione e si chiude */
function una(u, { corpo = true, fine, max = MASSIMO, accetta = "*/*" }) {
  return new Promise((si, no) => {
    try { sicuro(u); } catch (e) { return no(e); }
    const t0 = Date.now(), resta = Math.max(200, fine - t0);
    const r = (u.protocol === "https:" ? https : http).request(u, { method: "GET", lookup: cerca, agent: false, headers: { "User-Agent": UA, Accept: accetta, "Accept-Language": "it-IT,it;q=0.9", "Accept-Encoding": "gzip, br" } }, x => {
      const ms = Date.now() - t0, pezzi = []; let byte = 0;
      const chiudi = () => { clearTimeout(tm); const h = x.headers; let d = Buffer.concat(pezzi);
        const opz = { maxOutputLength: 12e6, finishFlush: zlib.constants.Z_SYNC_FLUSH };
        try { if (/br/.test(h["content-encoding"] || "")) d = zlib.brotliDecompressSync(d, { maxOutputLength: 12e6 }); else if (/gzip/.test(h["content-encoding"] || "")) d = zlib.gunzipSync(d, opz); } catch (e) { d = Buffer.alloc(0); }
        si({ stato: x.statusCode, h, ms, byte: Number(h["content-length"]) || byte, testo: corpo ? d : null, tutto: Date.now() - t0 }); r.destroy(); };
      if ((!corpo && Number(x.headers["content-length"])) || (x.statusCode >= 300 && x.statusCode < 400)) return chiudi();
      x.on("data", c => { byte += c.length; if (corpo) pezzi.push(c); if (byte > max) chiudi(); });
      x.on("end", chiudi); x.on("error", no);
    });
    const tm = setTimeout(() => r.destroy(errore("lento")), resta);
    r.on("error", e => { clearTimeout(tm); no(e); }); r.end();
  });
}
async function segui(u, opz) {
  for (let n = 0; n < 6; n++) {
    const r = await una(u, opz);
    if (r.stato >= 300 && r.stato < 400 && r.h.location) { u = new URL(r.h.location, u); continue; }
    return { ...r, url: u };
  }
  throw errore("giri");
}

/* ---------- lettura della pagina ---------- */
const attr = (tag, n) => { const m = tag.match(new RegExp("(?:^|[\\s\"'])" + n + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i")); return m ? (m[1] ?? m[2] ?? m[3] ?? "") : null; };
const tags = (h, n) => h.match(new RegExp("<" + n + "\\b(?:\"[^\"]*\"|'[^']*'|[^>\"'])*>", "gi")) || [];
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", agrave: "à", egrave: "è", eacute: "é", igrave: "ì", ograve: "ò", ugrave: "ù", rsquo: "’", lsquo: "‘", ndash: "–", mdash: "—", hellip: "…" };
const pulisci = t => String(t || "").replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => { const c = parseInt(n, x ? 16 : 10); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : " "; }).replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? " ").replace(/\s+/g, " ").trim();
const meta = (h, n) => { const t = tags(h, "meta").find(x => (attr(x, "name") || attr(x, "property") || "").toLowerCase() === n); return t ? pulisci(attr(t, "content")) : ""; };
const secondi = ms => (ms / 1000).toLocaleString("it-IT", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const mega = b => b >= 1e6 ? (b / 1e6).toLocaleString("it-IT", { maximumFractionDigits: 1 }) + " MB" : Math.max(1, Math.round(b / 1e3)) + " KB";

/* robots.txt: il gruppo di quel robot (o quello di tutti) gli chiude l'intero sito? */
function chiuso(robots, nome) {
  const gruppi = []; let g = null, regole = true;
  for (const r of robots.split(/\r?\n/)) {
    const m = r.replace(/#.*/, "").match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i); if (!m) continue;
    const k = m[1].toLowerCase();
    if (k === "user-agent") { if (regole) { g = { chi: [], no: false, si: false }; gruppi.push(g); regole = false; } g.chi.push(m[2].toLowerCase()); }
    else if (g && (k === "allow" || k === "disallow")) { regole = true; if (/^\/\*?$/.test(m[2])) g[k === "allow" ? "si" : "no"] = true; }
  }
  const suoi = gruppi.filter(x => x.chi.includes(nome.toLowerCase())), usa = suoi.length ? suoi : gruppi.filter(x => x.chi.includes("*"));
  return usa.some(x => x.no) && !usa.some(x => x.si);
}

const SOCIAL = /(^|\.)(facebook|instagram|tiktok|linkedin|youtube|linktr|wa|google|goo|maps|x|twitter)\.(com|ee|me|gl|it|app)$/i;
function indirizzo(v) {
  let s = String(v || "").trim().replace(/\s+/g, "").slice(0, 200);
  if (!s || /@/.test(s)) throw errore("scritto-male");
  if (!/^https?:\/\//i.test(s)) { if (/^[a-z]+:/i.test(s) && !/^[^:]+\.[^:]+:/.test(s)) throw errore("scritto-male"); s = "https://" + s; }
  let u; try { u = new URL(s); } catch (e) { throw errore("scritto-male"); }
  if (!/^([a-z0-9-]+\.)+[a-z0-9-]{2,}$/i.test(u.hostname)) throw errore("scritto-male");
  if (SOCIAL.test(u.hostname)) throw errore("social");
  return { u, detto: /^http:\/\//i.test(String(v).trim()) };
}

async function controlla(v) {
  const fine = Date.now() + TETTO, opz = { fine, accetta: "text/html,*/*;q=0.8" };
  const { u } = indirizzo(v); let p;
  /* https, poi http, poi con www: come fa un browser quando si scrive solo il nome */
  const alt = [u, new URL(u.href.replace(/^https:/, "http:"))]; if (!/^www\./i.test(u.hostname) && u.hostname.split(".").length === 2) alt.splice(1, 0, new URL(u.href.replace("://", "://www.")));
  let ultimo;
  for (const a of alt) { try { p = await segui(a, { ...opz, fine: Math.min(fine, Date.now() + 7000) }); break; } catch (e) { ultimo = e; if (e.tipo === "vietato" || Date.now() > fine - 1500) break; } }
  if (!p) throw ultimo && ultimo.tipo ? ultimo : errore("non-apre");
  if (SOCIAL.test(p.url.hostname)) throw errore("social");
  const html = p.testo.toString(/charset=["']?iso-8859-1/i.test((p.h["content-type"] || "") + p.testo.subarray(0, 2000).toString("latin1")) ? "latin1" : "utf8").slice(0, 1.5e6);
  if ([202, 401, 403, 429, 503].includes(p.stato) || /<title>\s*(just a moment|attention required|un momento)/i.test(html) || (html.length < 60000 && /awswaf|captcha-delivery|_incapsula_|cf-chl|px-captcha/i.test(html))) throw errore("chiuso");
  if (p.stato >= 400 || !/<(html|body|head|title)\b/i.test(html)) throw errore("non-apre");

  const testa = html.replace(/<!--[\s\S]*?-->/g, ""), vivo = testa.replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1\s*>/gi, " ");
  const testo = pulisci(vivo.replace(/<[^>]+>/g, " ")), base = p.url, orig = base.origin;
  const assoluto = s => { try { const x = new URL(pulisci(s), base); return /^https?:$/.test(x.protocol) ? x.href : null; } catch (e) { return null; } };

  /* i file che il telefono deve scaricare subito (niente immagini «pigre», niente video) */
  const img = tags(vivo, "img"), file = new Set();
  tags(testa, "script").forEach(t => { const s = attr(t, "src"); s && file.add(assoluto(s)); });
  tags(testa, "link").forEach(t => { if (/stylesheet/i.test(attr(t, "rel") || "")) file.add(assoluto(attr(t, "href") || "")); });
  img.forEach(t => { const s = attr(t, "src"); if (s && !/^data:/i.test(s) && !/lazy/i.test(attr(t, "loading") || "")) file.add(assoluto(s)); });
  file.delete(null); const tutti = [...file], lista = tutti.slice(0, 45); let peso = p.byte, letti = 0;
  const stop = Math.min(fine, Date.now() + 5000), coda = [...lista];
  const giro = async () => { while (coda.length && Date.now() < stop - 250) { const x = coda.shift(); try { const r = await segui(new URL(x), { corpo: false, fine: stop, max: 8e6 }); if (r.stato < 400) { peso += r.byte; letti++; } } catch (e) {} } };
  const piccolo = async (per) => { try { const r = await segui(new URL(per, orig), { fine: stop, max: 3e5 }); return r.stato === 200 && !/<html/i.test(r.testo.subarray(0, 600).toString()) ? r.testo.toString("utf8") : ""; } catch (e) { return ""; } };
  const [robots, mappa, llms] = await Promise.all([piccolo("/robots.txt"), piccolo("/sitemap.xml"), piccolo("/llms.txt"), ...Array.from({ length: 10 }, giro)]);

  const titolo = pulisci((testa.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]), descr = meta(testa, "description"), vp = meta(testa, "viewport");
  const h1 = tags(vivo, "h1").length, sicura = base.protocol === "https:", nascosto = /noindex/i.test(meta(testa, "robots") + (p.h["x-robots-tag"] || ""));
  const tocca = /href\s*=\s*["']?\s*(tel:|https?:\/\/(wa\.me|api\.whatsapp|www\.whatsapp)|whatsapp:)/i.test(vivo), moderne = !img.length || /\.(webp|avif)|srcset\s*=|\/_next\/image/i.test(vivo);
  const dati = /application\/ld\+json/i.test(testa) || /itemtype\s*=\s*["']?https?:\/\/schema\.org/i.test(testa), lingua = attr((tags(testa, "html")[0] || ""), "lang");
  const negate = [["OAI-SearchBot", "ChatGPT"], ["Claude-SearchBot", "Claude"], ["PerplexityBot", "Perplexity"]].filter(([b]) => robots && chiuso(robots, b)).map(x => x[1]), porte = [...new Set(negate)];

  const aree = { veloce: { nome: "Velocità", v: 0 }, telefono: { nome: "Dal telefono", v: 0 }, google: { nome: "Su Google", v: 0 }, ia: { nome: "Per le IA", v: 0 } };
  const cose = [];
  /* ogni prova: area, punti presi, punti possibili, cosa dire se mancano punti */
  const prova = (a, presi, su, t, d) => { aree[a].v += presi; if (presi < su) cose.push({ area: aree[a].nome, persi: su - presi, t, d }); };

  const ms = p.ms, risp = ms < 800 ? 40 : ms < 1500 ? 28 : ms < 2500 ? 14 : 0;
  prova("veloce", risp, 40, `Il sito ci mette ${secondi(ms)} secondi a rispondere`, "È il tempo prima che compaia qualsiasi cosa. Quando resta sotto il secondo, chi ti apre quasi non se ne accorge.");
  const pesoV = peso < 1e6 ? 45 : peso < 2e6 ? 36 : peso < 4e6 ? 20 : peso < 8e6 ? 8 : 0;
  prova("veloce", pesoV, 45, `La prima pagina pesa ${letti < tutti.length ? "almeno " : ""}${mega(peso)}`, "Con poco campo si fa aspettare. Di solito bastano immagini preparate meglio per dimezzarla.");
  prova("veloce", tutti.length < 30 ? 15 : tutti.length < 60 ? 9 : 2, 15, `Per aprirsi scarica ${tutti.length} file`, "Più pezzi ci sono, più il telefono aspetta. Molti di solito non servono più.");

  prova("telefono", /width\s*=\s*device-width/i.test(vp) || /initial-scale\s*=\s*1/i.test(vp) ? 50 : 0, 50, "Non è preparato per il telefono", "La pagina si vede rimpicciolita, come al computer. È da lì che la apre la maggior parte delle persone.");
  prova("telefono", tocca ? 30 : 0, 30, "Non ho trovato un tasto per chiamarti", "In prima pagina manca un numero o un WhatsApp che parte con un tocco: chi è pronto a chiamare deve cercarselo.");
  prova("telefono", moderne ? 12 : 0, 12, "Le immagini sono uguali per tutti gli schermi", "Il telefono scarica foto pensate per il computer. Con i formati nuovi si vedono bene e pesano meno.");
  prova("telefono", /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(vp) ? 0 : 8, 8, "Non si può ingrandire con le dita", "Chi ci vede poco non riesce a leggere le scritte più piccole.");

  if (nascosto) { aree.google.v = 0; cose.push({ area: "Su Google", persi: 100, t: "Il sito chiede a Google di non mostrarlo", d: "C’è un’istruzione che lo tiene fuori dai risultati. Spesso resta lì per sbaglio da quando il sito era in costruzione." }); }
  else {
    prova("google", sicura ? 20 : 0, 20, "Il browser lo segna come «non sicuro»", "Manca il lucchetto (https). È una delle prime cose che si notano, e si sistema in fretta.");
    prova("google", !titolo ? 0 : titolo.length >= 15 && titolo.length <= 70 ? 25 : 14, 25, !titolo ? "Manca il titolo per Google" : titolo.length < 15 ? "Il titolo per Google dice poco" : "Il titolo per Google è troppo lungo", titolo ? `Oggi è «${titolo.slice(0, 70)}${titolo.length > 70 ? "…" : ""}». Dovrebbe dire cosa fai e dove, in una riga.` : "È la riga blu che si legge nei risultati: dovrebbe dire cosa fai e dove.");
    prova("google", !descr ? 0 : descr.length >= 50 && descr.length <= 180 ? 25 : 15, 25, !descr ? "Manca la descrizione per Google" : "La descrizione per Google è da rivedere", !descr ? "Sotto il tuo nome Google mette un pezzo di testo scelto da lui. Due righe scritte bene invogliano di più." : `È di ${descr.length} caratteri: per leggersi intera ne servono fra 50 e 180.`);
    prova("google", h1 ? 18 : 0, 18, "Manca il titolo principale della pagina", "Google non trova la frase che dice di cosa parla la pagina.");
    prova("google", /<(urlset|sitemapindex)/i.test(mappa) || /^\s*sitemap\s*:/im.test(robots) ? 12 : 0, 12, "Manca la mappa del sito", "È l’elenco delle pagine che aiuta Google a trovarle tutte.");
  }

  const parole = testo.length;
  prova("ia", parole >= 1200 ? 40 : parole >= 400 ? 24 : parole >= 120 ? 8 : 0, 40, parole < 400 ? "Le IA trovano pochissimo testo da leggere" : "C’è poco testo che racconti cosa fai", "ChatGPT e gli altri leggono le parole, non le immagini e le animazioni. Quello che non c’è scritto, per loro non esiste.");
  prova("ia", porte.length ? 0 : 25, 25, `La porta è chiusa a ${porte.slice(0, 3).join(", ")}`, "Nelle impostazioni del sito c’è un’istruzione che chiede di non entrare a chi cerca per loro conto. Così è difficile che ti consiglino.");
  prova("ia", dati ? 25 : 0, 25, "Le IA devono indovinare chi sei", "Manca la scheda nascosta con nome, indirizzo, orari e servizi: serve a non farle sbagliare quando parlano di te.");
  prova("ia", llms ? 5 : 0, 5, "Manca la pagina scritta apposta per le IA", "Un riassunto della tua attività preparato per loro. Ce l’hanno ancora in pochi.");
  prova("ia", lingua ? 5 : 0, 5, "La pagina non dice in che lingua è scritta", "Un dettaglio, ma aiuta traduttori e assistenti.");

  const voti = Object.values(aree).map(a => ({ nome: a.nome, voto: Math.round(a.v) }));
  cose.sort((a, b) => b.persi - a.persi);
  return { ok: true, sito: base.hostname.replace(/^www\./, ""), voto: Math.round(voti.reduce((t, a) => t + a.voto, 0) / voti.length), voti, cose: cose.slice(0, 3).map(({ area, t, d }) => ({ area, t, d })), altre: Math.max(0, cose.length - 3), misure: { risposta: secondi(ms), peso: mega(peso), file: tutti.length } };
}

const MESSAGGI = {
  "scritto-male": "Controlla l’indirizzo, per esempio fornorossi.it",
  social: "Questa è una pagina social. Scrivi l’indirizzo del sito, oppure tocca «Non ho un sito».",
  vietato: "Questo indirizzo non lo posso controllare. Prova con quello del tuo sito.",
  "non-apre": "Non sono riuscito ad aprirlo. Controlla com’è scritto e riprova.",
  giri: "Il sito rimanda da una pagina all’altra senza fermarsi. Questo lo guardo io a mano.",
  lento: "Il sito non ha risposto in tempo. Riprova, oppure lo guardo io a mano.",
  chiuso: "Il sito non si lascia controllare da un programma. Lo guardo io a mano.",
};
/* freno: 12 prove ogni 10 minuti a persona, e la stessa pagina non si ricontrolla per 10 minuti */
const usi = new Map(), memoria = new Map(), DIECI = 6e5;

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ errore: "Usa POST" });
  let b = req.body; if (Buffer.isBuffer(b)) b = b.toString("utf8"); if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  const ora = Date.now(), ip = String(req.headers["x-real-ip"] || String(req.headers["x-forwarded-for"] || "").split(",")[0] || "qui").trim();
  for (const [k, x] of memoria) if (ora - x.t > DIECI) memoria.delete(k);
  for (const [k, x] of usi) if (ora - x[x.length - 1] > DIECI) usi.delete(k);
  if (usi.size > 5000) usi.clear(); if (memoria.size > 300) memoria.clear();
  const miei = (usi.get(ip) || []).filter(t => ora - t < DIECI);
  if (miei.length >= 12) return res.status(429).json({ tipo: "troppe", errore: "Hai fatto tante prove di fila: aspetta qualche minuto." });
  miei.push(ora); usi.set(ip, miei);
  const chiave = String((b && b.sito) || "").trim().toLowerCase().slice(0, 200), m = memoria.get(chiave);
  if (m && ora - m.t < DIECI) return res.status(200).json(m.r);
  try { const r = await controlla(b && b.sito); memoria.set(chiave, { t: ora, r }); return res.status(200).json(r); }
  catch (e) {
    const tipo = e.tipo || "non-apre"; if (!e.tipo) console.error("[prova-sito]", String(e.message).slice(0, 120));
    return res.status(422).json({ tipo, errore: MESSAGGI[tipo] || MESSAGGI["non-apre"], amano: ["giri", "lento", "chiuso"].includes(tipo) });
  }
};
module.exports.controlla = controlla;
