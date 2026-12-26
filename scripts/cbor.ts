// The part of CBOR a module describes itself in: numbers, text, bytes, lists, maps, true, false and null.
export function cbor(b: Uint8Array): unknown {
  let i = 0;
  const v = new DataView(b.buffer, b.byteOffset);
  const size = (n: number) => {
    if (n < 24) return n;
    const at = i, w = 1 << (n - 24);
    i += w;
    return w === 1 ? v.getUint8(at) : w === 2 ? v.getUint16(at) : w === 4 ? v.getUint32(at) : Number(v.getBigUint64(at));
  };
  const one = (): unknown => {
    const h = b[i++], n = h & 31;
    switch (h >> 5) {
      case 0: return size(n);
      case 1: return -1 - size(n);
      case 2: { const l = size(n); i += l; return b.slice(i - l, i); }
      case 3: { const l = size(n); i += l; return new TextDecoder().decode(b.subarray(i - l, i)); }
      case 4: { const l = size(n); return Array.from({ length: l }, one); }
      case 5: { const l = size(n); return Object.fromEntries(Array.from({ length: l }, () => [String(one()), one()])); }
      case 7: if (n === 20 || n === 21) return n === 21; if (n === 22) return null; if (n === 27) { i += 8; return v.getFloat64(i - 8); }
    }
    throw new Error(`CBOR: ${h} at ${i - 1}`);
  };
  return one();
}
