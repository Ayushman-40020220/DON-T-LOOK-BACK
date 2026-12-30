import * as THREE from 'three';

function createCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function addNoise(ctx: CanvasRenderingContext2D, size: number, amount: number, baseDark = true) {
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n + (baseDark ? 0 : 2)));
  }
  ctx.putImageData(img, 0, 0);
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export interface TextureBundle {
  wallConcrete: THREE.CanvasTexture;
  wallPeeling: THREE.CanvasTexture;
  floorTile: THREE.CanvasTexture;
  floorConcrete: THREE.CanvasTexture;
  floorGrate: THREE.CanvasTexture;
  floorLab: THREE.CanvasTexture;
  floorCarpet: THREE.CanvasTexture;
  ceilingTile: THREE.CanvasTexture;
  doorMetal: THREE.CanvasTexture;
  doorBlast: THREE.CanvasTexture;
  lockerMetal: THREE.CanvasTexture;
  bloodDecal: THREE.CanvasTexture;
  glassDecal: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  dispose: () => void;
}

let cachedBundle: TextureBundle | null = null;

export function getFacilityTextures(): TextureBundle {
  if (cachedBundle) return cachedBundle;

  // 1. Gritty concrete wall with vertical moisture stains and baseboard
  const [cw, cwc] = createCanvas(256);
  cwc.fillStyle = '#3c4043';
  cwc.fillRect(0, 0, 256, 256);
  // Subtle lower wainscot band
  cwc.fillStyle = '#2c3135';
  cwc.fillRect(0, 148, 256, 108);
  cwc.fillStyle = '#202427';
  cwc.fillRect(0, 145, 256, 6);
  // Vertical streaks / water damage
  for (let i = 0; i < 22; i++) {
    const x = Math.random() * 256;
    const w = 4 + Math.random() * 14;
    const grad = cwc.createLinearGradient(0, 0, 0, 140 + Math.random() * 100);
    grad.addColorStop(0, 'rgba(12,14,16,0.45)');
    grad.addColorStop(1, 'rgba(12,14,16,0)');
    cwc.fillStyle = grad;
    cwc.fillRect(x, 0, w, 256);
  }
  // Panel seam
  cwc.strokeStyle = 'rgba(0,0,0,0.45)';
  cwc.lineWidth = 2;
  cwc.strokeRect(1, 1, 254, 254);
  addNoise(cwc, 256, 22);
  const wallConcrete = finalizeTexture(cw, 1, 1);

  // 2. Peeling painted institutional wall
  const [pw, pwc] = createCanvas(256);
  pwc.fillStyle = '#38413e';
  pwc.fillRect(0, 0, 256, 256);
  pwc.fillStyle = '#242927';
  pwc.fillRect(0, 160, 256, 96);
  for (let i = 0; i < 16; i++) {
    pwc.fillStyle = `rgba(22,20,18,${0.18 + Math.random() * 0.25})`;
    pwc.fillRect(Math.random() * 240, Math.random() * 220, 12 + Math.random() * 28, 6 + Math.random() * 20);
  }
  addNoise(pwc, 256, 24);
  const wallPeeling = finalizeTexture(pw, 1, 1);

  // 3. Institutional cracked tile floor
  const [ft, ftc] = createCanvas(256);
  ftc.fillStyle = '#2b2e31';
  ftc.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const shade = (x + y) % 2 === 0 ? '#323638' : '#262a2d';
      ftc.fillStyle = shade;
      ftc.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
      if (Math.random() < 0.35) {
        ftc.strokeStyle = 'rgba(0,0,0,0.5)';
        ftc.beginPath();
        ftc.moveTo(x * 64 + 10, y * 64 + 5);
        ftc.lineTo(x * 64 + 42, y * 64 + 48);
        ftc.stroke();
      }
    }
  }
  addNoise(ftc, 256, 18);
  const floorTile = finalizeTexture(ft, 6, 6);

  // 4. Stained concrete corridor floor
  const [fc, fcc] = createCanvas(256);
  fcc.fillStyle = '#28292b';
  fcc.fillRect(0, 0, 256, 256);
  fcc.strokeStyle = 'rgba(10,10,12,0.55)';
  fcc.lineWidth = 3;
  fcc.strokeRect(2, 2, 124, 252);
  fcc.strokeRect(130, 2, 124, 252);
  for (let i = 0; i < 10; i++) {
    const g = fcc.createRadialGradient(
      Math.random() * 256, Math.random() * 256, 4,
      Math.random() * 256, Math.random() * 256, 45
    );
    g.addColorStop(0, 'rgba(10,10,10,0.35)');
    g.addColorStop(1, 'rgba(10,10,10,0)');
    fcc.fillStyle = g;
    fcc.fillRect(0, 0, 256, 256);
  }
  addNoise(fcc, 256, 24);
  const floorConcrete = finalizeTexture(fc, 8, 4);

  // 5. Industrial diamond-plate grate floor
  const [fg, fgc] = createCanvas(256);
  fgc.fillStyle = '#1e2022';
  fgc.fillRect(0, 0, 256, 256);
  fgc.fillStyle = '#36393d';
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      fgc.fillRect(x + 2, y + 2, 12, 12);
      fgc.fillStyle = '#151718';
      fgc.fillRect(x + 5, y + 5, 6, 6);
      fgc.fillStyle = '#36393d';
    }
  }
  addNoise(fgc, 256, 16);
  const floorGrate = finalizeTexture(fg, 5, 5);

  // 6. Cold cleanroom Lab tile
  const [fl, flc] = createCanvas(256);
  flc.fillStyle = '#243036';
  flc.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      flc.fillStyle = (x + y) % 2 === 0 ? '#2b3940' : '#253138';
      flc.fillRect(x * 64 + 1, y * 64 + 1, 62, 62);
    }
  }
  addNoise(flc, 256, 14);
  const floorLab = finalizeTexture(fl, 4, 4);

  // 7. Dark Security Carpet
  const [fcp, fcpc] = createCanvas(256);
  fcpc.fillStyle = '#1c222a';
  fcpc.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    fcpc.fillStyle = y % 16 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.12)';
    fcpc.fillRect(0, y, 256, 4);
  }
  addNoise(fcpc, 256, 20);
  const floorCarpet = finalizeTexture(fcp, 4, 4);

  // 8. Ceiling Acoustic Tile
  const [ct, ctc] = createCanvas(256);
  ctc.fillStyle = '#242527';
  ctc.fillRect(0, 0, 256, 256);
  ctc.strokeStyle = '#121314';
  ctc.lineWidth = 4;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctc.strokeRect(x * 64, y * 64, 64, 64);
    }
  }
  addNoise(ctc, 256, 16);
  const ceilingTile = finalizeTexture(ct, 10, 10);

  // 9. Institutional Metal Door
  const [dm, dmc] = createCanvas(256);
  dmc.fillStyle = '#394044';
  dmc.fillRect(0, 0, 256, 256);
  dmc.strokeStyle = '#1a1e20';
  dmc.lineWidth = 10;
  dmc.strokeRect(8, 8, 240, 240);
  // Small reinforced glass window
  dmc.fillStyle = '#0d1519';
  dmc.fillRect(88, 36, 80, 62);
  dmc.strokeStyle = '#22282b';
  dmc.lineWidth = 4;
  dmc.strokeRect(88, 36, 80, 62);
  // Scuffs & rust at bottom
  const rustGrad = dmc.createLinearGradient(0, 185, 0, 256);
  rustGrad.addColorStop(0, 'rgba(62,32,20,0)');
  rustGrad.addColorStop(1, 'rgba(62,32,20,0.45)');
  dmc.fillStyle = rustGrad;
  dmc.fillRect(0, 185, 256, 71);
  // Horizontal push bar
  dmc.fillStyle = '#6d7275';
  dmc.fillRect(28, 136, 200, 14);
  addNoise(dmc, 256, 18);
  const doorMetal = finalizeTexture(dm, 1, 1);

  // 10. Restricted Blast Door
  const [db, dbc] = createCanvas(256);
  dbc.fillStyle = '#2a2c30';
  dbc.fillRect(0, 0, 256, 256);
  // Yellow/black hazard band
  dbc.fillStyle = '#a16207';
  dbc.fillRect(10, 178, 236, 26);
  dbc.fillStyle = '#111214';
  for (let x = -20; x < 260; x += 36) {
    dbc.beginPath();
    dbc.moveTo(x, 204);
    dbc.lineTo(x + 18, 204);
    dbc.lineTo(x + 34, 178);
    dbc.lineTo(x + 16, 178);
    dbc.closePath();
    dbc.fill();
  }
  dbc.strokeStyle = '#111215';
  dbc.lineWidth = 10;
  dbc.strokeRect(5, 5, 246, 246);
  dbc.fillStyle = '#5a1e1e';
  dbc.fillRect(28, 42, 200, 16);
  addNoise(dbc, 256, 20);
  const doorBlast = finalizeTexture(db, 1, 1);

  // 11. Steel Locker Slats
  const [lk, lkc] = createCanvas(256);
  lkc.fillStyle = '#333d42';
  lkc.fillRect(0, 0, 256, 256);
  lkc.strokeStyle = '#14191b';
  lkc.lineWidth = 8;
  lkc.strokeRect(6, 6, 244, 244);
  // Louver vents
  lkc.fillStyle = '#0e1112';
  for (let y = 32; y < 96; y += 10) {
    lkc.fillRect(48, y, 160, 5);
  }
  for (let y = 186; y < 224; y += 10) {
    lkc.fillRect(48, y, 160, 5);
  }
  // Handle plate
  lkc.fillStyle = '#8b9296';
  lkc.fillRect(202, 118, 12, 34);
  addNoise(lkc, 256, 18);
  const lockerMetal = finalizeTexture(lk, 1, 1);

  // 12. Blood Stain Decal (transparent PNG-style canvas)
  const [bl, blc] = createCanvas(256);
  blc.clearRect(0, 0, 256, 256);
  const bg = blc.createRadialGradient(128, 128, 10, 128, 128, 86);
  bg.addColorStop(0, 'rgba(72, 6, 8, 0.92)');
  bg.addColorStop(0.55, 'rgba(54, 5, 7, 0.72)');
  bg.addColorStop(1, 'rgba(30, 2, 4, 0)');
  blc.fillStyle = bg;
  blc.beginPath();
  blc.arc(128, 128, 86, 0, Math.PI * 2);
  blc.fill();
  for (let i = 0; i < 24; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 25 + Math.random() * 88;
    const r = 3 + Math.random() * 14;
    blc.fillStyle = `rgba(68, 8, 10, ${0.4 + Math.random() * 0.45})`;
    blc.beginPath();
    blc.arc(128 + Math.cos(ang) * rad, 128 + Math.sin(ang) * rad, r, 0, Math.PI * 2);
    blc.fill();
  }
  const bloodDecal = new THREE.CanvasTexture(bl);
  bloodDecal.colorSpace = THREE.SRGBColorSpace;

  // 13. Broken Glass Decal
  const [gl, glc] = createCanvas(256);
  glc.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 38; i++) {
    const cx = 36 + Math.random() * 184;
    const cy = 36 + Math.random() * 184;
    glc.fillStyle = `rgba(180, 225, 240, ${0.22 + Math.random() * 0.45})`;
    glc.beginPath();
    glc.moveTo(cx, cy);
    glc.lineTo(cx + (Math.random() - 0.5) * 28, cy + (Math.random() - 0.5) * 28);
    glc.lineTo(cx + (Math.random() - 0.5) * 24, cy + (Math.random() - 0.5) * 24);
    glc.closePath();
    glc.fill();
  }
  const glassDecal = new THREE.CanvasTexture(gl);
  glassDecal.colorSpace = THREE.SRGBColorSpace;

  // 14. Hazard Stripe
  const [hz, hzc] = createCanvas(256);
  hzc.fillStyle = '#b45309';
  hzc.fillRect(0, 0, 256, 256);
  hzc.fillStyle = '#18181b';
  for (let x = -256; x < 512; x += 64) {
    hzc.beginPath();
    hzc.moveTo(x, 256);
    hzc.lineTo(x + 32, 256);
    hzc.lineTo(x + 288, 0);
    hzc.lineTo(x + 256, 0);
    hzc.closePath();
    hzc.fill();
  }
  const hazardStripe = finalizeTexture(hz, 2, 1);

  const all = [
    wallConcrete, wallPeeling, floorTile, floorConcrete, floorGrate,
    floorLab, floorCarpet, ceilingTile, doorMetal, doorBlast,
    lockerMetal, bloodDecal, glassDecal, hazardStripe,
  ];

  cachedBundle = {
    wallConcrete, wallPeeling, floorTile, floorConcrete, floorGrate,
    floorLab, floorCarpet, ceilingTile, doorMetal, doorBlast,
    lockerMetal, bloodDecal, glassDecal, hazardStripe,
    dispose: () => {
      all.forEach((t) => t.dispose());
      cachedBundle = null;
    },
  };
  return cachedBundle;
}
