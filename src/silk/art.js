const caterpillarSegments = document.getElementById('art-chenille-segments');
const caterpillarParts = document.getElementById('art-chenille-pieces');
const caterpillarStrips = document.getElementById('art-chenille-articulations');

function caterpillarPart(g, cell, x, y, scale = 1, height = scale) {
  g.imageSmoothingEnabled = false;
  g.drawImage(
    caterpillarParts, (cell % 8) * 64, Math.floor(cell / 8) * 64, 64, 64,
    x - 32 * scale, y - 32 * height, 64 * scale, 64 * height,
  );
}

function caterpillarEye(g, x, y, radius, cell, open) {
  const scale = radius / (cell < 12 ? 24 : 20);
  caterpillarPart(g, cell, x, y, scale, Math.max(0.06, open) * scale);
  if (cell >= 12 && radius > 4)
    caterpillarPart(g, 22, x - radius * 0.145, y - radius * 0.454 * open + radius * 0.04, radius / 40);
}

// Stretch an editable strip between the current positions of two joints.
function caterpillarStrip(g, row, x, y, endX, endY, width) {
  const dx = endX - x, dy = endY - y;
  const length = Math.hypot(dx, dy);
  if (!length || width <= 0) return;
  g.save();
  g.transform(dx / length, dy / length, -dy / length, dx / length, x, y);
  g.imageSmoothingEnabled = false;
  g.drawImage(caterpillarStrips, 0, row * 16, 32, 16, 0, -width / 2, length, width);
  g.restore();
}

// Map the base and tip of the spike sprite onto its animated triangle.
function caterpillarSpike(g, cell, x, y, tipX, tipY, endX, endY) {
  const baseX = (x + endX) / 2, baseY = (y + endY) / 2;
  g.save();
  g.transform((endX - x) / 16, (endY - y) / 16, (baseX - tipX) / 20, (baseY - tipY) / 20, baseX, baseY);
  caterpillarPart(g, cell, 0, -10);
  g.restore();
}

function drawCarapace({ g, glow, rand, ease }, u, v, w, segment, t, revealEyes = false, turn = 0) {
  const { sin, cos, sqrt, PI } = Math;
  if (u < -w * 2 || u > 640 + 2 * w) return;
  const scale = w / 40;
  g.imageSmoothingEnabled = false;
  const facing = cos(turn);
  const sideView = sin(turn);
  const tile = !segment && facing < 0 ? 9 : segment;
  g.drawImage(
    caterpillarSegments, (tile % 5) * 128, Math.floor(tile / 5) * 128, 128, 128,
    u - 64 * scale, v - 64 * scale, 128 * scale, 128 * scale,
  );
  if (segment) {
    if (revealEyes && segment <= 8)
      caterpillarEye(g, u, v + 0.1 * w, w * 0.32, 11 + segment, ease(4.5 + segment * 0.28, 4.9 + segment * 0.28));
  } else {
    for (const side of [-1, 1]) {
      let px = u + side * w * 0.58,
        py = v - w * 0.44;
      for (let j = 1; j <= 12; j++) {
        const a = j / 12,
          X = u + side * w * (0.58 + a * 0.65) + sin(t * 3 + a * 5) * w * a * 0.12,
          Y = v - w * (0.44 + 1.6 * a - 0.44 * a * a);
        caterpillarStrip(g, j > 9 ? 1 : 0, px, py, X, Y, w * (0.12 - 0.1 * a));
        px = X;
        py = Y;
      }
      glow(px, py, w * 0.22, '#ffbb5088');
      caterpillarPart(g, 29, px, py, w * 0.01);
    }
    for (let j = 0; j < 24; j++) {
      const a = (j * PI) / 12,
        q = 1.13 + 0.14 * sin(j * 7 + t * 2);
      caterpillarSpike(
        g, j % 3 ? 30 : 31,
        u + w * 0.91 * cos(a - 0.1), v + w * 0.91 * sin(a - 0.1),
        u + w * q * cos(a), v + w * q * sin(a),
        u + w * 0.91 * cos(a + 0.1), v + w * 0.91 * sin(a + 0.1),
      );
    }
    if (facing < -0.95) return;
    const open = ease(7.7, 8.5);
    for (let j = 0; j < 120; j++) {
      const a = j * 2.39996 + 0.05 * t,
        q = sqrt((j + 0.5) / 120) * 0.94;
      if (q < 0.32) continue;
      const localX = q * cos(a);
      const depth = sqrt(1 - q * q);
      const visibility = depth * facing - localX * sideView;
      if (visibility <= 0) continue;
      const xx = u + w * (localX * facing + depth * sideView),
        yy = v + w * q * sin(a);
      const lid = 0.08 + 0.92 * ease(4.5 + q * 2, 5.3 + q * 2) * (0.86 + 0.14 * sin(t * 4 + j));
      caterpillarEye(g, xx, yy, w * (0.047 + 0.037 * rand(j)) * Math.min(1, visibility * 4), j % 5 ? 20 : 21, lid);
    }
    if (facing > 0) {
      g.save();
      g.translate(u + w * 0.94 * sideView, v);
      g.scale(facing, 1);
      glow(0, 0, w * 0.6, '#ff482666');
      caterpillarEye(g, 0, 0, w * 0.34, 21, 0.05 + open * 0.95);
      g.restore();
    }
  }
}
