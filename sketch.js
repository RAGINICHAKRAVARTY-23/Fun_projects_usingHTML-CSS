const SCENE_WIDTH = 520;
const SCENE_HEIGHT = 840;
const PIXEL_SCALE = 2;
const FLOWER_SCALE = 1.18;
const TIE_X = 260;
const TIE_Y = 644;
const flowers = [
  { x: 190, y: 140, size: 66, turn: -0.22, base: 770, color: "pink" },
  { x: 294, y: 104, size: 70, turn: 0.11, base: 770, color: "gold" },
  { x: 378, y: 166, size: 62, turn: 0.24, base: 770, color: "magenta" },
  { x: 151, y: 212, size: 84, turn: -0.28, base: 770, color: "red" },
  { x: 342, y: 256, size: 82, turn: 0.19, base: 770, color: "gold" },
  { x: 247, y: 286, size: 98, turn: -0.06, base: 770, color: "pink" },
  { x: 126, y: 369, size: 74, turn: 0.2, base: 770, color: "cream" },
  { x: 380, y: 390, size: 72, turn: -0.23, base: 770, color: "magenta" },
  { x: 231, y: 440, size: 104, turn: 0.08, base: 770, color: "cream", focal: true },
  { x: 320, y: 498, size: 70, turn: 0.25, base: 770, color: "coral" }
];
const BLOOM_START = 1.5;
const BLOOM_STAGGER = 0.16;
const BLOOM_DURATION = 1.76;
const BLOOM_END = BLOOM_START + BLOOM_STAGGER * (flowers.length - 1) + BLOOM_DURATION;
const BLOOM_LEAVES = [
  { flowerIndex: 6, position: 0.32, angle: 2.5, length: 72, width: 25 },
  { flowerIndex: 8, position: 0.27, angle: 1.82, length: 78, width: 27 },
  { flowerIndex: 9, position: 0.23, angle: 0.62, length: 72, width: 25 }
];
const BACKING_LEAVES = [
  { flowerIndex: 0, position: 0.18, angle: 3.45, length: 108, width: 32 },
  { flowerIndex: 2, position: 0.2, angle: -0.35, length: 96, width: 30 },
  { flowerIndex: 3, position: 0.26, angle: 2.55, length: 92, width: 29 },
  { flowerIndex: 4, position: 0.24, angle: 0.62, length: 96, width: 30 }
];
const bloomOrder = new Map(
  [...flowers]
    .sort((a, b) => b.y - a.y)
    .map((flower, index) => [flower, index])
);

const palettes = {
  red: { petal: "#d5374d", light: "#ff8c83", vein: "#7f172b", shadow: "#591728", center: "#ffe56c" },
  gold: { petal: "#edb73c", light: "#fff0a0", vein: "#a85828", shadow: "#67421b", center: "#fff078" },
  pink: { petal: "#e84e91", light: "#ffc0d0", vein: "#91254e", shadow: "#611a43", center: "#fff078" },
  cream: { petal: "#f7e5c4", light: "#fff9e9", vein: "#b88d86", shadow: "#6d443d", center: "#fff078" },
  magenta: { petal: "#c7448b", light: "#f49ac3", vein: "#67214d", shadow: "#4c1942", center: "#fff078" },
  coral: { petal: "#f07155", light: "#ffd093", vein: "#9b3438", shadow: "#682b28", center: "#fff078" }
};
const leafPalette = { outer: "#173b2a", inner: "#2c603a", vein: "#89a963", sideVein: "#537d4a" };
const backingLeafPalette = { outer: "#102e24", inner: "#1d4931", vein: "#496b42", sideVein: "#31563a" };

let sceneScale = 1;
let sceneX = 0;
let sceneY = 0;
let startedAt;

function setup() {
  createCanvas(Math.ceil(windowWidth / PIXEL_SCALE), Math.ceil(windowHeight / PIXEL_SCALE));
  pixelDensity(1);
  noSmooth();
  angleMode(RADIANS);
  textFont("monospace");
  textAlign(CENTER, CENTER);
  startedAt = millis();
  fitScene();
}

function windowResized() {
  resizeCanvas(Math.ceil(windowWidth / PIXEL_SCALE), Math.ceil(windowHeight / PIXEL_SCALE));
  fitScene();
}

