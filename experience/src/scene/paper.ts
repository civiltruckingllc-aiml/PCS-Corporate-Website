import * as T from "three";
import { site } from "../content/site";

export function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function paperGeometry(lowDetail = false) {
  const geometry = new T.PlaneGeometry(
    1,
    1.32,
    lowDetail ? 2 : 12,
    lowDetail ? 4 : 16,
  );
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i);
    const bend = 0.19 * Math.sin(y * 4.1 + 0.5) + 0.22 * x * x - 0.24 * x * y;
    vertices.setZ(i, bend);
  }
  vertices.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

export function documentTexture(kind: number, hero = false) {
  const names = site.documents;
  const canvas = document.createElement("canvas");
  canvas.width = hero ? 768 : 384;
  canvas.height = hero ? 1024 : 512;
  const g = canvas.getContext("2d")!;
  g.scale(canvas.width / 768, canvas.height / 1024);
  const rand = randomStream(kind + 703);
  g.fillStyle = ["#e8e3d6", "#d9e4ec", "#e7ddce"][kind];
  g.fillRect(0, 0, 768, 1024);
  for (let i = 0; i < 13000; i++) {
    g.fillStyle =
      rand() > 0.5 ? "rgba(83,78,70,.075)" : "rgba(255,255,255,.16)";
    g.fillRect(rand() * 768, rand() * 1024, 1.6, 1.4);
  }
  const line = (from: number, to: number, y: number, weight = 1) => {
    g.lineWidth = weight;
    g.strokeStyle = "#83909a";
    g.beginPath();
    g.moveTo(from, y);
    g.lineTo(to, y);
    g.stroke();
  };
  const type = (
    s: string,
    x: number,
    y: number,
    size: number,
    bold = false,
  ) => {
    g.fillStyle = "#253544";
    g.font = (bold ? "bold " : "") + size + "px sans-serif";
    g.fillText(s, x, y);
  };
  type(names.issuer, 56, 80, 19, true);
  type(names.lot, 570, 80, 19, true);
  line(54, 713, 107, 3);
  type(names.types[kind], 54, 181, 55, true);
  type(names.sample.toUpperCase(), 57, 218, 16);
  line(54, 713, 248);
  type(names.reference, 57, 287, 18);
  type("042 / A", 431, 287, 22, true);
  type(names.shipment, 57, 335, 25, true);
  type("AL  /  GA", 431, 335, 20);
  g.fillStyle = "#b4bec3";
  g.fillRect(54, 388, 659, 50);
  type(names.line, 71, 421, 18, true);
  type(names.quantity, 480, 421, 18, true);
  type(names.amount, 590, 421, 18, true);
  for (let row = 0; row < 6; row++) {
    const y = 463 + row * 48;
    for (let i = 0; i < 2; i++) {
      g.fillStyle = i === 0 ? "#697a84" : "#a4acae";
      g.fillRect(70, y + i * 9, 70 + rand() * 160, 3);
    }
    type(String(row + 1).padStart(2, "0"), 492, y + 6, 15);
    type("A-" + (42 + row), 599, y + 6, 15);
    line(54, 713, y + 22);
  }
  type(names.signature.toUpperCase(), 55, 823, 17, true);
  line(55, 504, 893, 2);
  if (hero) {
    g.strokeStyle = "#915221";
    g.lineWidth = 2;
    g.strokeRect(55, 920, 230, 33);
    g.fillStyle = "#784622";
    g.font = "bold 16px sans-serif";
    g.fillText(names.missing, 65, 943);
  }
  let x = 545;
  while (x < 712) {
    const w = 1 + Math.floor(rand() * 5);
    g.fillStyle = "#34414a";
    g.fillRect(x, 920, w, 43);
    x += w + 1 + rand() * 4;
  }
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}
