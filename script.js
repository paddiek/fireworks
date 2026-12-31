const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");

let width, height, dpr, horizonY;
let rockets = [];
let particles = [];
let wishPoints = [];
let yearPoints = [];
let familyPoints = [];
let buildings = [];
let layout = {};

const startTime = performance.now();

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  horizonY = height * 0.78;
  generateBuildings();

  const isMobile = width < 600;
  layout = {
    wishText: "Happy New Year",
    wishY: horizonY * 0.28,
    wishSize: isMobile ? Math.min(width * 0.095, 42) : Math.min(width * 0.075, 76),

    yearText: "2027",
    yearY: horizonY * 0.48,
    yearSize: isMobile ? Math.min(width * 0.22, 96) : Math.min(width * 0.16, 155),

    familyText: "from the Karimatsenga Family",
    familyY: horizonY * 0.63,
    familySize: isMobile ? Math.min(width * 0.056, 24) : Math.min(width * 0.04, 38)
  };

  wishPoints = createTextPoints(layout.wishText, layout.wishY, layout.wishSize, isMobile ? 2 : 4);
  yearPoints = createTextPoints(layout.yearText, layout.yearY, layout.yearSize, isMobile ? 3 : 5);
  familyPoints = createTextPoints(layout.familyText, layout.familyY, layout.familySize, isMobile ? 2 : 3);
}

window.addEventListener("resize", resize);

function generateBuildings() {
  buildings = [];
  let x = 0;
  while (x < width) {
    const w = 18 + Math.random() * 44;
    const h = 30 + Math.random() * (horizonY * 0.22);
    const windows = [];
    for (let wy = 10; wy < h - 8; wy += 12) {
      for (let wx = 5; wx < w - 6; wx += 9) {
        if (Math.random() > 0.45) {
          windows.push({ wx, wy, alpha: 0.3 + Math.random() * 0.55 });
        }
      }
    }
    buildings.push({ x, w, h, windows });
    x += w + (Math.random() > 0.85 ? 6 : 1);
  }
}

function createTextPoints(text, centerY, fontSize, step) {
  const off = document.createElement("canvas");
  off.width = width;
  off.height = height;
  const octx = off.getContext("2d");

  octx.fillStyle = "#ffffff";
  octx.font = `900 ${fontSize}px "Arial Black", Arial, sans-serif`;
  octx.textAlign = "center";
  octx.textBaseline = "middle";
  octx.fillText(text, width / 2, centerY);

  const data = octx.getImageData(0, 0, width, height).data;
  const pts = [];

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4 + 3;
      if (data[idx] > 160) {
        pts.push({
          x,
          y,
          phase: Math.random() * Math.PI * 2,
          size: step <= 2 ? 0.85 + Math.random() * 0.65 : 1 + Math.random() * 1.1,
          drift: 0.25
        });
      }
    }
  }
  return pts;
}

class Rocket {
  constructor() {
    this.x = Math.random() * width * 0.85 + width * 0.075;
    this.y = horizonY;
    this.targetY = Math.random() * horizonY * 0.5 + horizonY * 0.12;
    this.speed = 6 + Math.random() * 4;
    const palette = ["#fff6ef", "#ffcf68", "#c87dff", "#7cd4ff", "#ffe099"];
    this.color = palette[Math.floor(Math.random() * palette.length)];
    this.exploded = false;
  }

  update() {
    this.y -= this.speed;
    if (this.y <= this.targetY) {
      this.exploded = true;
      explode(this.x, this.y, this.color);
    }
  }

  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
  }
}

function explode(x, y, color) {
  const count = 65 + Math.floor(Math.random() * 35);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 4.5;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      alpha: 1,
      decay: 0.012 + Math.random() * 0.015,
      color,
      size: 1.2 + Math.random() * 1.8
    });
  }
}

let lastLaunch = 0;
function launch(t) {
  if (t - lastLaunch > 0.6) {
    rockets.push(new Rocket());
    if (Math.random() > 0.55) rockets.push(new Rocket());
    lastLaunch = t;
  }
}

