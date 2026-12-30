// A leaf of the book on the reading desk turns by itself, drawn from the pixels already on the canvas
// (no sprite sheet). Call after the day/dark plates and before the light, weather and fauna layers.
const ART_W = 1672;
const ART_H = 941;

// Page outlines in title-art pixels. Sides run from the top down, top and bottom from the gutter outwards.
const GUTTER = [[921.5, 548], [928, 557], [936, 569], [944, 580], [950, 591], [956, 603], [961, 614]];
const RIGHT = {
    top: [[921.5, 548], [930, 543], [945, 542], [965, 543], [989, 544]],
    bottom: [[961, 614], [970, 610.5], [1000, 609], [1033, 610]],
    edge: [[989, 544], [1001, 560], [1012, 578], [1021, 594], [1028, 603], [1033, 610]]
};
const LEFT = {
    top: [[921.5, 548], [915, 544], [888, 543], [860, 544], [854, 546]],
    bottom: [[961, 614], [932, 610], [890, 614]],
    edge: [[854, 546], [866, 566], [878, 590], [890, 614]]
};
const LIFT = [-4, -58];                                 // where the outer edge is when the leaf stands upright
const SOURCE = { x: 848, y: 536, w: 190, h: 82 };       // both pages lying flat
const SHEET = { x: 842, y: 470, w: 200, h: 150 };       // everything the moving leaf can cover
const NU = 18;                                          // strips from gutter to outer edge
const NV = 4;                                           // rows from top to bottom
const CURL = 0.75;                                      // how far the outer edge trails behind, radians

// Point at fraction t of a polyline's length.
function along(line, t) {
    const lengths = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
    let rest = t * lengths.reduce((sum, l) => sum + l, 0);
    let i = 0;
    while (i < lengths.length - 1 && rest > lengths[i]) rest -= lengths[i++];
    const k = lengths[i] ? rest / lengths[i] : 0;
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * k, line[i][1] + (line[i + 1][1] - line[i][1]) * k];
}

// Coons patch over the four edges of a flat page: grid[row][column], column 0 lies in the gutter.
function pageGrid(page) {
    const g0 = GUTTER[0], g1 = GUTTER[GUTTER.length - 1];
    const e0 = page.edge[0], e1 = page.edge[page.edge.length - 1];
    return Array.from({ length: NV + 1 }, (_, j) => {
        const v = j / NV, g = along(GUTTER, v), e = along(page.edge, v);
        return Array.from({ length: NU + 1 }, (_, i) => {
            const u = i / NU, top = along(page.top, u), bottom = along(page.bottom, u);
            return [0, 1].map(a => (1 - v) * top[a] + v * bottom[a] + (1 - u) * g[a] + u * e[a]
                - ((1 - u) * (1 - v) * g0[a] + u * (1 - v) * e0[a] + (1 - u) * v * g1[a] + u * v * e1[a]));
        });
    });
}

function makeCanvas() {
    const canvas = document.createElement('canvas');
    return { canvas, g: canvas.getContext('2d') };
}

function path(g, points) {
    g.beginPath();
    points.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
}

// Maps the source triangle s onto the destination triangle d.
function triangle(g, image, s, d) {
    const [[u0, v0], [u1, v1], [u2, v2]] = s;
    const den = u0 * (v1 - v2) + u1 * (v2 - v0) + u2 * (v0 - v1);
    if (Math.abs(den) < 1e-3) return;
    const solve = k => [
        (d[0][k] * (v1 - v2) + d[1][k] * (v2 - v0) + d[2][k] * (v0 - v1)) / den,
        (d[0][k] * (u2 - u1) + d[1][k] * (u0 - u2) + d[2][k] * (u1 - u0)) / den,
        (d[0][k] * (u1 * v2 - u2 * v1) + d[1][k] * (u2 * v0 - u0 * v2) + d[2][k] * (u0 * v1 - u1 * v0)) / den
    ];
    const [a, c, e] = solve(0), [b, dd, f] = solve(1);
    const cx = (d[0][0] + d[1][0] + d[2][0]) / 3, cy = (d[0][1] + d[1][1] + d[2][1]) / 3;
    // Grow the clip by a fraction of a pixel so neighbouring triangles leave no hairline.
    const grown = d.map(p => {
        const len = Math.hypot(p[0] - cx, p[1] - cy) || 1;
        return [p[0] + (p[0] - cx) / len * 0.8, p[1] + (p[1] - cy) / len * 0.8];
    });
    g.save();
    path(g, grown);
    g.clip();
    g.setTransform(a, b, c, dd, e, f);
    g.drawImage(image, 0, 0);
    g.restore();
}

