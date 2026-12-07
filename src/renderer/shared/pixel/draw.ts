import type {
  Direction,
  PetAccessories,
  PetPalette,
  PetState
} from '@shared/types'

const SIZE = 32
const TAG_COLOR = '#ffd166'
const GLASSES_COLOR = '#2f2f2f'
const SHADOW_COLOR = 'rgba(0, 0, 0, 0.16)'

interface Shape {
  cx: number
  cy: number
  rx: number
  ry: number
}

interface HeadOptions {
  happy?: boolean
  sleeping?: boolean
  blink?: boolean
  wideEyes?: boolean
  earUp?: boolean
  tongue?: boolean
}

export interface DogRenderOptions {
  state: PetState
  direction: Direction
  time: number
  palette: PetPalette
  accessories: PetAccessories
  blink: boolean
}

function fill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string
): void {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height))
}

function pixelEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string
): void {
  if (rx <= 0 || ry <= 0) return
  for (let y = -ry; y <= ry; y += 1) {
    const ratio = 1 - (y * y) / (ry * ry)
    if (ratio < 0) continue
    const span = Math.floor(rx * Math.sqrt(ratio))
    fill(ctx, cx - span, cy + y, span * 2 + 1, 1, color)
  }
}

function outlinedEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fillColor: string,
  outlineColor: string
): void {
  pixelEllipse(ctx, cx, cy, rx + 1, ry + 1, outlineColor)
  pixelEllipse(ctx, cx, cy, rx, ry, fillColor)
}

function pixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1
): void {
  let x = Math.round(x0)
  let y = Math.round(y0)
  const endX = Math.round(x1)
  const endY = Math.round(y1)
  const dx = Math.abs(endX - x)
  const sx = x < endX ? 1 : -1
  const dy = -Math.abs(endY - y)
  const sy = y < endY ? 1 : -1
  let error = dx + dy
  const offset = Math.floor(thickness / 2)

  for (let guard = 0; guard < 64; guard += 1) {
    fill(ctx, x - offset, y - offset, thickness, thickness, color)
    if (x === endX && y === endY) break
    const doubled = 2 * error
    if (doubled >= dy) {
      error += dy
      x += sx
    }
    if (doubled <= dx) {
      error += dx
      y += sy
    }
  }
}

function darken(hex: string, amount: number): string {
  const value = Number.parseInt(hex.replace('#', ''), 16)
  if (!Number.isFinite(value)) return hex
  const r = Math.min(255, Math.max(0, Math.round(((value >> 16) & 255) * (1 - amount))))
  const g = Math.min(255, Math.max(0, Math.round(((value >> 8) & 255) * (1 - amount))))
  const b = Math.min(255, Math.max(0, Math.round((value & 255) * (1 - amount))))
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

function rimShade(
  ctx: CanvasRenderingContext2D,
  shape: Shape,
  topColor: string,
  bottomColor: string
): void {
  for (let x = -shape.rx; x <= shape.rx; x += 1) {
    const ratio = 1 - (x * x) / (shape.rx * shape.rx)
    if (ratio < 0) continue
    const y = Math.floor(shape.ry * Math.sqrt(ratio))
    fill(ctx, shape.cx + x, shape.cy - y + 1, 1, 1, topColor)
    fill(ctx, shape.cx + x, shape.cy + y - 1, 1, 1, bottomColor)
  }
}

function drawShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  alpha = SHADOW_COLOR
): void {
  ctx.save()
  ctx.fillStyle = alpha
  pixelEllipse(ctx, cx, cy, rx, 2, alpha)
  ctx.restore()
}

