(() => {
"use strict";
const $ = s => document.querySelector(s);
const { open, readMedia, droppedFiles, createStats, omits, safeCode, limits, normAEP, hex, asBytes, pause, newModel } = globalThis.LanterneBackup;

/* ---------- langue ---------- */
let LANG = window.LANTERNE.initial; // voir lang.js
const PAGE_LANG = document.documentElement.lang;
const SW_URL = new URL("../sw.js", document.currentScript.src).href;
const TX = {
  fr: { you:"Vous", unknown:"Contact inconnu", group:"Groupe", notes:"Note à soi", search:"Rechercher…", msgs:"messages", chats:"conversations",
    sample:"Exemple", sampleSum:"Données d'exemple : ouvrez votre sauvegarde pour voir les vôtres.", backupOf:"Sauvegarde du", none:"Aucun message.",
    pick:"Choisissez une conversation.", deleted:"Ce message a été supprimé.", viewonce:"Média à vue unique", payment:"Paiement", gift:"Badge cadeau",
    poll:"Sondage", contact:"Contact partagé", story:"Réponse à une story", sticker:"Autocollant", call:"Appel", gcall:"Appel de groupe",
    gchange:"Le groupe a été modifié", timer:"Le minuteur des messages éphémères a changé", profile:"a changé de nom", session:"Changement de session ou de numéro",
    event:"Événement", attach:"Pièce jointe", more:"Messages précédents", next:"Messages suivants", copied:"Conversation copiée.", copyFail:"Copie refusée : le texte est sélectionné, faites Ctrl+C.",
    needFiles:"Choisissez un dossier ou les fichiers main et metadata.", needKey:"La clé doit faire 64 caractères.", badKey:"Clé incorrecte pour cette sauvegarde (signature HMAC invalide).",
    fs:"Cette sauvegarde utilise la confidentialité persistante (sauvegarde distante) et ne peut pas être ouverte hors ligne.", noSnap:"Aucun sous-dossier contenant main et metadata n'a été trouvé.",
    done:"Sauvegarde déchiffrée.", working:"Déchiffrement en cours…", found:"Sauvegarde trouvée :", media:"fichiers médias indexés", derive:"Clés dérivées (HKDF-SHA256)",
    bid:"Identifiant de sauvegarde déchiffré (AES-256-CTR)", mac:"Intégrité vérifiée (HMAC-SHA256)", gz:"Décompressé :", frames:"trames lues", jsonl:"Export en clair main.jsonl détecté (lecture expérimentale)",
    oldfmt:"Ce fichier .backup est l'ancien format Android (30 chiffres) : utilisez signalbackup-tools.", mediaMissing:"média absent du dossier files", mediaFail:"média illisible",
    longtext:"(texte long dans un fichier joint)", diagOk:"Diagnostic copié : aucune clé, aucun nom et aucun message dedans.", exporting:"Export en cours…", exportOk:"Conversation exportée. Ce fichier n'est pas chiffré : rangez-le en lieu sûr.", exportBig:"Cette conversation est volumineuse : l'export peut échouer si la mémoire manque.", exportFail:"L'export a échoué (mémoire insuffisante ?).", emptyBackup:"Sauvegarde déchiffrée, mais elle ne contient aucun message.", noCrypto:"Votre navigateur ne prend pas en charge WebCrypto ou DecompressionStream. Utilisez une version récente de Chrome, Firefox, Edge ou Safari." },
  en: { you:"You", unknown:"Unknown contact", group:"Group", notes:"Note to self", search:"Search…", msgs:"messages", chats:"chats",
    sample:"Example", sampleSum:"Example data: open your backup to see your own.", backupOf:"Backup from", none:"No messages.",
    pick:"Pick a chat.", deleted:"This message was deleted.", viewonce:"View-once media", payment:"Payment", gift:"Gift badge",
    poll:"Poll", contact:"Shared contact", story:"Story reply", sticker:"Sticker", call:"Call", gcall:"Group call",
    gchange:"The group was changed", timer:"Disappearing message timer changed", profile:"changed their name", session:"Session or number change",
    event:"Event", attach:"Attachment", more:"Earlier messages", next:"Later messages", copied:"Chat copied.", copyFail:"Copy refused: the text is selected, press Ctrl+C.",
    needFiles:"Choose a folder or the main and metadata files.", needKey:"The key must be 64 characters.", badKey:"Wrong key for this backup (invalid HMAC signature).",
    fs:"This backup uses forward secrecy (remote backup) and can't be opened offline.", noSnap:"No subfolder containing main and metadata was found.",
    done:"Backup decrypted.", working:"Decrypting…", found:"Backup found:", media:"media files indexed", derive:"Keys derived (HKDF-SHA256)",
    bid:"Backup ID decrypted (AES-256-CTR)", mac:"Integrity verified (HMAC-SHA256)", gz:"Decompressed:", frames:"frames read", jsonl:"Plaintext main.jsonl export detected (experimental)",
    oldfmt:"This .backup file is the old Android format (30 digits): use signalbackup-tools.", mediaMissing:"media missing from files folder", mediaFail:"unreadable media",
    longtext:"(long text in an attached file)", diagOk:"Diagnostic copied: no key, names or messages in it.", exporting:"Exporting…", exportOk:"Chat exported. This file is not encrypted: keep it somewhere safe.", exportBig:"This chat is large: the export may fail if memory runs out.", exportFail:"Export failed (out of memory?).", emptyBackup:"Backup decrypted, but it contains no messages.", noCrypto:"Your browser lacks WebCrypto or DecompressionStream. Use a recent Chrome, Firefox, Edge or Safari." }
};
const T = k => (TX[LANG] && TX[LANG][k]) || TX.fr[k] || k;
function setLang(l) {
  LANG = l; document.documentElement.setAttribute("data-l", l); document.documentElement.lang = l;
  $("#lang-fr").setAttribute("aria-pressed", l === "fr"); $("#lang-en").setAttribute("aria-pressed", l === "en");
  $("#q").placeholder = T("search");
  $("#q").setAttribute("aria-label", T("search"));
  if (MODEL) renderAll();
  if (files.length) $("#picked").textContent = T("selected")(files.length);
}
function pickLang(l) {
  const saved = window.LANTERNE.choose(l);
  // Rien d'ouvert ni de saisi : on va sur la page de cette langue. Sinon on traduit sur place pour ne rien perdre.
  const idle = MODEL && MODEL.sample && !selectionJob && !loadJob && !files.length && !$("#aep").value;
  if (idle && l !== LANG && l !== PAGE_LANG && window.LANTERNE.go(l, !saved)) return;
  setLang(l);
}
$("#lang-fr").onclick = () => pickLang("fr");
$("#lang-en").onclick = () => pickLang("en");

/* ---------- utilitaires ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const num = v => Number(v ?? 0);

/* ---------- modèle ---------- */
let MODEL = null, CUR = null, WINDOW_END = null, MEDIA = null;
function recName(r) {
  if (!r) return T("unknown");
  if (r.self) return T("you");
  if (r.releaseNotes) return "Signal";
  const c = r.contact;
  if (c) {
    const nick = c.nickname && [c.nickname.given, c.nickname.family].filter(Boolean).join(" ");
    return nick || [c.systemGivenName, c.systemFamilyName].filter(Boolean).join(" ") || c.systemNickname ||
      [c.profileGivenName, c.profileFamilyName].filter(Boolean).join(" ") || (c.e164 ? "+" + c.e164 : "") || c.username || T("unknown");
  }
  if (r.group) return (r.group.snapshot && r.group.snapshot.title && r.group.snapshot.title.title) || T("group");
  return T("unknown");
}
function chatName(ch) { const r = MODEL.rec.get(String(ch.recipientId)); return r && r.self ? T("notes") : recName(r); }
const COLORS = ["#2f6f9f", "#8a4fb0", "#b34a5c", "#2f8a5b", "#b07a1f", "#4a5fc1", "#8f5a3c", "#1f7f8a"];
function colorFor(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; }
function bodyText(t) {
  if (!t || !t.body) return "";
  let s = t.body;
  const ranges = (t.bodyRanges || []).filter(r => r.mentionAci).sort((a, b) => num(b.start) - num(a.start));
  for (const r of ranges) { const id = MODEL.aci.get(hex(asBytes(r.mentionAci))); const nm = "@" + recName(MODEL.rec.get(id)); s = s.slice(0, num(r.start)) + nm + s.slice(num(r.start) + num(r.length || 1)); }
  return s;
}
function itemSummary(it) {
  const sm = it.standardMessage;
  if (sm) { const tx = bodyText(sm.text); if (tx) return tx; if (sm.attachments && sm.attachments.length) return "📎 " + T("attach"); if (sm.longText) return T("longtext"); return ""; }
  if (it.stickerMessage) return (it.stickerMessage.sticker && it.stickerMessage.sticker.emoji || "") + " " + T("sticker");
  if (it.remoteDeletedMessage || it.adminDeletedMessage) return T("deleted");
  if (it.viewOnceMessage) return T("viewonce");
  if (it.contactMessage) return T("contact");
  if (it.paymentNotification) return T("payment");
  if (it.giftBadge) return T("gift");
  if (it.poll) return T("poll");
  if (it.directStoryReplyMessage) return T("story");
  if (it.updateMessage) return updText(it);
  return "";
}
function updText(it) {
  const u = it.updateMessage || {};
  if (u.individualCall) return "📞 " + T("call");
  if (u.groupCall) return "📞 " + T("gcall");
  if (u.groupChange) return T("gchange");
  if (u.expirationTimerChange) return T("timer");
  if (u.profileChange) return `${u.profileChange.previousName || "?"} ${T("profile")} → ${u.profileChange.newName || "?"}`;
  if (u.sessionSwitchover || u.threadMerge) return T("session");
  return T("event");
}

/* ---------- médias ---------- */
let archive = new AbortController(), view = new AbortController();
const viewUrls = new Set(), downloadUrls = new Set();
let mediaSeen = new Map();

function revokeAll(urls) {
  urls.forEach(url => URL.revokeObjectURL(url));
  urls.clear();
}
function newView() {
  view.abort();
  revokeAll(viewUrls);
  view = new AbortController();
}
function releaseArchive() {
  newView();
  archive.abort();
  archive = new AbortController();
  revokeAll(downloadUrls);
  mediaSeen = new Map();
  MEDIA = null;
}
function saveBlob(blob, name, milliseconds = 60000) {
  const url = URL.createObjectURL(blob);
  downloadUrls.add(url);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => { if (downloadUrls.delete(url)) URL.revokeObjectURL(url); }, milliseconds);
}
function filename(name, fallback) {
  return String(name || fallback).replace(/[^\p{L}\p{N}._ -]+/gu, "_").replace(/^\.+/, "").slice(0, 120) || fallback;
}
function recordMedia(result, pointer) {
  const id = result.id || hex(asBytes(pointer?.locatorInfo?.plaintextHash));
  if (id.length === 64 && mediaSeen.size < limits.files) mediaSeen.set(id, result.reason || "ok");
  if ($("#diagDetails").open && diagnostic) preview.textContent = diagText();
}

/* ---------- rendu ---------- */
const fmtDay = ms => new Date(ms).toLocaleDateString(LANG === "fr" ? "fr-FR" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const fmtTime = ms => new Date(ms).toLocaleTimeString(LANG === "fr" ? "fr-FR" : "en-GB", { hour: "2-digit", minute: "2-digit" });
function chatOrder() {
  const arr = [];
  for (const [id, ch] of MODEL.chats) { const it = MODEL.items.get(id) || []; if (!it.length) continue; arr.push({ id, ch, n: it.length, last: num(it[it.length - 1].dateSent) }); }
  return arr.sort((a, b) => b.last - a.last);
}
function renderAll() {
  const order = chatOrder(); const q = $("#q").value.trim().toLowerCase();
  if (!CUR && order.length) CUR = order[0].id;
  const sum = $("#sum");
  sum.innerHTML = (MODEL.sample ? `<span class="sample">${T("sample")}</span> ${esc(T("sampleSum"))}<br>` : "") +
    `${order.length} ${T("chats")} · ${MODEL.nItems.toLocaleString(LANG)} ${T("msgs")}` +
    (MODEL.info.backupTimeMs ? ` · ${T("backupOf")} ${new Date(num(MODEL.info.backupTimeMs)).toLocaleDateString(LANG === "fr" ? "fr-FR" : "en-GB")}` : "");
  const list = $("#chatlist"); list.innerHTML = "";
  if (!order.length) { list.innerHTML = `<div class="empty">${esc(T("emptyBackup"))}</div>`; $("#convTitle").textContent = "—"; $("#msgs").innerHTML = `<div class="empty">${esc(T("emptyBackup"))}</div>`; return; }
  for (const o of order) {
    const nm = chatName(o.ch);
    let hits = 0;
    if (q) { if (!nm.toLowerCase().includes(q)) { for (const it of MODEL.items.get(o.id)) if (itemSummary(it).toLowerCase().includes(q)) hits++; if (!hits) continue; } }
    const items = MODEL.items.get(o.id); const lastTxt = itemSummary(items[items.length - 1]);
    const b = document.createElement("button"); b.type = "button"; b.className = "chatbtn"; b.setAttribute("aria-current", o.id === CUR ? "true" : "false");
    b.innerHTML = `<span class="av" style="background:${colorFor(nm)}">${esc((nm.trim()[0] || "?").toUpperCase())}</span><div><div class="nm">${esc(nm)}</div><div class="pv">${esc(lastTxt)}</div></div><span class="ct">${hits ? hits + "✓" : o.n}</span>`;
    b.onclick = () => { CUR = o.id; WINDOW_END = null; renderAll(); };
    list.appendChild(b);
  }
  renderConv();
}
function pageButton(label, target) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn small more";
  button.textContent = label;
  button.onclick = () => { WINDOW_END = target; renderConv(); };
  return button;
}
function renderConv() {
  newView();
  const box = $("#msgs"); box.innerHTML = "";
  if (!CUR || !MODEL.chats.get(CUR)) { $("#convTitle").textContent = "—"; box.innerHTML = `<div class="empty">${T("pick")}</div>`; return; }
  const ch = MODEL.chats.get(CUR); $("#convTitle").textContent = chatName(ch);
  const isGroup = !!(MODEL.rec.get(String(ch.recipientId)) || {}).group;
  const items = MODEL.items.get(CUR) || []; const q = $("#q").value.trim().toLowerCase();
  if (!items.length) { box.innerHTML = `<div class="empty">${T("none")}</div>`; return; }
  const end = Math.min(items.length, WINDOW_END ?? items.length);
  const start = Math.max(0, end - 300);
  if (start > 0) box.append(pageButton(T("more"), start));
  if (end < items.length) box.append(pageButton(T("next"), Math.min(items.length, end + 300)));
  let lastDay = "";
  const frag = document.createDocumentFragment(); const pend = [];
  for (let i = start; i < end; i++) {
    const it = items[i], ms = num(it.dateSent), day = fmtDay(ms);
    if (day !== lastDay) { const d = document.createElement("div"); d.className = "day"; d.textContent = day; frag.appendChild(d); lastDay = day; }
    if (it.updateMessage) { const d = document.createElement("div"); d.className = "sys"; d.textContent = updText(it) + " · " + fmtTime(ms); frag.appendChild(d); continue; }
    const out = !!it.outgoing; const m = document.createElement("div"); m.className = "m" + (out ? " out" : "");
    let html = "";
    if (!out && isGroup) { const an = recName(MODEL.rec.get(String(it.authorId))); html += `<div class="au" style="color:${colorFor(an)}">${esc(an)}</div>`; }
    const sm = it.standardMessage;
    if (sm) {
      if (sm.quote) { const qa = MODEL.rec.get(String(sm.quote.authorId)); html += `<div class="qt"><strong>${esc(recName(qa))}</strong><br>${esc(bodyText(sm.quote.text) || ((sm.quote.attachments || []).length ? T("attach") : "…"))}</div>`; }
      (sm.attachments || []).forEach((a, j) => { html += `<div class="att" data-att="${j}">📎 ${esc((a.pointer && (a.pointer.fileName || a.pointer.contentType)) || T("attach"))}</div>`; });
      let tx = bodyText(sm.text);
      if (q && tx.toLowerCase().includes(q)) { const k = tx.toLowerCase().indexOf(q); html += `<div class="hit">${esc(tx.slice(0, k))}<mark>${esc(tx.slice(k, k + q.length))}</mark>${esc(tx.slice(k + q.length))}</div>`; }
      else if (tx) html += `<div class="tx">${esc(tx)}</div>`;
      (sm.linkPreview || []).forEach(lp => { if (lp.url) html += `<div class="att">🔗 ${esc(lp.title || lp.url)}</div>`; });
      if (sm.reactions && sm.reactions.length) html += `<div class="rx">${sm.reactions.map(r => esc(r.emoji || "")).join(" ")}</div>`;
      if (sm.attachments && sm.attachments.length) pend.push([m, sm.attachments.map(a => a.pointer)]);
      if (sm.longText) pend.push([m, [sm.longText], true]);
    } else if (it.stickerMessage) {
      html += `<div class="att" data-att="0">${esc((it.stickerMessage.sticker && it.stickerMessage.sticker.emoji) || "")} ${T("sticker")}</div>`;
      if (it.stickerMessage.sticker && it.stickerMessage.sticker.data) pend.push([m, [it.stickerMessage.sticker.data]]);
    } else html += `<div class="ph">${esc(itemSummary(it) || T("event"))}</div>`;
    html += `<div class="tm">${fmtTime(ms)}</div>`;
    m.innerHTML = html; frag.appendChild(m);
  }
  box.appendChild(frag);
  box.scrollTop = WINDOW_END === null ? box.scrollHeight : 0;
  if (MEDIA) renderMedia(pend, MEDIA, view.signal).catch(() => {});
}

async function renderMedia(entries, media, signal) {
  let total = 0;
  for (const [message, pointers, isLong] of entries) {
    for (const [index, pointer] of pointers.entries()) {
      if (signal.aborted) return;
      const slot = message.querySelector('[data-att="' + index + '"]');
      if (total >= 32 * 1024 * 1024) {
        if (slot) slot.textContent += " · " + T("mediaBudget");
        continue;
      }
      const result = await readMedia(pointer, media, { signal, text: isLong });
      recordMedia(result, pointer);
      if (result.reason) {
        if (slot) slot.textContent += " · " + T(result.reason === "missing" ? "mediaMissing" : result.reason === "size" ? "mediaBudget" : "mediaFail");
        continue;
      }
      if (result.blob.size > 32 * 1024 * 1024 - total) {
        if (slot) slot.textContent += " · " + T("mediaBudget");
        continue;
      }
      total += result.blob.size;
      if (isLong) {
        const text = await result.blob.text();
        if (signal.aborted) return;
        const target = message.querySelector(".tx") || document.createElement("div");
        target.className = "tx";
        target.textContent = text;
        if (!target.isConnected) message.prepend(target);
        continue;
      }
      if (signal.aborted) return;
      if (!slot) continue;
      const url = URL.createObjectURL(result.blob);
      viewUrls.add(url);
      const type = result.blob.type;
      let element;
      if (type.startsWith("image/")) {
        element = document.createElement("img");
        element.alt = pointer.caption || pointer.fileName || "";
        element.loading = "lazy";
      } else if (type.startsWith("video/") || type.startsWith("audio/")) {
        element = document.createElement(type.split("/")[0]);
        element.controls = true;
        element.preload = "none";
      } else {
        element = document.createElement("a");
        element.href = url;
        element.download = filename(pointer.fileName, "attachment");
        element.textContent = "📎 " + (pointer.fileName || T("attach"));
        element.className = "att";
      }
      if (element.tagName !== "A") element.src = url;
      slot.replaceWith(element);
    }
  }
}

function convText() {
  if (!CUR) return "";
  const ch = MODEL.chats.get(CUR); const lines = [chatName(ch), ""];
  for (const it of MODEL.items.get(CUR) || []) {
    const ms = num(it.dateSent); const who = it.outgoing ? T("you") : recName(MODEL.rec.get(String(it.authorId)));
    lines.push(`[${new Date(ms).toLocaleString(LANG === "fr" ? "fr-FR" : "en-GB")}] ${it.updateMessage ? "— " : who + " : "}${itemSummary(it)}`);
  }
  return lines.join("\n");
}
$("#copyTxt").onclick = async () => {
  const s = convText(); if (!s) return;
  const signal = archive.signal;
  try { await navigator.clipboard.writeText(s); if (!signal.aborted) status(T("copied"), "ok"); }
  catch { if (!signal.aborted) offerClipboardFallback(s); }
};
$("#dlTxt").onclick = () => {
  const s = convText(); if (!s) return;
  saveBlob(new Blob([s], { type: "text/plain;charset=utf-8" }), filename(chatName(MODEL.chats.get(CUR)), "conversation") + ".txt");
};
let qTimer; $("#q").addEventListener("input", () => { clearTimeout(qTimer); qTimer = setTimeout(() => { if (MODEL) renderAll(); }, 150); });

/* ---------- export HTML autonome ---------- */
const dataUri = blob => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(reader.error);
  reader.onload = () => resolve(String(reader.result));
  reader.readAsDataURL(blob);
});
function mediaNotice(label, reason) {
  return '<div class="att">📎 ' + label + ' · ' + esc(T(reason === "missing" ? "mediaMissing" : reason === "size" ? "mediaBudget" : "mediaFail")) + '</div>';
}
async function exportMedia(pointer, label, job) {
  const name = esc(pointer?.fileName || label);
  if (job.mediaBytes >= limits.archive) {
    job.omitted++;
    return mediaNotice(name, "size");
  }
  const result = await readMedia(pointer, job.media, { signal: job.signal });
  job.signal.throwIfAborted();
  recordMedia(result, pointer);
  if (result.reason || result.blob.size + job.mediaBytes > limits.archive) {
    job.omitted++;
    return mediaNotice(name, result.reason || "size");
  }
  job.mediaBytes += result.blob.size;
  const mime = result.blob.type, uri = await dataUri(result.blob);
  if (mime.startsWith("image/")) return '<img alt="' + name + '" src="' + uri + '">';
  if (mime.startsWith("video/")) return '<video controls src="' + uri + '"></video>';
  if (mime.startsWith("audio/")) return '<audio controls src="' + uri + '"></audio>';
  return '<a class="att" download="' + esc(filename(pointer?.fileName, "attachment")) + '" href="' + uri + '">📎 ' + name + '</a>';
}
async function exportHtml(job) {
  const id = CUR, ch = MODEL.chats.get(id), items = MODEL.items.get(id) || [], title = chatName(ch);
  const group = !!(MODEL.rec.get(String(ch.recipientId)) || {}).group;
  const parts = [`<!doctype html><html lang="${LANG}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>body{margin:0 auto;max-width:760px;padding:24px 16px;font:16px/1.5 system-ui,sans-serif;background:#f1f3ee;color:#18211d;display:flex;flex-direction:column;gap:8px}h1{font-size:1.6rem}.d,.s{align-self:center;color:#56615b;font-size:.85rem}.d{margin-top:16px;font-weight:700}.m{align-self:flex-start;max-width:80%;background:#fff;border-radius:16px;padding:9px 14px;overflow-wrap:anywhere;break-inside:avoid}.o{align-self:flex-end;background:#0d6b5c;color:#fff}.x{white-space:pre-wrap}.a{font-weight:700;font-size:.8rem}.t{font-size:.72rem;opacity:.7;text-align:right}.q{border-left:3px solid #b9770e;padding-left:8px;font-size:.88rem;opacity:.85}.att{display:block;color:inherit}img,video{display:block;max-width:100%;max-height:480px;border-radius:8px}@media print{body{background:#fff}.m{border:1px solid #ccc}.o{background:#fff;color:#000}}</style></head><body><h1>${esc(title)}</h1>`];
  let day = "", tick = performance.now(), buf = "", stored = 0;
  for (const it of items) {
    job.signal.throwIfAborted();
    const ms = num(it.dateSent), dd = fmtDay(ms);
    if (dd !== day) { buf += `<div class="d">${esc(dd)}</div>`; day = dd; }
    if (it.updateMessage) { buf += `<div class="s">${esc(updText(it))} · ${fmtTime(ms)}</div>`; continue; }
    buf += `<div class="m${it.outgoing ? " o" : ""}">`;
    if (!it.outgoing && group) buf += `<div class="a">${esc(recName(MODEL.rec.get(String(it.authorId))))}</div>`;
    const sm = it.standardMessage;
    if (sm) {
      if (sm.quote) buf += `<div class="q"><b>${esc(recName(MODEL.rec.get(String(sm.quote.authorId))))}</b><br>${esc(bodyText(sm.quote.text) || ((sm.quote.attachments || []).length ? T("attach") : "…"))}</div>`;
      for (const a of sm.attachments || []) buf += await exportMedia(a.pointer, T("attach"), job);
      let tx = bodyText(sm.text);
      if (sm.longText) {
        const result = await readMedia(sm.longText, job.media, { signal: job.signal, text: true });
        if (result.blob) tx = await result.blob.text();
        else { job.omitted++; tx = tx || T("longtext"); }
      }
      if (tx) buf += `<div class="x">${esc(tx)}</div>`;
      for (const lp of sm.linkPreview || []) if (lp.url) buf += `<div class="att">🔗 ${esc(lp.title || lp.url)}</div>`;
      if (sm.reactions && sm.reactions.length) buf += `<div>${sm.reactions.map(r => esc(r.emoji || "")).join(" ")}</div>`;
    } else if (it.stickerMessage && it.stickerMessage.sticker && it.stickerMessage.sticker.data) buf += await exportMedia(it.stickerMessage.sticker.data, T("sticker"), job);
    else buf += `<i>${esc(itemSummary(it) || T("event"))}</i>`;
    buf += `<div class="t">${fmtTime(ms)}</div></div>\n`;
    if (buf.length > 1e6) {
      const part = new Blob([buf]);
      stored += part.size;
      if (stored > limits.archive * 2) throw new Error("export_limit");
      parts.push(part); buf = "";
    }
    if (performance.now() - tick > 60) { await pause(); tick = performance.now(); }
  }
  job.signal.throwIfAborted();
  parts.push(buf);
  if (job.omitted) parts.push('<p class="s">' + esc(T("partialExport")) + ' ' + job.omitted + '</p>');
  parts.push("</body></html>");
  saveBlob(new Blob(parts, { type: "text/html;charset=utf-8" }), filename(title, "conversation") + ".html");
}
$("#dlHtml").onclick = async () => {
  if (!CUR || exportJob) return;
  const job = { signal: archive.signal, media: MEDIA, mediaBytes: 0, omitted: 0 };
  exportJob = job;
  $("#dlHtml").disabled = true;
  status(T("exporting"));
  try {
    await exportHtml(job);
    if (!job.signal.aborted) status(job.omitted ? T("partialExport") + " " + job.omitted : T("exportOk"), job.omitted ? "partial" : "ok");
  } catch {
    if (!job.signal.aborted) status(T("exportFail"), "err");
  } finally {
    if (exportJob === job) {
      exportJob = null;
      $("#dlHtml").disabled = false;
    }
  }
};