function fitScene() {
  sceneScale = Math.min(windowWidth / SCENE_WIDTH, windowHeight / SCENE_HEIGHT);
  sceneX = (windowWidth - SCENE_WIDTH * sceneScale) / 2;
  sceneY = (windowHeight - SCENE_HEIGHT * sceneScale) / 2;
}

function draw() {
  background("#080b18");
  push();
  translate(sceneX / PIXEL_SCALE, sceneY / PIXEL_SCALE);
  scale(sceneScale / PIXEL_SCALE);

  const seconds = (millis() - startedAt) / 1000;

  drawBackdrop();
  const stemProgressByFlower = new Map();
  flowers.forEach((flower, index) => {
    const order = bloomOrder.get(flower);
    const rawGrowth = constrain((seconds - order * 0.035) / 1.5, 0, 1);
    stemProgressByFlower.set(flower, easeOutCubic(rawGrowth));
  });
  drawBackingLeaves(seconds, stemProgressByFlower);
  flowers.forEach((flower, index) => {
    const stemGrowth = stemProgressByFlower.get(flower);
    drawStem(flower, index, stemGrowth);
    drawLeaves(flower, index, stemGrowth);
  });
  drawBloomLeaves(seconds, stemProgressByFlower);
  flowers
    .map((flower, index) => ({ flower, index }))
    .sort((a, b) => a.flower.y - b.flower.y)
    .forEach(({ flower, index }) => {
      const order = bloomOrder.get(flower);
      const bloom = constrain((seconds - BLOOM_START - order * BLOOM_STAGGER) / BLOOM_DURATION, 0, 1);
      const stemGrowth = stemProgressByFlower.get(flower);
      drawLily(flower, index, bloom, constrain((stemGrowth - 0.82) / 0.18, 0, 1));
    });
  const tieProgress = Math.min(...flowers.map(flower => {
    const headY = flower.y + flower.size * 0.22;
    const requiredGrowth = (flower.base - TIE_Y) / (flower.base - headY);
    return stemProgressByFlower.get(flower) - requiredGrowth;
  }));
  const tieOpen = constrain((seconds - 1.2) / 0.6, 0, 1);
  drawBow(TIE_X, TIE_Y, Math.min(tieOpen, constrain(tieProgress / 0.12, 0, 1)), seconds);
  drawFallingPetals(seconds);
  drawPollen();

  pop();
}

function restartBloom() {
  startedAt = millis();
}

function mousePressed() {
  restartBloom();
  return false;
}

