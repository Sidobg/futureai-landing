/* POST /api/visita  →  la visita mandata da visita.js passa a stAIsereno (gestionale di Manuel).
   Qui si aggiungono solo città e paese APPROSSIMATIVI che Vercel ricava dall'indirizzo IP.
   L'indirizzo IP va a stAIsereno solo per riconoscere le pagine della stessa visita: lì diventa un codice cifrato
   che cambia ogni giorno e l'IP non viene salvato da nessuna parte. */
const DESTINO = "https://staisereno-ten.vercel.app/api/sito-visita";
const leggi = v => { try { return decodeURIComponent(String(v || "")).slice(0, 60); } catch (e) { return ""; } };

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  let b = req.body;
  if (Buffer.isBuffer(b)) b = b.toString("utf8");
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  const h = req.headers;
  const ip = String(h["x-real-ip"] || String(h["x-forwarded-for"] || "").split(",")[0] || "").trim().slice(0, 60);
  const corpo = { ...(b || {}), ip, citta: leggi(h["x-vercel-ip-city"]), paese: leggi(h["x-vercel-ip-country"]) };
  try {
    await fetch(DESTINO, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": String(h["user-agent"] || "").slice(0, 300), "Accept-Language": String(h["accept-language"] || "").slice(0, 100) }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(5000) });
  } catch (e) { console.error("[visita]", e.message); }
  res.status(204).end();
};