﻿
/* ---------- entrée ---------- */
let files = [], loadJob = null, selectionJob = null, exportJob = null, diagnostic = null;
const logEl = $("#log");
const messages = {
  fr: {
    reset: "Le lecteur a été réinitialisé.",
    cancelled: "Opération annulée. Les fichiers et la clé ont été retirés du lecteur.",
    partial: "Archive partielle. Éléments ignorés :",
    partialExport: "Export partiel. Fichiers joints omis :",
    mediaBudget: "média au-delà de la limite de lecture",
    selected: count => count + " fichier(s) sélectionné(s)",
    stage: { selection: "Sélection des fichiers", metadata: "Lecture des métadonnées", integrity: "Vérification d’intégrité", decrypt: "Déchiffrement", records: "Lecture des trames", jsonl: "Lecture de l’export JSONL", complete: "Lecture terminée" },
    errors: { wrong_key: "Clé incorrecte pour cette sauvegarde ou fichier principal altéré.", no_files: "Choisissez d’abord les fichiers de sauvegarde.", key_length: "La clé doit faire 64 caractères.", missing_pair: "Les fichiers main et metadata doivent être côte à côte.", duplicate_files: "Plusieurs fichiers portant le même rôle ont été trouvés. Sélectionnez une seule sauvegarde.", legacy: "Ancien format Android .backup à 30 chiffres. Consultez le guide Android.", remote: "Le format Secure Backups distant n’est pas pris en charge.", unsupported: "Ce navigateur ne fournit pas les fonctions de lecture requises.", file_limit: "Fichier trop volumineux. Consultez les limites de lecture.", expanded_limit: "Le volume de données décompressées dépasse la limite.", record_limit: "Une trame ou ligne dépasse la limite de lecture.", record_count: "Trop de trames pour le budget de cette session.", too_many_files: "La sélection contient trop de fichiers ou de niveaux de dossiers.", metadata: "Les métadonnées sont illisibles.", ciphertext: "Le fichier principal est tronqué ou dans un format différent.", gzip: "Impossible de décompresser cette archive.", header: "L’en-tête de la sauvegarde est incomplet ou illisible.", read: "Lecture interrompue, format incomplet ou mémoire insuffisante." }
  },
  en: {
    reset: "The reader has been reset.",
    cancelled: "Cancelled. Files and recovery key were cleared from this reader.",
    partial: "Partial archive. Items skipped:",
    partialExport: "Partial export. Attachments omitted:",
    mediaBudget: "media exceeds the reading limit",
    selected: count => count + " file(s) selected",
    stage: { selection: "File selection", metadata: "Reading metadata", integrity: "Checking integrity", decrypt: "Decrypting", records: "Reading frames", jsonl: "Reading JSONL export", complete: "Finished reading" },
    errors: { wrong_key: "Wrong key for this backup, or the main file was modified.", no_files: "Choose backup files first.", key_length: "Recovery key must contain 64 characters.", missing_pair: "Place main and metadata next to each other.", duplicate_files: "Several files have the same role. Select one backup.", legacy: "Old Android .backup format with a 30-digit key. See the Android guide.", remote: "Remote Secure Backups are unsupported.", unsupported: "This browser lacks the required APIs.", file_limit: "File too large. See the reading limits.", expanded_limit: "Decompressed data exceeded the reading limit.", record_limit: "A frame or line is larger than the reading limit.", record_count: "Too many frames for the session budget.", too_many_files: "Too many selected files or folder levels.", metadata: "Unreadable metadata.", ciphertext: "The main file is truncated or in a different format.", gzip: "Could not decompress this archive.", header: "The backup header is missing or invalid.", read: "Reading interrupted, format incomplete or memory exhausted." }
  }
};
for (const language of ["fr", "en"]) Object.assign(TX[language], messages[language]);