function touchStarted() {
  restartBloom();
  return false;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function idleMotionProgress(seconds) {
  const progress = constrain((seconds - BLOOM_END) / 3, 0, 1);
  return progress * progress * (3 - 2 * progress);
}

function bouquetSwayAngle(seconds) {
  return Math.sin((seconds - BLOOM_END) * 0.52) * 0.025 * idleMotionProgress(seconds);
}

function stemSwayAngle(y, seconds) {
  const sway = bouquetSwayAngle(seconds);
  return y <= TIE_Y ? sway : -sway * 0.14;
}

function delayedTipSway(seconds, phase = 0) {
  return Math.sin((seconds - BLOOM_END - 0.45) * 0.52 + phase)
    * 0.05 * idleMotionProgress(seconds);
}

function drawBow(x, y, progress, seconds) {
  if (progress <= 0) return;
  push();
  translate(x, y);
  scale(progress);
  translate(-x, -y);

  noStroke();
  fill("#571d4d");
  rect(x - 100, y + 4, 200, 19);
  fill("#f05b9e");
  rect(x - 92, y, 184, 16);
  fill("#ff9bc5");
  rect(x - 78, y + 3, 156, 4);
  fill("#be397c");
  rect(x - 92, y + 12, 184, 4);

  drawPixelPolygon([
    [x, y + 3], [x - 22, y - 12], [x - 45, y - 28],
    [x - 72, y - 28], [x - 86, y - 16], [x - 80, y - 4],
    [x - 100, y + 8], [x - 84, y + 24], [x - 62, y + 25],
    [x - 38, y + 14], [x - 16, y + 10]
  ], "#6e225c");
  drawPixelPolygon([
    [x, y + 3], [x + 22, y - 12], [x + 45, y - 28],
    [x + 72, y - 28], [x + 86, y - 16], [x + 80, y - 4],
    [x + 100, y + 8], [x + 84, y + 24], [x + 62, y + 25],
    [x + 38, y + 14], [x + 16, y + 10]
  ], "#6e225c");

  drawPixelPolygon([
    [x - 6, y + 2], [x - 28, y - 9], [x - 48, y - 20],
    [x - 66, y - 20], [x - 74, y - 11], [x - 64, y - 4],
    [x - 82, y + 8], [x - 68, y + 15], [x - 48, y + 11],
    [x - 28, y + 9]
  ], "#ff79b5");
  drawPixelPolygon([
    [x + 6, y + 2], [x + 28, y - 9], [x + 48, y - 20],
    [x + 66, y - 20], [x + 74, y - 11], [x + 64, y - 4],
    [x + 82, y + 8], [x + 68, y + 15], [x + 48, y + 11],
    [x + 28, y + 9]
  ], "#ff79b5");

  drawPixelPolygon([
    [x - 30, y - 18], [x - 45, y - 18], [x - 34, y - 4],
    [x - 18, y + 3], [x - 14, y - 2]
  ], "#c33a7b");
  drawPixelPolygon([
    [x + 30, y - 18], [x + 45, y - 18], [x + 34, y - 4],
    [x + 18, y + 3], [x + 14, y - 2]
  ], "#c33a7b");

  const tailSway = delayedTipSway(seconds, 0.35);
  push();
  translate(x - 10, y + 10);
  rotate(-tailSway);
  translate(-x + 10, -y - 10);
  drawPixelPolygon([
    [x - 10, y + 9], [x - 30, y + 19], [x - 46, y + 38],
    [x - 40, y + 58], [x - 31, y + 74], [x - 20, y + 61],
    [x - 10, y + 39]
  ], "#a92e70");
  drawPixelPolygon([
    [x - 29, y + 27], [x - 23, y + 30], [x - 31, y + 55],
    [x - 34, y + 63], [x - 38, y + 53]
  ], "#e65396");
  pop();

  push();
  translate(x + 10, y + 10);
  rotate(tailSway * 0.88);
  translate(-x - 10, -y - 10);
  drawPixelPolygon([
    [x + 10, y + 9], [x + 30, y + 19], [x + 46, y + 38],
    [x + 40, y + 58], [x + 31, y + 74], [x + 20, y + 61],
    [x + 10, y + 39]
  ], "#a92e70");
  drawPixelPolygon([
    [x + 29, y + 27], [x + 23, y + 30], [x + 31, y + 55],
    [x + 34, y + 63], [x + 38, y + 53]
  ], "#e65396");
  pop();

  fill("#571d4d");
  rect(x - 16, y - 12, 32, 34);
  fill("#ff80b8");
  rect(x - 12, y - 8, 24, 26);
  fill("#ffd3e4");
  rect(x - 6, y - 3, 9, 11);
  fill("#d13e83");
  rect(x + 3, y + 5, 8, 11);
  pop();
}

function drawPixelPolygon(points, fillColor) {
  const context = drawingContext;
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    context.lineTo(points[i][0], points[i][1]);
  }
  context.closePath();
  context.fillStyle = fillColor;
  context.fill();
}

function drawBackdrop() {
  const context = drawingContext;
  const sky = context.createLinearGradient(0, 0, 0, SCENE_HEIGHT);
  sky.addColorStop(0, "#11132b");
  sky.addColorStop(0.48, "#21142c");
  sky.addColorStop(1, "#071522");
  context.fillStyle = sky;
  context.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);

  const halo = context.createRadialGradient(260, 390, 16, 260, 400, 360);
  halo.addColorStop(0, "rgba(231, 82, 133, 0.29)");
  halo.addColorStop(0.34, "rgba(117, 70, 145, 0.21)");
  halo.addColorStop(0.72, "rgba(34, 60, 106, 0.11)");
  halo.addColorStop(1, "rgba(7, 16, 36, 0)");
  context.fillStyle = halo;
  context.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);

  const horizon = context.createLinearGradient(0, 705, 0, SCENE_HEIGHT);
  horizon.addColorStop(0, "rgba(23, 38, 54, 0)");
  horizon.addColorStop(1, "rgba(16, 44, 49, 0.72)");
  context.fillStyle = horizon;
  context.fillRect(0, 700, SCENE_WIDTH, SCENE_HEIGHT - 700);

  noStroke();
  for (let i = 0; i < 54; i++) {
    const x = (i * 137 + 23) % SCENE_WIDTH;
    const y = (i * 89 + 31) % SCENE_HEIGHT;
    const sparkle = 95 + Math.sin(millis() * 0.0012 + i * 2.1) * 70;
    fill(196, 195, 255, sparkle);
    circle(x, y, i % 9 === 0 ? 2.2 : 1);
  }
}

