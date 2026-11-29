(() => {
"use strict";
const td = new TextDecoder();
const enc = new TextEncoder();
const MiB = 1024 * 1024;
const limits = Object.freeze({ files: 25000, main: 64 * MiB, metadata: MiB, expanded: 128 * MiB,
  jsonl: 64 * MiB, record: 2 * MiB, records: 200000, media: 24 * MiB, text: 2 * MiB, archive: 64 * MiB });
class BackupError extends Error {
  constructor(code) { super(code); this.code = code; }
}
function fail(code) { throw new BackupError(code); }
function checked(signal) { if (signal) signal.throwIfAborted(); }
const pause = () => new Promise(resolve => setTimeout(resolve, 0));
function safeCode(error) {
  if (error instanceof BackupError) return error.code;
  if (error && error.name === "AbortError") return "cancelled";
  return "read";
}
const hex = u => Array.from(u, b => b.toString(16).padStart(2, "0")).join("");
function b64ToBytes(s) { try { const bin = atob(String(s).replace(/-/g, "+").replace(/_/g, "/")); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; } catch (e) { return new Uint8Array(0); } }
const asBytes = v => v instanceof Uint8Array ? v : (typeof v === "string" ? b64ToBytes(v) : new Uint8Array(0));
function concat(...arrs) { const n = arrs.reduce((a, b) => a + b.length, 0); const o = new Uint8Array(n); let p = 0; for (const a of arrs) { o.set(a, p); p += a.length; } return o; }

/* ---------- crypto (réimplémentation du format v2) ---------- */
const INFO_BACKUP_KEY = enc.encode("20240801_SIGNAL_BACKUP_KEY");
const INFO_LOCAL_META = enc.encode("20241011_SIGNAL_LOCAL_BACKUP_METADATA_KEY");
const INFO_MSG_PREFIX = enc.encode("20241007_SIGNAL_BACKUP_ENCRYPT_MESSAGE_BACKUP:");
const normAEP = s => s.replace(/\s+/g, "").replace(/#/g, "O").replace(/=/g, "0").toLowerCase();

async function hkdf(ikm, len, info) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  // sel absent = 32 octets nuls (RFC 5869), identique à Hkdf::new(None, ikm)
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info }, k, len * 8));
}
async function hmacOk(keyBytes, data, tag) {
  const k = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", k, tag, data);
}
// AES-256-CBC sans contrôle du bourrage : on ajoute un bloc qui se déchiffre en bourrage PKCS7 valide.
async function cbcRaw(keyBytes, iv, ct) {
  if (!ct.length || ct.length % 16) fail("ciphertext");
  const key = await crypto.subtle.importKey("raw", keyBytes, "AES-CBC", false, ["encrypt", "decrypt"]);
  const last = ct.length ? ct.subarray(ct.length - 16) : iv;
  const extra = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-CBC", iv: last }, key, new Uint8Array(16).fill(16))).subarray(0, 16);
  return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-CBC", iv }, key, concat(ct, extra)));
}
function stripPkcs7(u) { const n = u[u.length - 1]; if (n >= 1 && n <= 16 && n <= u.length) { for (let i = 1; i <= n; i++) if (u[u.length - i] !== n) return u; return u.subarray(0, u.length - n); } return u; }
const S = {
  BackupInfo: { 1:["version","v"], 2:["backupTimeMs","v"] },
  Frame: { 2:["recipient","Recipient"], 3:["chat","Chat"], 4:["chatItem","ChatItem"] },
  Recipient: { 1:["id","v"], 2:["contact","Contact"], 3:["group","Group"], 4:["distributionList","E"], 5:["self","E"], 6:["releaseNotes","E"], 7:["callLink","E"] },
  Contact: { 1:["aci","b"], 3:["username","s"], 4:["e164","v"], 11:["profileGivenName","s"], 12:["profileFamilyName","s"], 16:["nickname","Name"], 18:["systemGivenName","s"], 19:["systemFamilyName","s"], 20:["systemNickname","s"] },
  Name: { 1:["given","s"], 2:["family","s"] },
  Group: { 1:["masterKey","b"], 5:["snapshot","GroupSnapshot"] }, GroupSnapshot: { 2:["title","Blob"] }, Blob: { 1:["title","s"] },
  Chat: { 1:["id","v"], 2:["recipientId","v"] },
  ChatItem: { 1:["chatId","v"], 2:["authorId","v"], 3:["dateSent","v"], 8:["incoming","E"], 9:["outgoing","E"], 10:["directionless","E"],
    11:["standardMessage","SM"], 12:["contactMessage","E"], 13:["stickerMessage","StM"], 14:["remoteDeletedMessage","E"], 15:["updateMessage","Upd"],
    16:["paymentNotification","E"], 17:["giftBadge","E"], 18:["viewOnceMessage","E"], 19:["directStoryReplyMessage","E"], 20:["poll","E"], 22:["adminDeletedMessage","E"] },
  SM: { 1:["quote","Quote"], 2:["text","Text"], 3:["attachments","MA",1], 4:["linkPreview","LP",1], 5:["longText","FP"], 6:["reactions","Rx",1] },
  Text: { 1:["body","s"], 2:["bodyRanges","BR",1] }, BR: { 1:["start","v"], 2:["length","v"], 3:["mentionAci","b"], 4:["style","v"] },
  Quote: { 1:["targetSentTimestamp","v"], 2:["authorId","v"], 3:["text","Text"], 4:["attachments","QA",1] }, QA: { 1:["contentType","s"], 2:["fileName","s"] },
  Rx: { 1:["emoji","s"], 2:["authorId","v"] },
  MA: { 1:["pointer","FP"], 2:["flag","v"] },
  FP: { 4:["contentType","s"], 7:["fileName","s"], 8:["width","v"], 9:["height","v"], 10:["caption","s"], 13:["locatorInfo","LI"] },
  LI: { 3:["size","v"], 9:["localKey","b"], 10:["plaintextHash","b"] },
  LP: { 1:["url","s"], 2:["title","s"], 3:["image","FP"], 4:["description","s"] },
  StM: { 1:["sticker","Sticker"], 2:["reactions","Rx",1] }, Sticker: { 4:["emoji","s"], 5:["data","FP"] },
  Upd: { 1:["simpleUpdate","E"], 2:["groupChange","E"], 3:["expirationTimerChange","E"], 4:["profileChange","PC"], 5:["threadMerge","E"], 6:["sessionSwitchover","E"], 7:["individualCall","E"], 8:["groupCall","E"], 9:["learnedProfileChange","E"], 10:["pollTerminate","E"], 11:["pinMessage","E"] },
  PC: { 1:["previousName","s"], 2:["newName","s"] },
  E: {}
};
function newModel() { return { info: {}, rec: new Map(), chats: new Map(), items: new Map(), aci: new Map(), sample: false, nItems: 0 }; }
function addFrame(M, fr) {
  if (fr.recipient) {
    const r = fr.recipient; M.rec.set(String(r.id), r);
    if (r.contact && r.contact.aci) M.aci.set(hex(asBytes(r.contact.aci)), String(r.id));
  } else if (fr.chat) M.chats.set(String(fr.chat.id), fr.chat);
  else if (fr.chatItem) { const it = fr.chatItem, k = String(it.chatId); let a = M.items.get(k); if (!a) M.items.set(k, a = []); a.push(it); M.nItems++; }
}
﻿
function readVarint(bytes, position, incomplete = false) {
  let value = 0, wide = 0n;
  for (let index = 0; index < 10; index++) {
    if (position >= bytes.length) {
      if (incomplete) return null;
      fail("record");
    }
    const byte = bytes[position++];
    if (index === 9 && byte > 1) fail("record");
    if (index < 7) value += (byte & 127) * (2 ** (7 * index));
    else wide |= BigInt(byte & 127) << BigInt(7 * index);
    if (byte < 128) {
      if (!wide) return [value, position];
      const result = BigInt(value) + wide;
      return [result <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(result) : String(result), position];
    }
  }
  fail("record");
}