function status(message, kind) {
  const target = $("#status");
  target.textContent = message;
  target.className = "status" + (kind ? " " + kind : "");
}

function diagText() {
  if (!diagnostic) return "";
  const { stats, code, outcome } = diagnostic;
  const media = {};
  mediaSeen.forEach(reason => { media[reason] = (media[reason] || 0) + 1; });
  return "Lanterne diagnostic 2\n" + JSON.stringify({
    stage: stats.stage, result: outcome, code, bytes: stats.bytes, frames: stats.frames,
    omitted: stats.omitted, unsupportedFieldsByRecordType: stats.unsupportedFields, unknownTopLevelFields: stats.unknown, mediaChecks: media
  }, null, 2);
}
const preview = $("#diagPreview");
function refreshDiagnostic() {
  $("#diagDetails").hidden = !diagnostic;
  if (diagnostic) preview.textContent = diagText();
  else {
    $("#diagDetails").open = false;
    preview.textContent = "";
  }
}
$("#diagDetails").addEventListener("toggle", refreshDiagnostic);
let clipboardFallback = null;
function offerClipboardFallback(value) {
  clipboardFallback?.remove();
  const field = document.createElement("textarea");
  clipboardFallback = field;
  field.value = value;
  field.setAttribute("aria-label", T("copyFail"));
  field.className = "clipboard-fallback";
  document.body.append(field);
  field.select();
  status(T("copyFail"));
  setTimeout(() => {
    field.remove();
    if (clipboardFallback === field) clipboardFallback = null;
  }, 8000);
}
$("#diag").onclick = async () => {
  const value = diagText(), current = diagnostic;
  if (!value) return;
  preview.textContent = value;
  try { await navigator.clipboard.writeText(value); if (diagnostic === current) status(T("diagOk"), "ok"); }
  catch { if (diagnostic === current) offerClipboardFallback(value); }
};