function stemPoint(flower, t, index) {
  const seconds = (millis() - startedAt) / 1000;
  const headY = flower.y + flower.size * 0.22;
  const y = lerp(headY, flower.base, t);
  const tieT = constrain((TIE_Y - headY) / (flower.base - headY), 0, 1);
  let x;

  if (t <= tieT) {
    const upperProgress = t / tieT;
    x = lerp(flower.x, TIE_X, upperProgress)
      + Math.sin(upperProgress * Math.PI) * (flower.x - TIE_X) * 0.055;
  } else {
    const lowerProgress = (t - tieT) / (1 - tieT);
    const endX = TIE_X + (flower.x - TIE_X) * 0.18;
    x = lerp(TIE_X, endX, lowerProgress)
      + Math.sin(lowerProgress * Math.PI) * (endX - TIE_X) * 0.08;
  }

  const angle = stemSwayAngle(y, seconds);
  const offsetX = x - TIE_X;
  const offsetY = y - TIE_Y;
  return {
    x: TIE_X + offsetX * Math.cos(angle) - offsetY * Math.sin(angle),
    y: TIE_Y + offsetX * Math.sin(angle) + offsetY * Math.cos(angle)
  };
}

function drawStem(flower, index, growth) {
  const endT = 1 - constrain(growth, 0, 1);
  const headY = flower.y + flower.size * 0.22;
  const tieT = (TIE_Y - headY) / (flower.base - headY);
  const sampleTs = [1];
  for (let t = 0.975; t > endT; t -= 0.025) sampleTs.push(t);
  if (endT < tieT && tieT < 1) sampleTs.push(tieT);
  sampleTs.push(endT);
  sampleTs.sort((a, b) => b - a);

  noFill();
  stroke("#315d3b");
  strokeWeight(5);
  drawStemPath(flower, index, sampleTs, 0);
  stroke("#67935a");
  strokeWeight(1.5);
  drawStemPath(flower, index, sampleTs, -1);
}

function drawStemPath(flower, index, sampleTs, offsetX) {
  beginShape();
  sampleTs.forEach(t => {
    const point = stemPoint(flower, t, index);
    vertex(point.x + offsetX, point.y);
  });
  endShape();
}

function drawLeaves(flower, index, growth) {
  const seconds = (millis() - startedAt) / 1000;
  const sides = index % 2 === 0 ? [-1, 1] : [1, -1];
  const positions = [0.34, 0.52, 0.7, 0.84];

  positions.forEach((position, leafIndex) => {
    const leafProgress = constrain((growth - (1 - position) + 0.12) / 0.28, 0, 1);
    if (leafProgress <= 0) return;
    const anchor = stemPoint(flower, position, index);
    const side = sides[leafIndex % 2];
    const length = (43 + (leafIndex % 2) * 11) * leafProgress;
    const tipSway = delayedTipSway(seconds, index * 0.18 + leafIndex * 0.22);
    push();
    translate(anchor.x, anchor.y);
    rotate(stemSwayAngle(anchor.y, seconds) + side * (-0.34 + tipSway));
    drawLeaf(side, -length * 0.22, length, 15);
    pop();
  });
}