function drawTail(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  ctrlX: number,
  ctrlY: number,
  tipX: number,
  tipY: number,
  palette: PetPalette,
  time: number,
  speed: number,
  amplitude: number
): void {
  const wag = Math.sin(time * speed) * amplitude
  const tip = { x: tipX + wag, y: tipY + Math.cos(time * speed) * amplitude * 0.35 }
  const ctrl = { x: ctrlX + wag * 0.35, y: ctrlY }
  const steps = 10
  let previous = { x: baseX, y: baseY }

  for (let step = 1; step <= steps; step += 1) {
    const t = step / steps
    const inverse = 1 - t
    const x = inverse * inverse * baseX + 2 * inverse * t * ctrl.x + t * t * tip.x
    const y = inverse * inverse * baseY + 2 * inverse * t * ctrl.y + t * t * tip.y
    pixelLine(ctx, previous.x, previous.y, x, y, palette.outline, 4)
    previous = { x, y }
  }

  previous = { x: baseX, y: baseY }
  for (let step = 1; step <= steps; step += 1) {
    const t = step / steps
    const inverse = 1 - t
    const x = inverse * inverse * baseX + 2 * inverse * t * ctrl.x + t * t * tip.x
    const y = inverse * inverse * baseY + 2 * inverse * t * ctrl.y + t * t * tip.y
    pixelLine(ctx, previous.x, previous.y, x, y, palette.fur, 2)
    previous = { x, y }
  }

  fill(ctx, tip.x - 1, tip.y - 1, 2, 2, palette.furLight)
}

function drawLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  footX: number,
  footY: number,
  palette: PetPalette,
  front = false
): void {
  pixelLine(ctx, hipX, hipY, footX, footY, palette.outline, 4)
  pixelLine(ctx, hipX, hipY, footX, footY, palette.fur, 2)
  fill(ctx, footX - 2, footY - 1, 4, 2, palette.outline)
  fill(ctx, footX - 1, footY - 1, 2, 1, palette.patch)
  if (front) {
    fill(ctx, footX - 1, footY - 2, 1, 1, palette.furLight)
  }
}

function drawSpots(ctx: CanvasRenderingContext2D, body: Shape, palette: PetPalette): void {
  fill(ctx, body.cx - 5, body.cy - 2, 2, 1, palette.spot)
  fill(ctx, body.cx - 2, body.cy + 2, 1, 1, palette.spot)
  fill(ctx, body.cx + 2, body.cy - 2, 2, 1, palette.spot)
  fill(ctx, body.cx - 7, body.cy + 1, 1, 1, palette.spot)
}

function drawBody(ctx: CanvasRenderingContext2D, body: Shape, palette: PetPalette): void {
  outlinedEllipse(ctx, body.cx, body.cy, body.rx, body.ry, palette.fur, palette.outline)
  rimShade(ctx, body, palette.furLight, palette.furDark)
  drawSpots(ctx, body, palette)
  pixelEllipse(
    ctx,
    body.cx + Math.round(body.rx * 0.55),
    body.cy + 1,
    2,
    Math.max(1, body.ry - 2),
    palette.patch
  )
  fill(ctx, body.cx - 2, body.cy + body.ry - 2, 4, 1, palette.furDark)
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  head: Shape,
  palette: PetPalette,
  options: HeadOptions
): void {
  const eyeX = head.cx + 1
  const eyeY = head.cy - 1

  if (options.sleeping || options.blink) {
    fill(ctx, eyeX, eyeY + 1, 3, 1, palette.eye)
    return
  }

  if (options.happy) {
    fill(ctx, eyeX, eyeY + 1, 1, 1, palette.eye)
    fill(ctx, eyeX + 1, eyeY, 1, 1, palette.eye)
    fill(ctx, eyeX + 2, eyeY + 1, 1, 1, palette.eye)
    return
  }

  if (options.wideEyes) {
    fill(ctx, eyeX - 1, eyeY - 1, 4, 4, palette.outline)
    fill(ctx, eyeX, eyeY, 2, 3, '#ffffff')
    fill(ctx, eyeX, eyeY, 2, 2, palette.eye)
    fill(ctx, eyeX, eyeY, 1, 1, '#ffffff')
    return
  }

  fill(ctx, eyeX, eyeY, 2, 2, palette.eye)
  fill(ctx, eyeX, eyeY, 1, 1, palette.furLight)
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  head: Shape,
  palette: PetPalette,
  options: HeadOptions
): void {
  if (options.earUp) {
    outlinedEllipse(
      ctx,
      head.cx - 4,
      head.cy - 5,
      3,
      3,
      palette.furDark,
      palette.outline
    )
    fill(ctx, head.cx - 5, head.cy - 7, 2, 2, palette.fur)
  } else {
    outlinedEllipse(
      ctx,
      head.cx - 6,
      head.cy + 1,
      3,
      5,
      palette.furDark,
      palette.outline
    )
    fill(ctx, head.cx - 7, head.cy, 2, 3, palette.fur)
  }

  outlinedEllipse(ctx, head.cx, head.cy, head.rx, head.ry, palette.fur, palette.outline)
  rimShade(ctx, head, palette.furLight, palette.furDark)

  pixelEllipse(ctx, head.cx + 4, head.cy + 3, 3, 2, palette.patch)
  fill(ctx, head.cx + 2, head.cy + 5, 4, 1, palette.outline)

  drawEye(ctx, head, palette, options)

  fill(ctx, head.cx + 6, head.cy + 2, 2, 2, palette.nose)
  fill(ctx, head.cx + 6, head.cy + 2, 1, 1, palette.furLight)

  if (options.tongue || options.happy) {
    fill(ctx, head.cx + 5, head.cy + 5, 2, 2, palette.tongue)
    fill(ctx, head.cx + 5, head.cy + 6, 2, 1, darken(palette.tongue, 0.2))
  } else {
    fill(ctx, head.cx + 6, head.cy + 4, 1, 1, palette.outline)
    fill(ctx, head.cx + 5, head.cy + 5, 1, 1, palette.outline)
  }
}