export function createPageTurnOverlay() {
    const flat = { right: pageGrid(RIGHT), left: pageGrid(LEFT) };
    const source = makeCanvas();
    const sheet = makeCanvas();
    const verso = makeCanvas();
    let progress = -1;
    let wait = 2.5;
    let duration = 1.5;

    function leaf(theta) {
        const grid = flat.right.map((row, j) => {
            const points = [row[0]];
            for (let i = 1; i <= NU; i++) {
                const s = (i - 0.5) / NU;
                const phi = Math.min(Math.PI, Math.max(0, theta - CURL * Math.sin(theta) * s));
                const c = Math.cos(phi), k = Math.sin(phi) / NU, w = Math.abs(c);
                const page = c >= 0 ? row : flat.left[j];
                const prev = points[i - 1];
                points.push([
                    prev[0] + w * (page[i][0] - page[i - 1][0]) + k * LIFT[0],
                    prev[1] + w * (page[i][1] - page[i - 1][1]) + k * LIFT[1]
                ]);
            }
            return points;
        });
        return grid;
    }

    function render(ctx, drawX, drawY, drawW, drawH) {
        const m = ctx.getTransform();
        const sx = drawW / ART_W * m.a, sy = drawH / ART_H * m.d;
        const ox = drawX * m.a + m.e, oy = drawY * m.d + m.f;
        const dev = p => [ox + p[0] * sx, oy + p[1] * sy];

        // Texture = the flat pages as they are on the canvas now, so day, night and storm tones match.
        const srcX = ox + SOURCE.x * sx, srcY = oy + SOURCE.y * sy;
        source.canvas.width = Math.ceil(SOURCE.w * sx);
        source.canvas.height = Math.ceil(SOURCE.h * sy);
        source.g.drawImage(ctx.canvas, srcX, srcY, SOURCE.w * sx, SOURCE.h * sy, 0, 0, SOURCE.w * sx, SOURCE.h * sy);
        const tex = p => [(p[0] - SOURCE.x) * sx, (p[1] - SOURCE.y) * sy];

        const theta = Math.PI * progress * progress * (3 - 2 * progress);

        // The back of the leaf is another page of text: the facing page's lines without its initial.
        // It turns into the facing page itself only as it settles, so the loop closes without a jump.
        const landed = Math.min(1, Math.max(0, (theta / Math.PI - 0.86) / 0.14));
        if (theta > 0.3 && landed < 1) {
            verso.canvas.width = source.canvas.width;
            verso.canvas.height = source.canvas.height;
            for (let i = 0; i < NU; i++) {
                for (let j = 0; j < NV; j++) {
                    const from = [flat.right[j][NU - i], flat.right[j][NU - i - 1], flat.right[j + 1][NU - i - 1], flat.right[j + 1][NU - i]].map(tex);
                    const to = [flat.left[j][i], flat.left[j][i + 1], flat.left[j + 1][i + 1], flat.left[j + 1][i]].map(tex);
                    triangle(verso.g, source.canvas, [from[0], from[1], from[2]], [to[0], to[1], to[2]]);
                    triangle(verso.g, source.canvas, [from[0], from[2], from[3]], [to[0], to[2], to[3]]);
                }
            }
            source.g.globalAlpha = 1 - landed;
            source.g.drawImage(verso.canvas, 0, 0);
            source.g.globalAlpha = 1;
        }
        const lifted = Math.sin(theta);
        const grid = leaf(theta);
        const shX = ox + SHEET.x * sx, shY = oy + SHEET.y * sy;
        sheet.canvas.width = Math.ceil(SHEET.w * sx);
        sheet.canvas.height = Math.ceil(SHEET.h * sy);
        const on = p => [(p[0] - SHEET.x) * sx, (p[1] - SHEET.y) * sy];

        for (let i = 0; i < NU; i++) {
            for (let j = 0; j < NV; j++) {
                const q = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
                // Paper shows the face of the right page while it is wound the same way as when lying there.
                let area = 0;
                for (let k = 0; k < 4; k++) area += q[k][0] * q[(k + 1) % 4][1] - q[(k + 1) % 4][0] * q[k][1];
                const face = area >= 0 ? flat.right : flat.left;
                const s = [face[j][i], face[j][i + 1], face[j + 1][i + 1], face[j + 1][i]].map(tex);
                const d = q.map(on);
                triangle(sheet.g, source.canvas, [s[0], s[1], s[2]], [d[0], d[1], d[2]]);
                triangle(sheet.g, source.canvas, [s[0], s[2], s[3]], [d[0], d[2], d[3]]);
            }
        }

        // Shade the leaf once, so no stripes appear between strips.
        const a = on(grid[NV >> 1][0]), b = on(grid[NV >> 1][NU]);
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1) {
            const shade = sheet.g.createLinearGradient(a[0], a[1], b[0], b[1]);
            for (let i = 0; i <= 6; i++) {
                const phi = Math.min(Math.PI, Math.max(0, theta - CURL * lifted * (i / 6)));
                const dark = Math.cos(phi) >= 0 ? 0.36 : 0.24;
                shade.addColorStop(i / 6, `rgba(34,14,2,${(dark * Math.sin(phi)).toFixed(3)})`);
            }
            sheet.g.globalCompositeOperation = 'source-atop';
            sheet.g.fillStyle = shade;
            sheet.g.fillRect(0, 0, sheet.canvas.width, sheet.canvas.height);
            sheet.g.globalCompositeOperation = 'source-over';
        }

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        // Shadow the leaf throws on the page under it.
        const under = theta < Math.PI / 2 ? flat.right : flat.left;
        const reach = Math.min(NU, Math.round((Math.abs(Math.cos(theta)) * 0.85 + 0.3) * NU));
        const outline = [...under[0].slice(0, reach + 1), ...under.map(row => row[reach]), ...under[NV].slice(0, reach + 1).reverse()];
        path(ctx, outline.map(dev));
        ctx.fillStyle = `rgba(30,12,0,${(0.3 * lifted).toFixed(3)})`;
        ctx.fill();
        ctx.drawImage(sheet.canvas, shX, shY);
        // Lit paper edge.
        if (lifted > 0.05) {
            ctx.beginPath();
            grid.forEach((row, j) => {
                const p = dev(row[NU]);
                j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
            });
            ctx.strokeStyle = `rgba(255,222,170,${(0.6 * lifted).toFixed(3)})`;
            ctx.lineWidth = Math.max(1, sx * 1.1);
            ctx.stroke();
        }
        ctx.restore();
    }

    return {
        draw(ctx, drawX, drawY, drawW, drawH, dt, atmosphere) {
            if (!(dt > 0)) return; // reduced motion keeps the book still
            const storm = atmosphere.stormIntensity > 0.5;
            const windy = storm || atmosphere.windKmh >= 22;
            if (progress < 0) {
                // A change of weather shortens a long calm pause.
                wait = Math.min(wait, storm ? 6.5 : windy ? 15 : 40) - dt;
                if (wait > 0) return;
                progress = 0;
                duration = storm ? 0.9 : windy ? 1.15 : 1.6;
            } else {
                progress += dt / duration;
            }
            if (progress >= 1) {
                progress = -1;
                const [from, to] = storm ? [3.5, 6.5] : windy ? [8, 15] : [25, 40];
                wait = from + Math.random() * (to - from);
                return;
            }
            if (progress > 0) render(ctx, drawX, drawY, drawW, drawH);
        }
    };
}