function updGo() {
  const normalized = normAEP($("#aep").value);
  const keycount = $("#keycount");
  const valid = /^[a-z0-9]{64}$/.test(normalized);
  const noMain = !files.some(file => file.name === "main");
  const noKey = noMain && files.some(file => /\.(?:jsonl|backup)$/i.test(file.name));
  keycount.textContent = normalized.length + " / 64";
  keycount.className = valid ? "good" : "";
  $("#go").disabled = Boolean(loadJob || selectionJob || !files.length || (!valid && !noKey));
  $("#cancel").hidden = !(loadJob || selectionJob);
}
function clearOpened() {
  releaseArchive();
  exportJob = null;
  clearTimeout(qTimer);
  $("#q").value = "";
  MODEL = sample(); CUR = null; WINDOW_END = null;
  $("#dlHtml").disabled = false;
  clipboardFallback?.remove();
  clipboardFallback = null;
  renderAll();
}
function stopInput() {
  loadJob?.abort();
  selectionJob?.abort();
  loadJob = selectionJob = null;
}
function reset(cancelled) {
  stopInput();
  files = [];
  $("#dirInput").value = $("#fileInput").value = $("#aep").value = "";
  $("#picked").textContent = "";
  logEl.replaceChildren();
  diagnostic = null;
  refreshDiagnostic();
  clearOpened();
  status(T(cancelled ? "cancelled" : "reset"), "ok");
  updGo();
}
function setFiles(list) {
  const dirty = loadJob || (MODEL && !MODEL.sample);
  stopInput();
  if (dirty) $("#aep").value = "";
  diagnostic = null;
  refreshDiagnostic();
  clearOpened();
  logEl.replaceChildren();
  if (list.length > limits.files) {
    files = [];
    $("#dirInput").value = $("#fileInput").value = "";
    status(T("errors").too_many_files, "err");
  } else {
    files = Array.from(list);
    status("");
  }
  $("#picked").textContent = files.length ? T("selected")(files.length) : "";
  updGo();
}
$("#aep").addEventListener("input", updGo);
$("#pickDir").onclick = () => $("#dirInput").click();
$("#pickFiles").onclick = () => $("#fileInput").click();
$("#reset").onclick = () => reset(false);
$("#cancel").onclick = () => reset(true);
$("#dirInput").addEventListener("change", event => {
  $("#fileInput").value = "";
  setFiles(event.target.files);
});
$("#fileInput").addEventListener("change", event => {
  $("#dirInput").value = "";
  setFiles(event.target.files);
});
const drop = $("#drop");
drop.addEventListener("dragover", event => { event.preventDefault(); drop.classList.add("over"); });
drop.addEventListener("dragleave", () => drop.classList.remove("over"));
drop.addEventListener("drop", async event => {
  event.preventDefault();
  drop.classList.remove("over");
  reset(false);
  const job = new AbortController();
  selectionJob = job;
  updGo();
  try {
    const selection = await droppedFiles(event.dataTransfer, job.signal);
    if (selectionJob === job && !job.signal.aborted) setFiles(selection);
  } catch (error) {
    if (selectionJob === job) status(T("errors")[safeCode(error)] || T("errors").read, "err");
  } finally {
    if (selectionJob === job) selectionJob = null;
    updGo();
  }
});
$("#form").addEventListener("submit", async event => {
  event.preventDefault();
  if (loadJob || selectionJob || !files.length) return;
  const selection = files;
  clearOpened();
  const job = new AbortController(), stats = createStats();
  const input = $("#aep").value;
  if ($("#wipe").checked) $("#aep").value = "";
  loadJob = job;
  diagnostic = { stats, code: null, outcome: "working" };
  refreshDiagnostic();
  logEl.replaceChildren();
  status(T("working"));
  updGo();
  function progress(stage) {
    const entry = document.createElement("li");
    entry.textContent = T("stage")[stage];
    logEl.appendChild(entry);
  }
  try {
    await pause();
    const result = await open(selection, input, { signal: job.signal, stats, progress });
    job.signal.throwIfAborted();
    MODEL = result.model;
    MEDIA = result.media;
    CUR = null;
    WINDOW_END = null;
    diagnostic = { stats, code: null, outcome: result.partial ? "partial" : "ok" };
    if (result.partial) status(T("partial") + " " + omits(stats), "partial");
    else status(T(MODEL.nItems ? "done" : "emptyBackup"), "ok");
    renderAll();
    document.querySelector(".viewer").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    if (!job.signal.aborted) {
      const code = safeCode(error);
      diagnostic = { stats, code, outcome: "error" };
      status(T("errors")[code] || T("errors").read, "err");
    }
  } finally {
    if (loadJob === job) {
      loadJob = null;
      refreshDiagnostic();
      updGo();
    }
  }
});