function drawHeadAccessories(
  ctx: CanvasRenderingContext2D,
  head: Shape,
  palette: PetPalette,
  accessories: PetAccessories
): void {
  if (accessories.hat !== 'none') {
    const hatX = head.cx - 3
    const hatY = head.cy - head.ry - 2

    if (accessories.hat === 'cap') {
      fill(ctx, hatX, hatY, 6, 4, palette.outline)
      fill(ctx, hatX + 1, hatY + 1, 4, 2, accessories.hatColor)
      fill(ctx, hatX + 1, hatY + 1, 2, 1, darken(accessories.hatColor, -0.18))
      fill(ctx, hatX - 1, hatY + 3, 8, 2, palette.outline)
      fill(ctx, hatX, hatY + 3, 6, 1, darken(accessories.hatColor, 0.12))
      fill(ctx, hatX + 3, hatY - 1, 1, 1, accessories.hatColor)
    } else if (accessories.hat === 'tophat') {
      fill(ctx, hatX + 1, hatY, 5, 6, palette.outline)
      fill(ctx, hatX + 2, hatY + 1, 3, 4, accessories.hatColor)
      fill(ctx, hatX + 2, hatY + 4, 3, 1, darken(accessories.hatColor, 0.25))
      fill(ctx, hatX - 1, hatY + 5, 8, 2, palette.outline)
      fill(ctx, hatX, hatY + 5, 6, 1, darken(accessories.hatColor, 0.1))
    } else if (accessories.hat === 'crown') {
      fill(ctx, hatX, hatY + 3, 6, 3, palette.outline)
      fill(ctx, hatX + 1, hatY + 4, 4, 1, accessories.hatColor)
      fill(ctx, hatX + 1, hatY + 1, 1, 2, accessories.hatColor)
      fill(ctx, hatX + 3, hatY, 1, 3, accessories.hatColor)
      fill(ctx, hatX + 5, hatY + 1, 1, 2, accessories.hatColor)
      fill(ctx, hatX + 1, hatY + 4, 1, 1, palette.furLight)
    }
  }

  if (accessories.glasses !== 'none') {
    const eyeX = head.cx + 1
    const eyeY = head.cy - 1

    if (accessories.glasses === 'sun') {
      fill(ctx, eyeX - 1, eyeY - 1, 4, 4, palette.outline)
      fill(ctx, eyeX, eyeY, 2, 2, GLASSES_COLOR)
      fill(ctx, eyeX, eyeY, 1, 1, '#9ca3af')
      fill(ctx, eyeX - 3, eyeY, 2, 1, palette.outline)
    } else {
      fill(ctx, eyeX - 1, eyeY - 1, 3, 3, palette.outline)
      fill(ctx, eyeX, eyeY, 1, 1, '#e5e7eb')
      fill(ctx, eyeX - 3, eyeY, 2, 1, palette.outline)
    }
  }
}