function drawLeaf(direction, verticalOffset, length, width, colors = leafPalette) {
  const context = drawingContext;
  context.beginPath();
  context.moveTo(0, 0);
  context.bezierCurveTo(direction * length * 0.22, -width, direction * length * 0.72, verticalOffset - width, direction * length, verticalOffset);
  context.bezierCurveTo(direction * length * 0.66, verticalOffset + width * 0.5, direction * length * 0.25, width * 0.55, 0, 0);
  context.closePath();
  context.fillStyle = colors.outer;
  context.fill();

  context.beginPath();
  context.moveTo(direction * length * 0.04, -width * 0.08);
  context.bezierCurveTo(
    direction * length * 0.28, -width * 0.72,
    direction * length * 0.7, verticalOffset - width * 0.68,
    direction * length * 0.94, verticalOffset - width * 0.02
  );
  context.bezierCurveTo(
    direction * length * 0.66, verticalOffset + width * 0.22,
    direction * length * 0.28, width * 0.24,
    direction * length * 0.04, -width * 0.08
  );
  context.closePath();
  context.fillStyle = colors.inner;
  context.fill();

  stroke(colors.vein);
  strokeWeight(1);
  line(0, 0, direction * length * 0.88, verticalOffset);
  if (length > 58) {
    stroke(colors.sideVein);
    strokeWeight(0.8);
    line(direction * length * 0.34, verticalOffset * 0.34, direction * length * 0.46, -width * 0.38);
    line(direction * length * 0.34, verticalOffset * 0.34, direction * length * 0.46, width * 0.36);
    line(direction * length * 0.58, verticalOffset * 0.58, direction * length * 0.69, -width * 0.28);
    line(direction * length * 0.58, verticalOffset * 0.58, direction * length * 0.69, width * 0.27);
  }
  noStroke();
}

function drawBackingLeaves(seconds, stemProgressByFlower) {
  BACKING_LEAVES.forEach(leaf => {
    const flower = flowers[leaf.flowerIndex];
    const stemProgress = stemProgressByFlower.get(flower);
    const growth = constrain((stemProgress - (1 - leaf.position)) / 0.12, 0, 1);
    if (growth <= 0) return;

    const anchor = stemPoint(flower, leaf.position, leaf.flowerIndex);
    const length = leaf.length * growth;
    const tipSway = delayedTipSway(seconds, leaf.flowerIndex * 0.31);
    push();
    translate(anchor.x, anchor.y);
    rotate(stemSwayAngle(anchor.y, seconds) + leaf.angle + tipSway);
    drawLeaf(1, -length * 0.12, length, leaf.width * growth, backingLeafPalette);
    pop();
  });
}

function drawBloomLeaves(seconds, stemProgressByFlower) {
  BLOOM_LEAVES.forEach(leaf => {
    const flower = flowers[leaf.flowerIndex];
    const order = bloomOrder.get(flower);
    const bloom = constrain((seconds - BLOOM_START - order * BLOOM_STAGGER) / BLOOM_DURATION, 0, 1);
    const stemProgress = stemProgressByFlower.get(flower);
    const anchorProgress = constrain((stemProgress - (1 - leaf.position)) / 0.12, 0, 1);
    if (bloom <= 0 || anchorProgress <= 0) return;

    const unfolding = easeOutCubic(constrain((bloom - 0.08) / 0.76, 0, 1));
    const length = leaf.length * anchorProgress * (0.28 + unfolding * 0.72);
    const width = leaf.width * anchorProgress * (0.16 + unfolding * 0.84);
    const anchor = stemPoint(flower, leaf.position, leaf.flowerIndex);
    const angle = lerp(PI / 2, leaf.angle, unfolding)
      + stemSwayAngle(anchor.y, seconds)
      + delayedTipSway(seconds, leaf.flowerIndex * 0.31);

    push();
    drawingContext.globalAlpha = unfolding;
    translate(anchor.x, anchor.y);
    rotate(angle);
    drawLeaf(1, -length * 0.18, length, width);
    pop();
  });
}