/* ---------- exemple affiché au chargement ---------- */
function sample() {
  const M = newModel(); M.sample = true;
  const now = Date.UTC(2026, 10, 21, 18, 0); const H = 3600e3, D = 24 * H;
  [[1, { self: {} }], [2, { contact: { systemGivenName: "Camille", systemFamilyName: "Roux" } }], [3, { contact: { profileGivenName: "Yanis" } }],
   [4, { group: { snapshot: { title: { title: "Rando Vercors" } } } }], [5, { contact: { profileGivenName: "Inès", profileFamilyName: "B." } }]]
    .forEach(([id, r]) => M.rec.set(String(id), Object.assign({ id }, r)));
  M.chats.set("10", { id: 10, recipientId: 2 }); M.chats.set("11", { id: 11, recipientId: 4 }); M.chats.set("12", { id: 12, recipientId: 1 });
  const add = (chat, author, t, text, extra) => { const it = Object.assign({ chatId: chat, authorId: author, dateSent: t }, author === 1 ? { outgoing: {} } : { incoming: {} }, text != null ? { standardMessage: { text: { body: text } } } : {}, extra || {}); let a = M.items.get(String(chat)); if (!a) M.items.set(String(chat), a = []); a.push(it); M.nItems++; };
  add(10, 2, now - 2 * D, "Tu as pu récupérer tes messages après le changement de téléphone ?");
  add(10, 1, now - 2 * D + 6e5, "Pas encore, la restauration échoue. Mais j'ai le dossier de sauvegarde et ma clé.");
  add(10, 2, now - 2 * D + 9e5, "Ouf. Garde bien la clé dans ton gestionnaire de mots de passe.");
  add(10, 1, now - D, null, { updateMessage: { individualCall: {} } });
  add(10, 2, now - D + 4e5, "Photo du chalet pour samedi 👇", { standardMessage: { text: { body: "Photo du chalet pour samedi 👇" }, attachments: [{ pointer: { contentType: "image/jpeg", fileName: "IMG_2041.jpg" } }], reactions: [{ emoji: "❤️", authorId: 1 }] } });
  add(11, 3, now - 3 * D, "Départ 7 h au parking de la Molière ?");
  add(11, 5, now - 3 * D + 3e5, "Ok pour moi, je prends les bâtons.");
  add(11, 1, now - 3 * D + 9e5, null, { standardMessage: { text: { body: "Parfait, je réserve le refuge." }, quote: { authorId: 3, text: { body: "Départ 7 h au parking de la Molière ?" } } } });
  add(11, 3, now - 2 * H, null, { updateMessage: { expirationTimerChange: {} } });
  add(12, 1, now - 5 * D, "Code du portail : voir carnet bleu.");
  return M;
}

if (location.protocol !== "file:" && "serviceWorker" in navigator) navigator.serviceWorker.register(SW_URL, { updateViaCache: "none" }).catch(() => {});
if (location.protocol !== "file:") {
  for (const link of document.querySelectorAll('#verifier [data-free-download]')) {
    link.href = new URL("/version-hors-ligne.zip", location.origin).href;
  }
  for (const link of document.querySelectorAll('#verifier a[href$="/SHA256SUMS"]')) {
    link.href = new URL("/SHA256SUMS", location.origin).href;
  }
}
setLang(LANG);
MODEL = sample(); renderAll();
updGo();
})();
