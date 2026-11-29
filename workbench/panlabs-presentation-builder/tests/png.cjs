// The suite's PNG reader (#274, moved out of check-deck by #280 so the reference comparison
// reads pixels the same way): small enough to keep the suite free of npm -- 8-bit RGB or
// RGBA, the five scanline filters, no interlace, nothing else. That is all
// Page.captureScreenshot writes, and all the approved captures under decks/*/approved/ hold.
//
//   const { readPng } = require('./png.cjs');
//   readPng(file) => { width, height, channels, data, pixel }
//
//   data      the unfiltered pixels, row after row, `channels` bytes each (3 or 4)
//   pixel     (x, y) => [r, g, b]; null when the file is not an 8-bit RGB or RGBA PNG
const fs = require('fs');
const zlib = require('zlib');

function readPng(file) {
  const buf = fs.readFileSync(file);
  let pos = 8; let width = 0; let height = 0; let depth = 0; let colorType = 0;
  const idat = [];
  while (pos < buf.length) {
    const length = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + length);
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); depth = data[8]; colorType = data[9]; }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + length;
  }
  const channels = { 2: 3, 6: 4 }[colorType];
  if (depth !== 8 || !channels) return { width, height, channels: 0, data: null, pixel: null };
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? px[y * stride + x - channels] : 0;
      const b = y > 0 ? px[(y - 1) * stride + x] : 0;
      const c = x >= channels && y > 0 ? px[(y - 1) * stride + x - channels] : 0;
      let v = line[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      px[y * stride + x] = v & 0xff;
    }
  }
  return {
    width, height, channels, data: px,
    pixel: (x, y) => { const i = y * stride + x * channels; return [px[i], px[i + 1], px[i + 2]]; },
  };
}

module.exports = { readPng };
