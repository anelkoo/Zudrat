import { readFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { Resvg } from '@resvg/resvg-js'

// ---------- images: { w, h, px: Uint8Array of rgba }

export const image = (w, h) => ({ w, h, px: new Uint8Array(w * h * 4) })
export const get = (img, x, y) => (x < 0 || y < 0 || x >= img.w || y >= img.h ? null : [...img.px.subarray((y * img.w + x) * 4, (y * img.w + x) * 4 + 4)])
export const set = (img, x, y, [r, g, b, a = 255]) => img.px.set([r, g, b, a], (y * img.w + x) * 4)
export const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))

export function png({ w, h, px }) {
  const table = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
    return n >>> 0
  })
  const crc = (buf) => ~buf.reduce((c, b) => table[(c ^ b) & 255] ^ (c >>> 8), 0xffffffff) >>> 0
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0)
    body.copy(out, 4)
    out.writeUInt32BE(crc(body), body.length + 4)
    return out
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w, 0)
  head.writeUInt32BE(h, 4)
  head.set([8, 6, 0, 0, 0], 8)
  const rows = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) rows.set(px.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}

/** Reads a png or jpg by letting resvg draw it at its own size. */
export function read(file) {
  const data = readFileSync(file)
  const isPng = data[0] === 0x89
  let w = 0
  let h = 0
  if (isPng) [w, h] = [data.readUInt32BE(16), data.readUInt32BE(20)]
  else
    // walk through the jpg segments up to the one with the size
    for (let at = 2; !w; at += 2 + data.readUInt16BE(at + 2))
      if (data[at + 1] >= 0xc0 && data[at + 1] <= 0xc3) [h, w] = [data.readUInt16BE(at + 5), data.readUInt16BE(at + 7)]
  const href = `data:image/${isPng ? 'png' : 'jpeg'};base64,${data.toString('base64')}`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><image href="${href}" width="${w}" height="${h}" image-rendering="optimizeSpeed"/></svg>`
  return { w, h, px: new Uint8Array(new Resvg(svg).render().pixels) }
}