function drawLily(flower, index, bloom, headReveal) {
  const originalPalette = palettes[flower.color];
  const brightness = flower.focal || (flower.y >= 450 && flower.x > 220 && flower.x < 340)
    ? 1
    : flower.y < 300 ? 0.72 : 0.84;
  const palette = originalPalette;
  const opening = constrain(bloom, 0, 1);
  const seconds = (millis() - startedAt) / 1000;
  const idleProgress = idleMotionProgress(seconds);
  const idleTime = Math.max(0, seconds - BLOOM_END);
  const bob = Math.sin(idleTime * 0.68 + index * 1.71) * 2.5 * idleProgress;
  const tilt = Math.sin(idleTime * 0.56 + index * 2.13) * 0.012 * idleProgress;
  const breath = 1 + Math.sin(idleTime * 0.74 + index * 1.39) * 0.012 * idleProgress;
  const head = stemPoint(flower, 0, index);
  const context = drawingContext;
  context.save();
  context.globalAlpha = brightness;

  push();
  translate(head.x, head.y + bob);
  rotate(flower.turn + stemSwayAngle(head.y, seconds) + tilt);
  scale(headReveal * FLOWER_SCALE);
  if (opening < 0.32) {
    drawingContext.save();
    drawingContext.globalAlpha = 1 - opening / 0.38;
    drawBud(flower.size, palette);
    drawingContext.restore();
  }

  for (let petal = 0; petal < 6; petal++) {
    const petalOpen = constrain((opening - petal * 0.018) / 0.86, 0, 1);
    const unfold = easeOutBack(petalOpen);
    const finalAngle = (TWO_PI / 6) * petal + 0.15;
    push();
    rotate(lerp(-PI / 2 + petal * 0.025, finalAngle, unfold));
    scale((0.07 + unfold * 0.93) * breath, (0.22 + unfold * 0.78) * breath);
    drawPetal(flower.size, palette, petal, petalOpen > 0.55);
    pop();
  }
  for (let petal = 0; petal < 3; petal++) {
    const petalOpen = constrain((opening - 0.2 - petal * 0.025) / 0.76, 0, 1);
    const unfold = easeOutBack(petalOpen);
    const finalAngle = (TWO_PI / 3) * petal + PI / 3 + 0.15;
    push();
    rotate(lerp(-PI / 2 + petal * 0.04, finalAngle, unfold));
    scale((0.07 + unfold * 0.93) * breath, (0.22 + unfold * 0.78) * breath);
    scale(0.76, 0.78);
    drawPetal(flower.size * 0.83, palette, petal + 6, petalOpen > 0.55);
    pop();
  }

  if (opening > 0.55) {
    drawThroat(flower.size, palette, index);
    const stamenProgress = constrain((opening - 0.55) / 0.45, 0, 1);
    drawStamens(flower.size, palette, stamenProgress);
  }
  pop();
  context.restore();
}

function drawBud(size, palette) {
  noStroke();
  fill("#254d3d");
  ellipse(0, -size * 0.16, size * 0.27, size * 0.52);
  fill(palette.petal);
  ellipse(0, -size * 0.31, size * 0.21, size * 0.3);
  fill(palette.light);
  ellipse(-size * 0.035, -size * 0.34, size * 0.05, size * 0.19);
}

function drawPetal(length, palette, petalIndex, showTexture) {
  const width = length * 0.45;
  const context = drawingContext;
  context.beginPath();
  context.moveTo(0, 0);
  context.bezierCurveTo(-width * 0.74, -length * 0.23, -width * 0.7, -length * 0.77, 0, -length);
  context.bezierCurveTo(width * 0.74, -length * 0.77, width * 0.74, -length * 0.23, 0, 0);
  context.closePath();
  context.fillStyle = palette.petal;
  context.fill();

  context.save();
  context.globalAlpha = 1;
  context.beginPath();
  context.moveTo(0, -length * 0.08);
  context.bezierCurveTo(-width * 0.34, -length * 0.3, -width * 0.3, -length * 0.68, 0, -length * 0.88);
  context.bezierCurveTo(width * 0.3, -length * 0.68, width * 0.34, -length * 0.3, 0, -length * 0.08);
  context.closePath();
  context.fillStyle = palette.light;
  context.fill();
  context.restore();

  stroke(palette.vein);
  strokeWeight(1);
  line(0, -length * 0.12, 0, -length * 0.68);
  stroke(palette.light);
  strokeWeight(0.7);
  line(0, -length * 0.16, -width * 0.2, -length * 0.43);
  line(0, -length * 0.16, width * 0.2, -length * 0.43);
  noStroke();

  if (showTexture) drawPetalTexture(length, width, palette, petalIndex);
}