function* fields(bytes) {
  let position = 0;
  while (position < bytes.length) {
    let tag;
    [tag, position] = readVarint(bytes, position);
    if (typeof tag !== "number" || tag < 8 || tag > 0xffffffff) fail("record");
    const field = Math.floor(tag / 8), wire = tag % 8;
    if (wire === 0) {
      let value;
      [value, position] = readVarint(bytes, position);
      yield [field, wire, value];
      continue;
    }
    let length = wire === 1 ? 8 : wire === 5 ? 4 : 0;
    if (wire === 2) [length, position] = readVarint(bytes, position);
    else if (wire !== 1 && wire !== 5) fail("record");
    if (typeof length !== "number" || length > bytes.length - position) fail("record");
    yield [field, wire, bytes.subarray(position, position + length)];
    position += length;
  }
}

const utf8 = new TextDecoder("utf-8", { fatal: true });
function unknownFields(stats, name, count = 1) {
  if (stats && name !== "Frame" && name !== "E") stats.unsupportedFields[name] = (stats.unsupportedFields[name] || 0) + count;
}
function dec(bytes, name, stats) {
  const schema = S[name], output = {};
  for (const [field, wire, value] of fields(bytes)) {
    if (!Object.hasOwn(schema, field)) {
      unknownFields(stats, name);
      continue;
    }
    const [key, type, repeated] = schema[field];
    let decoded;
    if (type === "v" && wire === 0) decoded = value;
    else if (type === "s" && wire === 2) decoded = utf8.decode(value);
    else if (type === "b" && wire === 2) decoded = value.slice();
    else if (wire === 2 && Object.hasOwn(S, type)) decoded = dec(value, type, stats);
    else fail("record");
    if (repeated) (output[key] || (output[key] = [])).push(decoded);
    else output[key] = decoded;
  }
  return output;
}

