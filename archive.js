const MB = 1000 * 1000;
const decoder = new TextDecoder("utf-8", { fatal: true });

export async function readProjectArchive(file) {
  if (!file.name.toLowerCase().endsWith(".nl3d") || !file.size || file.size > 50 * MB) {
    throw new Error("Kies een .nl3d-bestand van maximaal 50 MB.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const u16 = offset => view.getUint16(offset, true);
  const u32 = offset => view.getUint32(offset, true);
  const invalid = () => new Error("Het bestand is geen geldig openbaar NL3D-project.");
  let end = bytes.length - 22;
  while (end >= Math.max(0, bytes.length - 65557) &&
         (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== bytes.length)) end--;
  if (end < Math.max(0, bytes.length - 65557) || u16(end + 4) || u16(end + 6) ||
      u16(end + 8) !== u16(end + 10) || u32(end + 16) + u32(end + 12) !== end) throw invalid();

  const directoryStart = u32(end + 16);
  let cursor = directoryStart;
  let uncompressed = 0;
  let project;
  let protectedArchive;
  const aesMethod = (start, end) => {
    let extra = start;
    while (extra + 4 <= end) {
      const length = u16(extra + 2);
      if (extra + 4 + length > end) throw invalid();
      if (u16(extra) === 0x9901) {
        if (length !== 7 || ![1, 2].includes(u16(extra + 4)) ||
            u16(extra + 6) !== 0x4541 || bytes[extra + 8] !== 3) throw invalid();
        return u16(extra + 9);
      }
      extra += 4 + length;
    }
    throw invalid();
  };
  const seen = new Set();
  for (let i = 0; i < u16(end + 10); i++) {
    if (cursor + 46 > end || u32(cursor) !== 0x02014b50) throw invalid();
    const flags = u16(cursor + 8);
    const method = u16(cursor + 10);
    let compressed = u32(cursor + 20);
    let size = u32(cursor + 24);
    const nameSize = u16(cursor + 28);
    let local = u32(cursor + 42);
    const nameStart = cursor + 46;
    const extraStart = nameStart + nameSize;
    const extraEnd = extraStart + u16(cursor + 30);
    cursor = extraEnd + u16(cursor + 32);
    if (cursor > end) throw invalid();
    const encrypted = Boolean(flags & 1);
    protectedArchive ??= encrypted;
    if (encrypted !== protectedArchive || (encrypted && method !== 99)) throw invalid();
    const compression = encrypted ? aesMethod(extraStart, extraEnd) : method;
    if (![0, 8].includes(compression)) throw invalid();

    // Twin exports can put entry sizes in ZIP64 extra fields even for small archives.
    if ([size, compressed, local].includes(0xffffffff)) {
      let extra = extraStart;
      while (extra + 4 <= extraEnd && u16(extra) !== 1) extra += 4 + u16(extra + 2);
      if (extra + 4 > extraEnd || extra + 4 + u16(extra + 2) > extraEnd) throw invalid();
      const zip64End = extra + 4 + u16(extra + 2);
      let value = extra + 4;
      const readSize = () => {
        if (value + 8 > zip64End) throw invalid();
        const length = Number(view.getBigUint64(value, true));
        value += 8;
        if (!Number.isSafeInteger(length)) throw invalid();
        return length;
      };
      if (size === 0xffffffff) size = readSize();
      if (compressed === 0xffffffff) compressed = readSize();
      if (local === 0xffffffff) local = readSize();
    }
    if (local + 30 > directoryStart || u32(local) !== 0x04034b50) throw invalid();

    let name;
    try { name = decoder.decode(bytes.subarray(nameStart, nameStart + nameSize)); }
    catch { throw invalid(); }
    const normalized = name.toLowerCase();
    const dataStart = local + 30 + u16(local + 26) + u16(local + 28);
    if (!name || /[. ]$/u.test(name) || /[<>:"/\\|?*\x00-\x1f]/u.test(name) ||
        /^(?:CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|(?:COM|LPT)[1-9¹²³]) *(?:\.|$)/iu.test(name) ||
        seen.has(normalized) || u16(local + 6) !== flags || u16(local + 8) !== method ||
        u16(local + 26) !== nameSize || dataStart + compressed > directoryStart ||
        !bytes.subarray(nameStart, nameStart + nameSize).every((byte, j) => byte === bytes[local + 30 + j])) throw invalid();

    if (encrypted && (compressed < 28 || aesMethod(local + 30 + nameSize, dataStart) !== compression))
      throw invalid();

    seen.add(normalized);
    uncompressed += size;
    if (uncompressed > 500 * MB) throw new Error("Het uitgepakte project is groter dan 500 MB.");
    if (name === "project.json") {
      if (size > 10 * MB || (compression === 0 && compressed !== size + (encrypted ? 28 : 0)))
        throw invalid();
      project = { data: bytes.subarray(dataStart, dataStart + compressed), method: compression, size };
    }
  }
  if (cursor !== end || !project) throw invalid();

  // Twin checks the encrypted project contents after the visitor enters the password.
  if (protectedArchive) return bytes;

  try {
    let payload = project.data;
    if (project.method === 8) {
      const reader = new Blob([payload]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
      payload = new Uint8Array(project.size);
      let offset = 0;
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          if (offset + value.length > payload.length) throw invalid();
          payload.set(value, offset);
          offset += value.length;
        }
      } finally {
        await reader.cancel();
      }
      if (offset !== payload.length) throw invalid();
    }
    const { rootLayer } = JSON.parse(decoder.decode(payload));
    if (!rootLayer || typeof rootLayer !== "object" || Array.isArray(rootLayer)) throw invalid();
  } catch {
    throw invalid();
  }
  return bytes;
}