function drawCollar(
  ctx: CanvasRenderingContext2D,
  head: Shape,
  palette: PetPalette,
  accessories: PetAccessories
): void {
  const x = head.cx - 4
  const y = Math.min(head.cy + 5, 26)

  if (accessories.collar) {
    fill(ctx, x - 1, y - 1, 7, 4, palette.outline)
    fill(ctx, x, y, 5, 2, accessories.collarColor)
    fill(ctx, x, y, 5, 1, darken(accessories.collarColor, -0.15))
    fill(ctx, x + 2, y + 2, 2, 2, TAG_COLOR)
    fill(ctx, x + 2, y + 2, 1, 1, '#fff3c4')
  }

  if (accessories.bandana) {
    fill(ctx, x - 1, y + 1, 8, 4, palette.outline)
    fill(ctx, x, y + 2, 6, 1, accessories.bandanaColor)
    fill(ctx, x + 1, y + 3, 4, 1, accessories.bandanaColor)
    fill(ctx, x + 2, y + 4, 2, 1, accessories.bandanaColor)
    fill(ctx, x + 1, y + 1, 2, 2, darken(accessories.bandanaColor, 0.18))
  }

  if (accessories.bow) {
    fill(ctx, x - 3, y + 1, 3, 3, palette.outline)
    fill(ctx, x + 4, y + 1, 3, 3, palette.outline)
    fill(ctx, x - 2, y + 1, 2, 2, accessories.bowColor)
    fill(ctx, x + 4, y + 1, 2, 2, accessories.bowColor)
    fill(ctx, x + 1, y + 1, 2, 3, darken(accessories.bowColor, 0.25))
  }
}

function drawStanding(
  ctx: CanvasRenderingContext2D,
  time: number,
  palette: PetPalette,
  accessories: PetAccessories,
  options: { walk: boolean; happy: boolean; bark: boolean; blink: boolean }
): void {
  const phase = options.walk ? (time * 6.5) % 1 : 0
  const frame = Math.floor(phase * 4) % 4
  const swing = options.walk ? [-2, 0, 2, 0][frame] : 0
  const bob = options.walk ? (frame % 2 === 0 ? 0 : -1) : Math.sin(time * 2.2) > 0.55 ? -1 : 0
  const jump = options.happy ? Math.round(Math.abs(Math.sin(time * 9)) * 2) : 0
  const lift = bob - jump

  const body: Shape = { cx: 14, cy: 19 + lift, rx: 8, ry: 5 }
  const head: Shape = { cx: 24, cy: 13 + lift, rx: 6, ry: 6 }

  drawShadow(ctx, 15, 30, 7, jump > 0 ? 'rgba(0, 0, 0, 0.1)' : SHADOW_COLOR)
  drawTail(
    ctx,
    7,
    18 + lift,
    2,
    13 + lift,
    1,
    8 + lift,
    palette,
    time,
    options.happy ? 13 : 7,
    options.happy ? 2 : 1
  )

  drawLeg(ctx, 11, 22 + lift, 9 - swing, 28 + lift, palette)
  drawLeg(ctx, 15, 22 + lift, 13 + swing, 28 + lift, palette)

  drawBody(ctx, body, palette)

  drawLeg(ctx, 19, 22 + lift, 20 + swing, 28 + lift, palette, true)
  drawLeg(ctx, 22, 22 + lift, 23 - swing, 28 + lift, palette, true)

  drawCollar(ctx, head, palette, accessories)
  drawHead(ctx, head, palette, {
    happy: options.happy,
    blink: options.blink,
    tongue: options.happy || options.bark
  })
  drawHeadAccessories(ctx, head, palette, accessories)
}

function drawSitting(
  ctx: CanvasRenderingContext2D,
  time: number,
  palette: PetPalette,
  accessories: PetAccessories,
  blink: boolean
): void {
  const breathe = Math.sin(time * 2.1) > 0.5 ? -1 : 0
  const body: Shape = { cx: 15, cy: 20 + breathe, rx: 7, ry: 6 }
  const head: Shape = { cx: 23, cy: 12 + breathe, rx: 6, ry: 6 }

  drawShadow(ctx, 16, 30, 7)
  drawTail(ctx, 9, 23, 3, 20, 2, 26, palette, time, 4, 1)

  outlinedEllipse(ctx, 12, 27, 4, 2, palette.fur, palette.outline)
  fill(ctx, 16, 28, 3, 1, palette.patch)

  drawBody(ctx, body, palette)

  drawLeg(ctx, 19, 23, 19, 28, palette, true)
  drawLeg(ctx, 21, 23, 22, 28, palette, true)

  drawCollar(ctx, head, palette, accessories)
  drawHead(ctx, head, palette, { blink })
  drawHeadAccessories(ctx, head, palette, accessories)
}

