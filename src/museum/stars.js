// A single static layer behind the transparent scene, with no idle render loop.
export function drawStars(canvas) {
  const w = (canvas.width = 2048)
  const h = (canvas.height = 1440)
  const ctx = canvas.getContext('2d')
  let seed = 9872
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 1650; i++) {
    const x = random() * w,
      y = random() * h
    const r = 0.45 + Math.pow(random(), 6) * 1.55
    ctx.fillStyle = random() < 0.18 ? '#ffdda3' : '#d4eaff'
    ctx.globalAlpha = 0.25 + random() * 0.7
    ctx.shadowColor = '#87bbff'
    ctx.shadowBlur = r > 1.7 ? 8 : 0
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    if (r > 1.93) {
      ctx.fillRect(x - 0.5, y - 7, 1, 14)
      ctx.fillRect(x - 5, y - 0.5, 10, 1)
    }
  }
}
