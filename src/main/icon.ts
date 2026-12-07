import { deflateSync } from 'node:zlib'

type RGB = [number, number, number]

const COLORS = {
  transparent: [0, 0, 0, 0] as const,
  outline: [58, 36, 21, 255] as const,
  fur: [232, 163, 61, 255] as const,
  furDark: [196, 124, 36, 255] as const,
  furLight: [248, 207, 120, 255] as const,
  patch: [255, 230, 176, 255] as const,
  nose: [42, 26, 16, 255] as const,
  eye: [36, 22, 12, 255] as const,
  tongue: [239, 111, 122, 255] as const,
  collar: [217, 79, 79, 255] as const,
  gold: [255, 203, 77, 255] as const
}

const BASE = 32

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i]
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type: string, data: Buffer): Buffer {
  const typeBuffer = Buffer.from(type, 'ascii')
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const crcBuffer = Buffer.alloc(4)
  crcBuffer.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0)
  return Buffer.concat([length, typeBuffer, data, crcBuffer])
}

function setPixel(pixels: Uint8Array, x: number, y: number, color: readonly number[]): void {
  if (x < 0 || y < 0 || x >= BASE || y >= BASE) return
  const index = (y * BASE + x) * 4
  pixels[index] = color[0]
  pixels[index + 1] = color[1]
  pixels[index + 2] = color[2]
  pixels[index + 3] = color[3]
}

function fillRect(
  pixels: Uint8Array,
  x: number,
  y: number,
  width: number,
  height: number,
  color: readonly number[]
): void {
  for (let py = y; py < y + height; py += 1) {
    for (let px = x; px < x + width; px += 1) {
      setPixel(pixels, px, py, color)
    }
  }
}

function ellipse(
  pixels: Uint8Array,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: readonly number[]
): void {
  for (let y = -ry; y <= ry; y += 1) {
    const ratio = 1 - (y * y) / (ry * ry)
    if (ratio < 0) continue
    const span = Math.floor(rx * Math.sqrt(ratio))
    fillRect(pixels, cx - span, cy + y, span * 2 + 1, 1, color)
  }
}

function outlinedEllipse(
  pixels: Uint8Array,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: readonly number[],
  outline: readonly number[] = COLORS.outline
): void {
  ellipse(pixels, cx, cy, rx + 1, ry + 1, outline)
  ellipse(pixels, cx, cy, rx, ry, fill)
}

function drawBaseIcon(): Uint8Array {
  const pixels = new Uint8Array(BASE * BASE * 4)

  // Orejas detrás de la cabeza.
  outlinedEllipse(pixels, 7, 16, 4, 7, COLORS.furDark)
  outlinedEllipse(pixels, 25, 16, 4, 7, COLORS.furDark)

  // Cabeza.
  outlinedEllipse(pixels, 16, 16, 10, 9, COLORS.fur)
  ellipse(pixels, 16, 11, 7, 3, COLORS.furLight)
  ellipse(pixels, 16, 22, 8, 3, COLORS.furDark)

  // Hocico.
  outlinedEllipse(pixels, 18, 21, 6, 4, COLORS.patch)
  fillRect(pixels, 19, 18, 5, 3, COLORS.nose)
  fillRect(pixels, 20, 19, 2, 1, COLORS.furLight)

  // Ojos.
  fillRect(pixels, 11, 14, 3, 3, COLORS.eye)
  fillRect(pixels, 19, 14, 3, 3, COLORS.eye)
  fillRect(pixels, 12, 14, 1, 1, COLORS.furLight)
  fillRect(pixels, 20, 14, 1, 1, COLORS.furLight)

  // Lengua.
  fillRect(pixels, 19, 23, 3, 3, COLORS.tongue)
  fillRect(pixels, 20, 23, 1, 2, COLORS.furLight)

  // Collar y placa.
  fillRect(pixels, 7, 26, 18, 3, COLORS.outline)
  fillRect(pixels, 8, 26, 16, 2, COLORS.collar)
  fillRect(pixels, 15, 27, 3, 3, COLORS.gold)

  return pixels
}

function scalePixels(source: Uint8Array, size: number): Uint8Array {
  const output = new Uint8Array(size * size * 4)
  const factor = size / BASE

  for (let y = 0; y < size; y += 1) {
    const sy = Math.floor(y / factor)
    for (let x = 0; x < size; x += 1) {
      const sx = Math.floor(x / factor)
      const sourceIndex = (sy * BASE + sx) * 4
      const targetIndex = (y * size + x) * 4
      output[targetIndex] = source[sourceIndex]
      output[targetIndex + 1] = source[sourceIndex + 1]
      output[targetIndex + 2] = source[sourceIndex + 2]
      output[targetIndex + 3] = source[sourceIndex + 3]
    }
  }

  return output
}

export function createIconPng(size = 32): Buffer {
  const pixels = scalePixels(drawBaseIcon(), size)
  const rowLength = size * 4 + 1
  const raw = Buffer.alloc(rowLength * size)

  for (let y = 0; y < size; y += 1) {
    raw[y * rowLength] = 0
    for (let x = 0; x < size; x += 1) {
      const sourceIndex = (y * size + x) * 4
      const targetIndex = y * rowLength + 1 + x * 4
      raw[targetIndex] = pixels[sourceIndex]
      raw[targetIndex + 1] = pixels[sourceIndex + 1]
      raw[targetIndex + 2] = pixels[sourceIndex + 2]
      raw[targetIndex + 3] = pixels[sourceIndex + 3]
    }
  }

  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8
  header[9] = 6
  header[10] = 0
  header[11] = 0
  header[12] = 0

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ])
}