function fireworks() {
  for (let i = rockets.length - 1; i >= 0; i--) {
    rockets[i].update();
    rockets[i].draw();
    if (rockets[i].exploded) rockets.splice(i, 1);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.vx *= 0.985;
    p.vy = p.vy * 0.985 + 0.04;
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= p.decay;

    if (p.alpha <= 0) {
      particles.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function glitter(points, text, centerY, fontSize, t, color) {
  const reveal = Math.min(1, (t - 3.8) / 1.4);

  // Subtle crisp base text so words stay sharp and readable
  ctx.save();
  ctx.globalAlpha = reveal * 0.72;
  ctx.font = `900 ${fontSize}px "Arial Black", Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.fillText(text, width / 2, centerY);
  ctx.restore();

  // Tight sparkling glitter dots on top
  ctx.save();
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    const sparkle = 0.4 + 0.6 * Math.sin(t * 7 + pt.phase);
    const alpha = reveal * sparkle;
    if (alpha < 0.25) continue;

    const px = pt.x + Math.sin(t * 1.5 + pt.phase) * pt.drift;
    const py = pt.y + Math.cos(t * 1.2 + pt.phase) * pt.drift;

    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px, py, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSkylineAndWater(t) {
  ctx.fillStyle = "#080914";
  ctx.fillRect(0, horizonY - 2, width, height - horizonY + 4);

  for (const b of buildings) {
    ctx.fillStyle = "#070816";
    ctx.fillRect(b.x, horizonY - b.h, b.w, b.h);
    ctx.fillStyle = "#ffdf9a";
    for (const w of b.windows) {
      ctx.globalAlpha = w.alpha;
      ctx.fillRect(b.x + w.wx, horizonY - b.h + w.wy, 3, 5);
    }
    ctx.globalAlpha = 1;
  }

  // Big Ben tower
  const bx = Math.max(52, width * 0.12);
  const bw = 40;
  const bh = horizonY * 0.34;
  ctx.fillStyle = "#2b1f14";
  ctx.fillRect(bx - bw / 2, horizonY - bh, bw, bh);

  ctx.beginPath();
  ctx.moveTo(bx - bw / 2 - 4, horizonY - bh);
  ctx.lineTo(bx, horizonY - bh - 52);
  ctx.lineTo(bx + bw / 2 + 4, horizonY - bh);
  ctx.closePath();
  ctx.fillStyle = "#1f1916";
  ctx.fill();

  const cy = horizonY - bh + 26;
  ctx.beginPath();
  ctx.arc(bx, cy, 12, 0, Math.PI * 2);
  ctx.fillStyle = "#fff1c7";
  ctx.fill();
  ctx.strokeStyle = "#3b2a16";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx, cy);
  ctx.lineTo(bx, cy - 7);
  ctx.moveTo(bx, cy);
  ctx.lineTo(bx + 5, cy + 2);
  ctx.stroke();

  // Water reflection
  const waterGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  waterGrad.addColorStop(0, "rgba(18, 20, 40, 0.95)");
  waterGrad.addColorStop(0.5, "rgba(10, 11, 24, 0.98)");
  waterGrad.addColorStop(1, "rgba(4, 4, 10, 1)");
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  ctx.save();
  for (let i = 0; i < 45; i++) {
    const ry = horizonY + 6 + (i / 45) * (height - horizonY - 10);
    const rx = (Math.sin(t * 0.8 + i * 2.1) * 0.5 + 0.5) * width;
    const rw = 20 + Math.random() * 60;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255, 207, 104, 0.12)" : "rgba(200, 125, 255, 0.08)";
    ctx.fillRect(rx - rw / 2, ry, rw, 2);
  }
  ctx.restore();
}

function celebrate(t) {
  ctx.fillStyle = "rgba(4, 5, 16, 0.35)";
  ctx.fillRect(0, 0, width, horizonY);

  launch(t);
  fireworks();
  drawSkylineAndWater(t);

  if (t > 3.8) {
    glitter(wishPoints, layout.wishText, layout.wishY, layout.wishSize, t, "#fff6ef");
    glitter(yearPoints, layout.yearText, layout.yearY, layout.yearSize, t, "#ffcf68");
    glitter(familyPoints, layout.familyText, layout.familyY, layout.familySize, t, "#fff6ef");
  }
}

function animate(now) {
  const t = (now - startTime) / 1000;
  celebrate(t);
  requestAnimationFrame(animate);
}

resize();
requestAnimationFrame(animate);