function drawPetalTexture(length, width, palette, petalIndex) {
  const glyphs = [".", ":", "+", "*"];
  textAlign(CENTER, CENTER);

  for (let row = 0; row < 9; row++) {
    const t = 0.14 + row * 0.078;
    const spread = width * Math.pow(Math.sin(Math.PI * t), 0.8) * 0.7;
    const columns = row < 4 ? 9 : 5;
    const density = row < 4 ? 0.82 : row < 6 ? 0.42 : 0.17;
    const y = -length * t;

    for (let column = 0; column < columns; column++) {
      const hash = stippleHash(petalIndex, row, column);
      if (hash > density) continue;
      const x = columns === 1 ? 0 : lerp(-spread, spread, column / (columns - 1));
      fill(row < 4 ? palette.shadow : palette.light);
      rect(x, y, row < 4 ? 2.4 : 1.8, row < 4 ? 2.4 : 1.8);
    }

    if (row % 2 === 0) {
      const glyphIndex = Math.floor(stippleHash(petalIndex + 17, row, 2) * glyphs.length);
      const glyphX = (stippleHash(petalIndex + 31, row, 4) * 2 - 1) * spread * 0.7;
      fill(row < 4 ? palette.shadow : palette.light);
      textSize(row < 4 ? 7 : 6);
      text(glyphs[glyphIndex], glyphX, y);
    }
  }
}

function stippleHash(petalIndex, row, column) {
  const value = Math.sin((petalIndex + 1) * 127.1 + row * 311.7 + column * 74.7) * 43758.5453;
  return value - Math.floor(value);
}

function drawThroat(size, palette, flowerIndex) {
  noStroke();
  fill(palette.shadow);
  circle(0, 0, size * 0.24);
  textSize(7);
  textAlign(CENTER, CENTER);

  for (let mark = 0; mark < 12; mark++) {
    const angle = (TWO_PI / 12) * mark;
    const radius = size * (0.045 + (mark % 3) * 0.018);
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    fill(mark % 3 === 0 ? palette.light : "#24101f");
    if (mark % 3 === 0) {
      text([".", ":", "+", "*"][(mark + flowerIndex) % 4], x, y);
    } else {
      rect(x, y, 2.4, 2.4);
    }
  }
}

function drawFallingPetals(seconds) {
  if (seconds < BLOOM_END) return;

  for (let i = 0; i < 12; i++) {
    const age = seconds - BLOOM_END - i * 0.28;
    if (age < 0 || age > 5) continue;

    const flower = flowers[(i * 3 + 9) % flowers.length];
    const angle = i * 2.399;
    const startX = flower.x + Math.cos(angle) * flower.size * 0.22;
    const startY = flower.y + flower.size * 0.22 + Math.sin(angle) * flower.size * 0.14;
    const x = startX + Math.sin(age * 1.4 + i) * 17 + Math.cos(i * 0.7) * age * 12;
    const y = startY + (26 + (i % 3) * 7) * age + 7 * age * age;
    const alpha = 1 - constrain((age - 3.8) / 1.2, 0, 1);

    push();
    drawingContext.globalAlpha = alpha;
    translate(x, y);
    rotate(Math.sin(age * 1.3 + i) * 1.1);
    scale(0.38);
    drawPetal(flower.size * 0.7, palettes[flower.color], i, false);
    pop();
  }
}

function drawStamens(size, palette, progress) {
  push();
  scale(progress);
  stroke("#efd394");
  strokeWeight(2);
  for (let i = 0; i < 5; i++) {
    const angle = -PI / 2 + (i - 2) * 0.28;
    const startX = Math.cos(angle) * size * 0.06;
    const startY = Math.sin(angle) * size * 0.06;
    const endX = Math.cos(angle) * size * 0.25;
    const endY = -size * 0.19 + Math.sin(angle) * size * 0.11;
    line(startX, startY, endX, endY);
    noStroke();
    fill(palette.center);
    ellipse(endX, endY, size * 0.08, size * 0.045);
    stroke("#efd394");
    strokeWeight(2);
  }

  noStroke();
  fill("#f3dfa0");
  ellipse(0, 0, size * 0.11, size * 0.11);
  pop();
}

function drawPollen() {
  noStroke();
  for (let i = 0; i < 42; i++) {
    const x = 60 + ((i * 97) % 400);
    const drift = (millis() * (0.008 + (i % 3) * 0.003)) % 620;
    const y = 170 + ((i * 67 + 620 - drift) % 620);
    const shimmer = 110 + Math.sin(millis() * 0.001 + i) * 75;
    fill(i % 3 === 0 ? color(255, 164, 198, shimmer) : color(255, 220, 147, shimmer));
    circle(x, y, i % 5 === 0 ? 3 : 1.6);
  }
}