const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const uint = value => (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) ||
  (typeof value === "string" && /^\d{1,20}$/.test(value) && BigInt(value) <= 0xffffffffffffffffn);
const jsonFieldNames = new Map(Object.entries(S).map(([name, schema]) => [name, new Set(Object.values(schema).map(([key]) => key))]));
function projection(input, name, stats) {
  if (!object(input)) fail("record");
  const output = {};
  const known = jsonFieldNames.get(name);
  const unknown = Object.keys(input).filter(key => !known.has(key)).length;
  if (unknown) unknownFields(stats, name, unknown);
  for (const [key, type, repeated] of Object.values(S[name])) {
    if (!Object.hasOwn(input, key) || input[key] === null) continue;
    const cast = value => {
      if (type === "v" && uint(value)) return value;
      if (type === "s" && typeof value === "string") return value;
      if (type === "b" && typeof value === "string" && /^[A-Za-z0-9+/_=-]*$/.test(value)) return asBytes(value);
      if (Object.hasOwn(S, type)) return projection(value, type, stats);
      fail("record");
    };
    if (repeated && !Array.isArray(input[key])) fail("record");
    output[key] = repeated ? input[key].map(cast) : cast(input[key]);
  }
  return output;
}

function createStats() {
  return { stage: "selection", bytes: { encrypted: 0, metadata: 0, decoded: 0 }, frames: 0,
    omitted: { unreadable: 0, unsupported: 0, duplicateId: 0, orphan: 0, incomplete: 0 }, unsupportedFields: {}, unknown: {} };
}
const omits = stats => Object.values(stats.omitted).reduce((total, count) => total + count, 0);
function truncation(stats) { stats.omitted.incomplete++; }
function addSupported(model, frame, stats) {
  const kinds = ["recipient", "chat", "chatItem"].filter(type => Object.hasOwn(frame, type));
  if (kinds.length !== 1) return false;
  const type = kinds[0], item = frame[type];

  if (type === "recipient" || type === "chat") {
    if (!uint(item.id) || (type === "chat" && !uint(item.recipientId))) fail("record");
    const entries = type === "recipient" ? model.rec : model.chats;
    if (entries.has(String(item.id))) {
      stats.omitted.duplicateId++;
      return true;
    }
  } else {
    if (!uint(item.chatId) || !uint(item.authorId) || !uint(item.dateSent)) fail("record");
    const types = Object.keys(item).filter(key => !["chatId", "authorId", "dateSent", "incoming", "outgoing", "directionless"].includes(key));
    if (types.length !== 1) {
      stats.omitted.unsupported++;
      return true;
    }
  }
  addFrame(model, frame);
  return true;
}
function finalize(model, stats) {
  for (const [id, items] of model.items) {
    if (!model.chats.has(id)) {
      stats.omitted.orphan += items.length;
      model.nItems -= items.length;
      model.items.delete(id);
      continue;
    }
    items.sort((a, b) => Number(a.dateSent) - Number(b.dateSent));
  }
}

function makeProgress(stats, options) {
  return stage => {
    checked(options.signal);
    stats.stage = stage;
    if (options.progress) options.progress(stage);
  };
}