function drawSleeping(
  ctx: CanvasRenderingContext2D,
  time: number,
  palette: PetPalette,
  accessories: PetAccessories
): void {
  const breathe = Math.sin(time * 1.6) > 0.3 ? 0 : 1
  const body: Shape = { cx: 15, cy: 24 + breathe, rx: 10, ry: 4 }
  const head: Shape = { cx: 24, cy: 23 + breathe, rx: 5, ry: 4 }

  drawShadow(ctx, 16, 30, 9)
  drawTail(ctx, 7, 26, 3, 29, 12, 29, palette, time, 2, 1)

  drawBody(ctx, body, palette)
  fill(ctx, 11, 27, 3, 2, palette.patch)
  fill(ctx, 19, 27, 3, 2, palette.patch)

  drawCollar(ctx, head, palette, accessories)
  drawHead(ctx, head, palette, { sleeping: true })
  drawHeadAccessories(ctx, head, palette, accessories)
}

function drawHanging(
  ctx: CanvasRenderingContext2D,
  time: number,
  palette: PetPalette,
  accessories: PetAccessories,
  falling: boolean
): void {
  const sway = Math.round(Math.sin(time * 6) * 1)
  const body: Shape = {
    cx: 15,
    cy: falling ? 18 : 18,
    rx: falling ? 7 : 6,
    ry: falling ? 6 : 7
  }
  const head: Shape = {
    cx: falling ? 23 : 23,
    cy: falling ? 10 : 9,
    rx: 6,
    ry: falling ? 6 : 5
  }

  drawTail(
    ctx,
    9,
    19,
    falling ? 3 : 5,
    falling ? 15 : 24,
    falling ? 2 : 5 + sway,
    falling ? 11 : 29,
    palette,
    time,
    falling ? 8 : 5,
    1
  )

  if (falling) {
    drawLeg(ctx, 12, 23, 7, 28, palette)
    drawLeg(ctx, 16, 24, 12, 30, palette)
  } else {
    drawLeg(ctx, 12, 24, 10 + sway, 30, palette)
    drawLeg(ctx, 16, 24, 14 - sway, 30, palette)
  }

  drawBody(ctx, body, palette)

  if (falling) {
    drawLeg(ctx, 19, 24, 23, 29, palette, true)
    drawLeg(ctx, 22, 24, 26, 26, palette, true)
  } else {
    drawLeg(ctx, 19, 24, 21 - sway, 30, palette, true)
    drawLeg(ctx, 22, 24, 24 + sway, 29, palette, true)
  }

  drawCollar(ctx, head, palette, accessories)
  drawHead(ctx, head, palette, { wideEyes: true, earUp: true, tongue: falling })
  drawHeadAccessories(ctx, head, palette, accessories)
}

export function renderDog(
  ctx: CanvasRenderingContext2D,
  options: DogRenderOptions
): void {
  ctx.clearRect(0, 0, SIZE, SIZE)
  ctx.save()

  if (options.direction === 'left') {
    ctx.translate(SIZE, 0)
    ctx.scale(-1, 1)
  }

  switch (options.state) {
    case 'walk':
      drawStanding(ctx, options.time, options.palette, options.accessories, {
        walk: true,
        happy: false,
        bark: false,
        blink: options.blink
      })
      break
    case 'sit':
      drawSitting(ctx, options.time, options.palette, options.accessories, options.blink)
      break
    case 'sleep':
      drawSleeping(ctx, options.time, options.palette, options.accessories)
      break
    case 'happy':
      drawStanding(ctx, options.time, options.palette, options.accessories, {
        walk: false,
        happy: true,
        bark: false,
        blink: false
      })
      break
    case 'bark':
      drawStanding(ctx, options.time, options.palette, options.accessories, {
        walk: false,
        happy: false,
        bark: true,
        blink: false
      })
      break
    case 'drag':
      drawHanging(ctx, options.time, options.palette, options.accessories, false)
      break
    case 'fall':
      drawHanging(ctx, options.time, options.palette, options.accessories, true)
      break
    case 'idle':
    default:
      drawStanding(ctx, options.time, options.palette, options.accessories, {
        walk: false,
        happy: false,
        bark: false,
        blink: options.blink
      })
      break
  }

  ctx.restore()
}
