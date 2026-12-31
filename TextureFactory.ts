import * as THREE from 'three';

export interface ProceduralTextures {
  sandstone: THREE.CanvasTexture;
  sandstoneBump: THREE.CanvasTexture;
  zellijTile: THREE.CanvasTexture;
  sandGround: THREE.CanvasTexture;
  cobbleStone: THREE.CanvasTexture;
  cedarWood: THREE.CanvasTexture;
  carpets: THREE.CanvasTexture[];
  water: THREE.CanvasTexture;
  mudBrick: THREE.CanvasTexture;
  glowingWindow: THREE.CanvasTexture;
  strawTarget: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(): ProceduralTextures {
  // 1. Carved Sandstone Masonry
  const [stoneC, stoneCtx] = makeCanvas(512, 512);
  stoneCtx.fillStyle = '#d6b482';
  stoneCtx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 48;
    for (let x = -48; x < 560; x += 96) {
      const shade = 195 + Math.floor(Math.random() * 30);
      stoneCtx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.83)}, ${Math.floor(shade * 0.59)})`;
      stoneCtx.fillRect(x + offset + 2, r * rowH + 2, 92, rowH - 4);
      // Subtle carved border line
      stoneCtx.strokeStyle = 'rgba(92, 62, 32, 0.28)';
      stoneCtx.lineWidth = 2;
      stoneCtx.strokeRect(x + offset + 2, r * rowH + 2, 92, rowH - 4);
    }
  }
  // Fine desert grain
  for (let i = 0; i < 4500; i++) {
    stoneCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,244,218,0.12)' : 'rgba(90,56,28,0.12)';
    stoneCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const sandstone = finalizeTexture(stoneC, 2, 2);

  // Stone Bump
  const [bumpC, bumpCtx] = makeCanvas(256, 256);
  bumpCtx.fillStyle = '#888';
  bumpCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    const offset = (r % 2) * 24;
    for (let x = -24; x < 280; x += 48) {
      bumpCtx.fillStyle = '#d0d0d0';
      bumpCtx.fillRect(x + offset + 2, r * 32 + 2, 44, 28);
    }
  }
  const sandstoneBump = finalizeTexture(bumpC, 2, 2);
  sandstoneBump.colorSpace = THREE.NoColorSpace;

  // 2. Mud-brick City Wall Texture
  const [mudC, mudCtx] = makeCanvas(512, 512);
  mudCtx.fillStyle = '#c49662';
  mudCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 12; r++) {
    const y = (r * 512) / 12;
    const off = (r % 2) * 40;
    for (let x = -40; x < 550; x += 80) {
      const v = 178 + Math.floor(Math.random() * 24);
      mudCtx.fillStyle = `rgb(${v}, ${Math.floor(v * 0.76)}, ${Math.floor(v * 0.5)})`;
      mudCtx.fillRect(x + off + 2, y + 2, 76, 512 / 12 - 4);
    }
  }
  for (let i = 0; i < 6000; i++) {
    mudCtx.fillStyle = Math.random() > 0.5 ? 'rgba(245,218,170,0.1)' : 'rgba(84,54,24,0.13)';
    mudCtx.fillRect(Math.random() * 512, Math.random() * 512, 3, 2);
  }
  const mudBrick = finalizeTexture(mudC, 4, 1.5);

  // 3. Islamic Geometric Zellij Tilework (8-pointed star lapis + turquoise + saffron)
  const [tileC, tileCtx] = makeCanvas(512, 512);
  tileCtx.fillStyle = '#113a4f';
  tileCtx.fillRect(0, 0, 512, 512);
  const step = 64;
  for (let gx = 0; gx < 512; gx += step) {
    for (let gy = 0; gy < 512; gy += step) {
      const cx = gx + step / 2;
      const cy = gy + step / 2;
      // Octagram star
      tileCtx.save();
      tileCtx.translate(cx, cy);
      tileCtx.fillStyle = (gx / step + gy / step) % 2 === 0 ? '#1d8f99' : '#d99e30';
      tileCtx.fillRect(-16, -16, 32, 32);
      tileCtx.rotate(Math.PI / 4);
      tileCtx.fillStyle = (gx / step + gy / step) % 2 === 0 ? '#26b0b8' : '#f0c55b';
      tileCtx.fillRect(-16, -16, 32, 32);
      tileCtx.fillStyle = '#f7ecd7';
      tileCtx.beginPath();
      tileCtx.arc(0, 0, 7, 0, Math.PI * 2);
      tileCtx.fill();
      tileCtx.restore();

      tileCtx.strokeStyle = 'rgba(247, 236, 215, 0.35)';
      tileCtx.lineWidth = 1.5;
      tileCtx.strokeRect(gx + 2, gy + 2, step - 4, step - 4);
    }
  }
  const zellijTile = finalizeTexture(tileC, 3, 3);

  // 4. Golden Desert Sand Ground
  const [sandC, sandCtx] = makeCanvas(512, 512);
  const grad = sandCtx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#d8b074');
  grad.addColorStop(0.5, '#cfa262');
  grad.addColorStop(1, '#dcb77d');
  sandCtx.fillStyle = grad;
  sandCtx.fillRect(0, 0, 512, 512);
  // Soft wind dunes waves
  for (let y = 0; y < 512; y += 16) {
    sandCtx.strokeStyle = 'rgba(255, 235, 195, 0.16)';
    sandCtx.lineWidth = 4;
    sandCtx.beginPath();
    for (let x = 0; x <= 512; x += 32) {
      sandCtx.lineTo(x, y + Math.sin(x * 0.03 + y * 0.02) * 5);
    }
    sandCtx.stroke();
  }
  for (let i = 0; i < 9000; i++) {
    sandCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,240,200,0.13)' : 'rgba(130,84,36,0.12)';
    sandCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const sandGround = finalizeTexture(sandC, 28, 28);

  // 5. City Courtyard Cobblestone / Paving
  const [cobC, cobCtx] = makeCanvas(512, 512);
  cobCtx.fillStyle = '#bfa174';
  cobCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 42) {
    for (let x = 0; x < 512; x += 42) {
      const lum = 175 + Math.floor(Math.random() * 35);
      cobCtx.fillStyle = `rgb(${lum}, ${Math.floor(lum * 0.87)}, ${Math.floor(lum * 0.67)})`;
      cobCtx.fillRect(x + 2, y + 2, 38, 38);
      cobCtx.strokeStyle = 'rgba(104, 76, 44, 0.28)';
      cobCtx.strokeRect(x + 2, y + 2, 38, 38);
    }
  }
  const cobbleStone = finalizeTexture(cobC, 16, 16);

  // 6. Cedar Wood Texture
  const [woodC, woodCtx] = makeCanvas(256, 256);
  woodCtx.fillStyle = '#6e4323';
  woodCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    woodCtx.fillStyle = y % 8 === 0 ? 'rgba(42,22,9,0.22)' : 'rgba(148,96,52,0.16)';
    woodCtx.fillRect(0, y, 256, 2);
  }
  woodCtx.strokeStyle = 'rgba(32,16,6,0.45)';
  woodCtx.lineWidth = 3;
  for (let x = 0; x < 256; x += 64) {
    woodCtx.beginPath();
    woodCtx.moveTo(x, 0);
    woodCtx.lineTo(x, 256);
    woodCtx.stroke();
  }
  const cedarWood = finalizeTexture(woodC, 2, 2);

  // 7. Woven Carpets (3 Jewel-Toned Designs)
  const carpetPalettes = [
    { bg: '#8c1d2b', border: '#e6a832', accent: '#185469', inner: '#d4483b' },
    { bg: '#164561', border: '#e8ba54', accent: '#9e2632', inner: '#1f8a8c' },
    { bg: '#1e6345', border: '#f0c15a', accent: '#962b2b', inner: '#d98a2b' },
  ];
  const carpets = carpetPalettes.map((p) => {
    const [cC, cCtx] = makeCanvas(256, 384);
    cCtx.fillStyle = p.bg;
    cCtx.fillRect(0, 0, 256, 384);
    // Ornate outer frame
    cCtx.strokeStyle = p.border;
    cCtx.lineWidth = 14;
    cCtx.strokeRect(16, 16, 224, 352);
    cCtx.strokeStyle = p.accent;
    cCtx.lineWidth = 6;
    cCtx.strokeRect(32, 32, 192, 320);
    // Central diamond medallion
    cCtx.fillStyle = p.inner;
    cCtx.beginPath();
    cCtx.moveTo(128, 70);
    cCtx.lineTo(200, 192);
    cCtx.lineTo(128, 314);
    cCtx.lineTo(56, 192);
    cCtx.closePath();
    cCtx.fill();
    cCtx.strokeStyle = p.border;
    cCtx.lineWidth = 5;
    cCtx.stroke();
    // Inner star
    cCtx.fillStyle = p.border;
    cCtx.beginPath();
    cCtx.arc(128, 192, 22, 0, Math.PI * 2);
    cCtx.fill();
    // Fringe stripes at ends
    cCtx.fillStyle = '#efe2c4';
    cCtx.fillRect(0, 0, 256, 10);
    cCtx.fillRect(0, 374, 256, 10);
    return finalizeTexture(cC, 1, 1);
  });

  // 8. Shimmering Oasis & Fountain Water
  const [watC, watCtx] = makeCanvas(256, 256);
  watCtx.fillStyle = '#1b7a8c';
  watCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i++) {
    watCtx.strokeStyle = 'rgba(180, 245, 255, 0.25)';
    watCtx.lineWidth = 2;
    watCtx.beginPath();
    const y = Math.random() * 256;
    watCtx.arc(Math.random() * 256, y, 12 + Math.random() * 26, 0, Math.PI * 1.4);
    watCtx.stroke();
  }
  const water = finalizeTexture(watC, 3, 3);

  // 9. Warm Glowing Lattice Window Texture
  const [winC, winCtx] = makeCanvas(128, 128);
  winCtx.fillStyle = '#ffbf5e';
  winCtx.fillRect(0, 0, 128, 128);
  winCtx.strokeStyle = '#472814';
  winCtx.lineWidth = 8;
  winCtx.strokeRect(4, 4, 120, 120);
  winCtx.lineWidth = 4;
  for (let i = 16; i < 128; i += 24) {
    winCtx.beginPath();
    winCtx.moveTo(i, 0);
    winCtx.lineTo(i, 128);
    winCtx.moveTo(0, i);
    winCtx.lineTo(128, i);
    winCtx.stroke();
  }
  const glowingWindow = finalizeTexture(winC, 1, 1);

  // 10. Straw Archery Target
  const [tgtC, tgtCtx] = makeCanvas(256, 256);
  tgtCtx.fillStyle = '#d4b363';
  tgtCtx.fillRect(0, 0, 256, 256);
  const rings = [
    { r: 108, c: '#f5ecd7' },
    { r: 82, c: '#1b4e6b' },
    { r: 56, c: '#b8293d' },
    { r: 28, c: '#f2b738' },
  ];
  rings.forEach((ring) => {
    tgtCtx.fillStyle = ring.c;
    tgtCtx.beginPath();
    tgtCtx.arc(128, 128, ring.r, 0, Math.PI * 2);
    tgtCtx.fill();
  });
  const strawTarget = finalizeTexture(tgtC, 1, 1);

  return {
    sandstone,
    sandstoneBump,
    zellijTile,
    sandGround,
    cobbleStone,
    cedarWood,
    carpets,
    water,
    mudBrick,
    glowingWindow,
    strawTarget,
  };
}

export function createArabicSignSprite(
  titleAr: string,
  subtitleAr: string,
  accentHex = '#e6a832'
): THREE.Sprite {
  const [canvas, ctx] = makeCanvas(512, 160);

  // Ornate dark oud plaque with brass border
  ctx.fillStyle = 'rgba(20, 12, 8, 0.86)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 488, 136, 22);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(12, 12, 488, 136, 22);
  ctx.stroke();

  // Inner delicate hairline
  ctx.strokeStyle = 'rgba(247, 236, 215, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(22, 22, 468, 116, 16);
  ctx.stroke();

  // Arabic text rendering
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#fff5df';
  ctx.font = '700 44px "Amiri", "Cairo", serif';
  ctx.fillText(titleAr, 256, 66);

  ctx.fillStyle = accentHex;
  ctx.font = '600 22px "Cairo", sans-serif';
  ctx.fillText(subtitleAr, 256, 114);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(7.6, 2.38, 1);
  return sprite;
}