function framesConsumer(model, stats, options) {
  let seenInfo = false;
  return bytes => {
    if (stats.frames >= (options.maxRecords ?? limits.records)) fail("record_count");
    stats.frames++;
    try {
      if (!seenInfo) {
        model.info = dec(bytes, "BackupInfo", stats);
        if (!Object.hasOwn(model.info, "version")) fail("record");
        seenInfo = true;
        return;
      }
      const frame = dec(bytes, "Frame", stats);
      if (addSupported(model, frame, stats)) return;
      const [tag] = readVarint(bytes, 0);
      const field = Math.floor(tag / 8);
      stats.unknown[field] = (stats.unknown[field] || 0) + 1;
      if (![1, 5, 6, 7, 8].includes(field)) stats.omitted.unsupported++;
    } catch {
      if (!seenInfo) fail("header");
      stats.omitted.unreadable++;
    }
  };
}

async function readGzipFrames(plain, model, stats, options) {
  const source = new ReadableStream({ start(controller) { controller.enqueue(plain); controller.close(); } });
  const reader = source.pipeThrough(new DecompressionStream("gzip")).getReader();
  const consume = framesConsumer(model, stats, options);
  let pending = new Uint8Array(0), tick = performance.now(), stop = false;
  try {
    for (;;) {
      checked(options.signal);
      let chunk;
      try {
        chunk = await reader.read();
      } catch {
        checked(options.signal);
        if (!stats.frames) fail("gzip");
        truncation(stats);
        break;
      }
      if (chunk.done) break;
      stats.bytes.decoded += chunk.value.length;
      if (stats.bytes.decoded > Math.min(limits.expanded, options.maxDecodedBytes ?? limits.expanded)) fail("expanded_limit");
      const bytes = pending.length ? concat(pending, chunk.value) : chunk.value;
      let position = 0;
      while (position < bytes.length) {
        let header;
        try { header = readVarint(bytes, position, true); }
        catch {
          truncation(stats);
          stop = true;
          break;
        }
        if (!header) break;
        const [length, dataStart] = header;
        if (typeof length !== "number" || length > limits.record) fail("record_limit");
        if (length > bytes.length - dataStart) break;
        position = dataStart + length;
        if (length) consume(bytes.subarray(dataStart, position));
        else stats.omitted.unreadable++;
        if (performance.now() - tick > 20) { await pause(); checked(options.signal); tick = performance.now(); }
      }
      if (stop) break;
      pending = bytes.slice(position);
      if (performance.now() - tick > 20) { await pause(); tick = performance.now(); }
    }
    checked(options.signal);
    if (!stats.frames) fail("header");
    if (pending.length && !stop && !stats.omitted.incomplete) truncation(stats);
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

const pathOf = file => file._path || file.webkitRelativePath || file.name;
function directory(file) {
  const path = pathOf(file);
  const slash = path.lastIndexOf("/");
  return slash < 0 ? "" : path.slice(0, slash);
}

function selectSnapshot(files) {
  const directories = new Map();
  for (const file of files) {
    if (file.name !== "main" && file.name !== "metadata") continue;
    const path = directory(file);
    if (!directories.has(path)) directories.set(path, {});
    const entry = directories.get(path);
    if (entry[file.name]) fail("duplicate_files");
    entry[file.name] = file;
  }
  const options = [...directories].filter(([, entry]) => entry.main && entry.metadata);
  options.sort(([a], [b]) => a < b ? 1 : a > b ? -1 : 0);
  if (!options.length) fail("missing_pair");
  return options[0][1];
}

function indexMedia(files, plain) {
  const entries = new Map(), ambiguous = new Set();
  for (const file of files) {
    const parts = pathOf(file).split("/");
    const hash = parts.at(-1).toLowerCase();
    if (parts.at(-3) !== "files" || parts.at(-2)?.toLowerCase() !== hash.slice(0, 2) || !/^[a-f0-9]{64}$/.test(hash)) continue;
    if (entries.has(hash)) {
      entries.delete(hash);
      ambiguous.add(hash);
    } else if (!ambiguous.has(hash)) entries.set(hash, file);
  }
  return { entries, ambiguous, plain };
}

async function openV2(files, inputKey, model, stats, options) {
  const progress = makeProgress(stats, options);
  progress("metadata");
  const { main, metadata } = selectSnapshot(files);
  stats.bytes.encrypted = main.size;
  stats.bytes.metadata = metadata.size;
  if (main.size > limits.main || metadata.size > limits.metadata) fail("file_limit");
  const key = normAEP(inputKey);
  if (!/^[a-z0-9]{64}$/.test(key)) fail("key_length");
  if (td.decode(await main.slice(0, 8).arrayBuffer()) === "SBACKUP\x01") fail("remote");
  if (main.size < 64 || (main.size - 48) % 16) fail("ciphertext");

  const input = enc.encode(key);
  let backupKey, metaKey, messageKey, decrypted;
  try {
    backupKey = await hkdf(input, 32, INFO_BACKUP_KEY);
    metaKey = await hkdf(backupKey, 32, INFO_LOCAL_META);
    const meta = new Uint8Array(await metadata.arrayBuffer());
    checked(options.signal);
    let iv, ct;
    for (const [field, wire, value] of fields(meta)) {
      if (field !== 2 || wire !== 2) continue;
      for (const [inner, innerWire, item] of fields(value)) {
        if (innerWire !== 2) continue;
        if (inner === 1) iv = item;
        if (inner === 2) ct = item;
      }
    }
    if (!iv || !ct || ![12, 16].includes(iv.length) || ct.length !== 16) fail("metadata");
    const counter = iv.length === 12 ? concat(iv, new Uint8Array(4)) : iv;
    const cryptoKey = await crypto.subtle.importKey("raw", metaKey, "AES-CTR", false, ["decrypt"]);
    const backupId = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-CTR", counter, length: 32 }, cryptoKey, ct));
    try { messageKey = await hkdf(backupKey, 64, concat(INFO_MSG_PREFIX, backupId)); }
    finally { backupId.fill(0); }
    progress("integrity");
    const bytes = new Uint8Array(await main.arrayBuffer());
    checked(options.signal);
    if (!(await hmacOk(messageKey.subarray(0, 32), bytes.subarray(0, -32), bytes.subarray(-32)))) fail("wrong_key");
    progress("decrypt");
    decrypted = await cbcRaw(messageKey.subarray(32), bytes.subarray(0, 16), bytes.subarray(16, -32));
    progress("records");
    await readGzipFrames(stripPkcs7(decrypted), model, stats, options);
  } finally {
    input.fill(0); backupKey?.fill(0); metaKey?.fill(0); messageKey?.fill(0); decrypted?.fill(0);
  }
}

async function openJsonl(file, model, stats, options) {
  const progress = makeProgress(stats, options);
  progress("jsonl");
  stats.bytes.decoded = file.size;
  if (file.size > Math.min(limits.jsonl, options.maxDecodedBytes ?? limits.jsonl)) fail("file_limit");
  const reader = file.stream().getReader();
  let pending = new Uint8Array(0), tick = performance.now();
  function consume(line) {
    if (!line.length) return;
    if (stats.frames >= (options.maxRecords ?? limits.records)) fail("record_count");
    try {
      const text = utf8.decode(line).trim();
      if (!text) return;
      const item = JSON.parse(text);
      if (!object(item)) fail("record");
      if (!stats.frames && (Object.hasOwn(item, "version") || Object.hasOwn(item, "backupTimeMs"))) model.info = projection(item, "BackupInfo", stats);
      else if (!addSupported(model, projection(item, "Frame", stats), stats) &&
        !["account", "stickerPack", "adHocCall", "notificationProfile", "chatFolder"].some(key => Object.hasOwn(item, key))) stats.omitted.unsupported++;
    } catch { stats.omitted.unreadable++; }
    stats.frames++;
  }
  try {
    for (;;) {
      checked(options.signal);
      const { done, value } = await reader.read();
      if (done) break;
      const bytes = pending.length ? concat(pending, value) : value;
      let start = 0;
      for (let end = bytes.indexOf(10); end >= 0; end = bytes.indexOf(10, start)) {
        if (end - start > limits.record) fail("record_limit");
        consume(bytes.subarray(start, end));
        start = end + 1;
        if (performance.now() - tick > 20) { await pause(); checked(options.signal); tick = performance.now(); }
      }
      pending = bytes.slice(start);
      if (pending.length > limits.record) fail("record_limit");
    }
    if (pending.length) consume(pending);
    checked(options.signal);
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

async function sourceIdentity(model, options) {
  for (const recipient of model.rec.values()) {
    const key = recipient.group?.masterKey;
    if (!key) continue;
    delete recipient.group.masterKey;
    try {
      checked(options.signal);
      if (options.merge && key.length === 32) recipient.groupIdentity = hex(new Uint8Array(await crypto.subtle.digest("SHA-256", key)));
    } finally { key.fill(0); }
  }
}

async function open(files, key, options = {}) {
  checked(options.signal);
  if (!files.length) fail("no_files");
  if (files.length > limits.files) fail("too_many_files");
  if (!globalThis.crypto?.subtle || typeof DecompressionStream === "undefined") fail("unsupported");
  const stats = options.stats || createStats();
  const model = newModel();
  const hasMain = files.some(file => file.name === "main");
  const jsonl = files.filter(file => /\.jsonl$/i.test(file.name));
  if (!hasMain && jsonl.length > 1) fail("duplicate_files");
  if (!hasMain && !jsonl.length && files.some(file => /\.backup$/i.test(file.name))) fail("legacy");
  const plain = !hasMain && jsonl.length === 1;
  if (plain) await openJsonl(jsonl[0], model, stats, options);
  else await openV2(files, key, model, stats, options);
  await sourceIdentity(model, options);
  checked(options.signal);
  finalize(model, stats);
  stats.stage = "complete";
  return { model, media: indexMedia(files, plain), stats, partial: omits(stats) > 0 };
}

const supportedMedia = new Set([
  "image/png", "image/jpeg", "image/webp", "image/gif", "image/avif",
  "video/mp4", "video/webm", "video/quicktime", "video/3gpp",
  "audio/mpeg", "audio/mp4", "audio/aac", "audio/ogg", "audio/wav", "audio/webm", "audio/x-m4a", "audio/amr", "audio/flac"
]);
const opaqueType = "application/octet-stream";
function mediaType(type) {
  const lower = typeof type === "string" ? type.toLowerCase() : "";
  return supportedMedia.has(lower) ? lower : opaqueType;
}

async function readMedia(pointer, media, { signal, text = false } = {}) {
  checked(signal);
  if (!media || !pointer?.locatorInfo) return { reason: "missing" };
  const locator = pointer.locatorInfo, key = asBytes(locator.localKey), hash = asBytes(locator.plaintextHash);
  if (hash.length !== 32 || (!media.plain && key.length !== 64)) return { reason: "invalid" };
  const id = hex(hash);
  const name = media.plain ? id : hex(new Uint8Array(await crypto.subtle.digest("SHA-256", concat(hash, key))));
  if (media.ambiguous.has(name)) return { reason: "ambiguous" };
  const file = media.entries.get(name);
  if (!file) return { reason: "missing" };
  const limit = text ? limits.text : limits.media;
  if (file.size > limit + (media.plain ? 0 : 64)) return { reason: "size" };
  try {
    checked(signal);
    const bytes = new Uint8Array(await file.arrayBuffer());
    let plain = bytes;
    checked(signal);
    if (!media.plain) {
      if (bytes.length < 64 || (bytes.length - 48) % 16) return { reason: "invalid" };
      if (!(await hmacOk(key.subarray(32), bytes.subarray(0, -32), bytes.subarray(-32)))) return { reason: "integrity" };
      checked(signal);
      const decrypted = await cbcRaw(key.subarray(0, 32), bytes.subarray(0, 16), bytes.subarray(16, -32));
      const size = Number(locator.size);
      if (size > decrypted.length) return { reason: "invalid" };
      plain = size > 0 ? decrypted.subarray(0, size) : stripPkcs7(decrypted);
    }
    checked(signal);
    if (plain.length > limit) return { reason: "size" };
    if (hex(new Uint8Array(await crypto.subtle.digest("SHA-256", plain))) !== id) return { reason: "integrity" };
    checked(signal);
    return { blob: new Blob([plain], { type: text ? "text/plain" : mediaType(pointer.contentType) }), id };
  } catch (error) {
    checked(signal);
    return { reason: "invalid" };
  }
}

function getEntries(transfer) {
  return Array.from(transfer.items || []).map(item => item.webkitGetAsEntry?.()).filter(Boolean);
}
async function droppedFiles(transfer, signal) {
  const entries = getEntries(transfer);
  if (!entries.length) return Array.from(transfer.files || []);
  const result = [];
  async function walk(entry, path, depth) {
    checked(signal);
    if (depth > 20 || result.length >= limits.files) fail("too_many_files");
    if (entry.isFile) {
      const file = await new Promise((resolve, reject) => entry.file(resolve, reject));
      checked(signal);
      result.push(Object.assign(file, { _path: path + file.name }));
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      for (;;) {
        const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
        if (!batch.length) break;
        for (const child of batch) await walk(child, path + entry.name + "/", depth + 1);
      }
    }
  }
  for (const entry of entries) await walk(entry, "", 0);
  return result;
}

globalThis.LanterneBackup = Object.freeze({ open, readMedia, droppedFiles, createStats, omits, safeCode, limits, normAEP, hex, asBytes, pause, newModel });
})();
