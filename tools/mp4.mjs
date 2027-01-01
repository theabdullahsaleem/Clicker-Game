// Smallest useful MP4 writer: one H.264 track, constant frame rate, index at the front.
const u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32BE(x >>> 0, i * 4)); return b; };
const u16 = (...v) => { const b = Buffer.alloc(v.length * 2); v.forEach((x, i) => b.writeUInt16BE(x, i * 2)); return b; };
const box = (type, ...p) => { const d = Buffer.concat(p); return Buffer.concat([u32(d.length + 8), Buffer.from(type, 'latin1'), d]); };
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000), Z = n => Buffer.alloc(n);
/** samples: [{ data: Buffer, key: boolean }], avcC: decoder configuration record */
export function mp4({ samples, avcC, width, height, fps }) {
  const n = samples.length, scale = fps * 1000, dur = n * 1000, ms = Math.round(n * 1000 / fps);
  const ftyp = box('ftyp', Buffer.from('isom'), u32(512), Buffer.from('isomiso2avc1mp41'));
  const entry = box('avc1', Z(6), u16(1), Z(16), u16(width, height), u32(0x480000, 0x480000, 0), u16(1), Z(32), u16(24, 0xffff), box('avcC', avcC));
  const keys = samples.flatMap((s, i) => s.key ? [i + 1] : []);
  const moov = at => box('moov', box('mvhd', u32(0, 0, 0, 1000, ms, 0x10000), u16(0x100), Z(10), MATRIX, Z(24), u32(2)),
    box('trak', box('tkhd', u32(3, 0, 0, 1, 0, ms), Z(8), u16(0, 0, 0, 0), MATRIX, u32(width * 65536, height * 65536)),
      box('mdia', box('mdhd', u32(0, 0, 0, scale, dur), u16(0x55c4, 0)), box('hdlr', u32(0, 0), Buffer.from('vide'), Z(12), Buffer.from('Video\0')),
        box('minf', box('vmhd', u32(1), Z(8)), box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))),
          box('stbl', box('stsd', u32(0, 1), entry), box('stts', u32(0, 1, n, 1000)), box('stss', u32(0, keys.length, ...keys)), box('stsc', u32(0, 1, 1, n, 1)), box('stsz', u32(0, 0, n, ...samples.map(s => s.data.length))), box('stco', u32(0, 1, at)))))));
  const at = ftyp.length + moov(0).length + 8;
  return Buffer.concat([ftyp, moov(at), box('mdat', ...samples.map(s => s.data))]);
}
