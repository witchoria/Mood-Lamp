// Decodes one Bluetooth Heart Rate Measurement packet (spec 0x2A37),
// the standard format chest straps and the WHOOP broadcast use.
// Takes a Buffer or DataView, returns { bpm, rr } where rr is a list of
// beat-to-beat gaps in milliseconds (often empty).

export const HEART_RATE_SERVICE = "180d";
export const HEART_RATE_MEASUREMENT = "2a37";

export function parseHeartRate(data) {
  const view = data instanceof DataView ? data : new DataView(data.buffer, data.byteOffset, data.byteLength);
  const flags = view.getUint8(0);
  let i = 1;
  const hr16 = flags & 0x01;
  const bpm = hr16 ? view.getUint16(i, true) : view.getUint8(i);
  i += hr16 ? 2 : 1;
  if (flags & 0x08) i += 2; // energy expended, which we skip
  const rr = [];
  if (flags & 0x10) {
    for (; i + 1 < view.byteLength; i += 2) {
      rr.push(Math.round((view.getUint16(i, true) / 1024) * 1000));
    }
  }
  return { bpm, rr };
}
