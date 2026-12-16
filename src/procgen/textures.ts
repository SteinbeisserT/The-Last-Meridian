import * as THREE from 'three';

export interface ProceduralTexturePack {
  toonGradient: THREE.DataTexture;
  paperGrain: THREE.CanvasTexture;
  cobblestone: THREE.CanvasTexture;
  terraceCobble: THREE.CanvasTexture;
  chronarchDial: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy = 4): ProceduralTexturePack {
  // 1. Stepped Toon Gradient Map (soft 4-band warm diorama shading)
  const bands = new Uint8Array([72, 132, 196, 255]);
  const toonGradient = new THREE.DataTexture(bands, 4, 1, THREE.RedFormat);
  toonGradient.minFilter = THREE.NearestFilter;
  toonGradient.magFilter = THREE.NearestFilter;
  toonGradient.generateMipmaps = false;
  toonGradient.needsUpdate = true;

  // 2. Handmade Paper / Parchment Grain Texture
  const paperCanvas = document.createElement('canvas');
  paperCanvas.width = 256;
  paperCanvas.height = 256;
  const pCtx = paperCanvas.getContext('2d');
  if (pCtx) {
    pCtx.fillStyle = '#ddd6c7';
    pCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const x = (i * 73) % 256;
      const y = (i * 139) % 256;
      const alpha = (i % 5) * 0.018 + 0.02;
      pCtx.fillStyle = i % 2 === 0 ? `rgba(35, 28, 20, ${alpha})` : `rgba(255, 248, 232, ${alpha})`;
      pCtx.fillRect(x, y, (i % 3) + 1, 1);
    }
    // Subtle paper fibers
    pCtx.strokeStyle = 'rgba(70, 56, 40, 0.06)';
    pCtx.lineWidth = 1;
    for (let i = 0; i < 65; i++) {
      const sx = (i * 41) % 256;
      const sy = (i * 89) % 256;
      pCtx.beginPath();
      pCtx.moveTo(sx, sy);
      pCtx.lineTo(sx + ((i % 7) - 3) * 5, sy + ((i % 5) - 2) * 5);
      pCtx.stroke();
    }
  }
  const paperGrain = new THREE.CanvasTexture(paperCanvas);
  paperGrain.colorSpace = THREE.SRGBColorSpace;
  paperGrain.wrapS = THREE.RepeatWrapping;
  paperGrain.wrapT = THREE.RepeatWrapping;
  paperGrain.anisotropy = maxAnisotropy;

  // 3. Cobblestone & Brass Inlay Tile Texture
  const cobbleCanvas = document.createElement('canvas');
  cobbleCanvas.width = 512;
  cobbleCanvas.height = 512;
  const cCtx = cobbleCanvas.getContext('2d');
  if (cCtx) {
    cCtx.fillStyle = '#232730';
    cCtx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const cols = 8;
    const cellW = 512 / cols;
    const cellH = 512 / rows;

    for (let r = 0; r < rows; r++) {
      const rowOffset = r % 2 === 0 ? 0 : cellW * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x = c * cellW + rowOffset + 3;
        const y = r * cellH + 3;
        const tone = 38 + ((r * 13 + c * 29) % 18);
        cCtx.fillStyle = `rgb(${tone + 4}, ${tone + 2}, ${tone + 8})`;
        cCtx.beginPath();
        cCtx.roundRect(x, y, cellW - 6, cellH - 6, 6);
        cCtx.fill();
      }
    }

    // Subtle brass border seam
    cCtx.strokeStyle = 'rgba(212, 168, 79, 0.22)';
    cCtx.lineWidth = 3;
    cCtx.strokeRect(4, 4, 504, 504);
  }
  const cobblestone = new THREE.CanvasTexture(cobbleCanvas);
  cobblestone.colorSpace = THREE.SRGBColorSpace;
  cobblestone.wrapS = THREE.RepeatWrapping;
  cobblestone.wrapT = THREE.RepeatWrapping;
  cobblestone.repeat.set(8, 8);
  cobblestone.anisotropy = maxAnisotropy;

  // World-space UV tile variant for ExtrudeGeometry sectors (1 UV unit = 1 meter -> ~6m per tile)
  const terraceCobble = cobblestone.clone();
  terraceCobble.needsUpdate = true;
  terraceCobble.repeat.set(0.16, 0.16);
  terraceCobble.anisotropy = maxAnisotropy;

  // 4. Giant Chronarch Watch-Dial Texture
  const dialCanvas = document.createElement('canvas');
  dialCanvas.width = 1024;
  dialCanvas.height = 1024;
  const dCtx = dialCanvas.getContext('2d');
  if (dCtx) {
    const cx = 512;
    const cy = 512;
    dCtx.fillStyle = '#141720';
    dCtx.fillRect(0, 0, 1024, 1024);

    const grad = dCtx.createRadialGradient(cx, cy, 40, cx, cy, 480);
    grad.addColorStop(0, '#27221b');
    grad.addColorStop(0.75, '#191d28');
    grad.addColorStop(1, '#0e1118');
    dCtx.fillStyle = grad;
    dCtx.beginPath();
    dCtx.arc(cx, cy, 490, 0, Math.PI * 2);
    dCtx.fill();

    // Concentric brass rings
    dCtx.strokeStyle = '#d4a84f';
    dCtx.lineWidth = 10;
    dCtx.beginPath();
    dCtx.arc(cx, cy, 472, 0, Math.PI * 2);
    dCtx.stroke();

    dCtx.lineWidth = 4;
    dCtx.strokeStyle = 'rgba(212, 168, 79, 0.5)';
    dCtx.beginPath();
    dCtx.arc(cx, cy, 355, 0, Math.PI * 2);
    dCtx.stroke();

    // 60 minute ticks
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = i % 5 === 0;
      const rIn = isHour ? 425 : 445;
      const rOut = 462;
      dCtx.strokeStyle = i === 0 ? '#d96b43' : isHour ? '#f2d388' : 'rgba(232,226,213,0.45)';
      dCtx.lineWidth = isHour ? 6 : 2;
      dCtx.beginPath();
      dCtx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
      dCtx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
      dCtx.stroke();
    }

    // Roman numerals
    const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    dCtx.textAlign = 'center';
    dCtx.textBaseline = 'middle';
    dCtx.font = 'bold 48px Georgia, serif';
    romans.forEach((num, idx) => {
      const a = (idx / 12) * Math.PI * 2 - Math.PI / 2;
      const rx = cx + Math.cos(a) * 392;
      const ry = cy + Math.sin(a) * 392;
      dCtx.fillStyle = idx === 0 ? '#e37b54' : '#f2dfb3';
      dCtx.fillText(num, rx, ry);
    });
  }
  const chronarchDial = new THREE.CanvasTexture(dialCanvas);
  chronarchDial.colorSpace = THREE.SRGBColorSpace;
  chronarchDial.anisotropy = maxAnisotropy;

  // 5. Soft Radial Contact Shadow Texture
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d');
  if (sCtx) {
    const sg = sCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
    sg.addColorStop(0, 'rgba(6, 7, 10, 0.72)');
    sg.addColorStop(0.6, 'rgba(6, 7, 10, 0.28)');
    sg.addColorStop(1, 'rgba(6, 7, 10, 0)');
    sCtx.fillStyle = sg;
    sCtx.fillRect(0, 0, 128, 128);
  }
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  return {
    toonGradient,
    paperGrain,
    cobblestone,
    terraceCobble,
    chronarchDial,
    contactShadow,
    dispose: () => {
      toonGradient.dispose();
      paperGrain.dispose();
      cobblestone.dispose();
      terraceCobble.dispose();
      chronarchDial.dispose();
      contactShadow.dispose();
    },
  };
}
