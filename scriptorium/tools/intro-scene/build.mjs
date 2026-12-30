// Rebuilds public/intro/intro-scene.js from the Subterra sources. Subterra stays the source of the scene.
// Usage: node tools/intro-scene/build.mjs <path to Subterraneum-v0.1>   (its node_modules provide esbuild)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const introDir = path.resolve(here, '../../public/intro');
const subterra = path.resolve(process.argv[2] || path.resolve(here, '../../../../Subterraneum-v0.1'));
const source = path.join(subterra, 'src');
if (!fs.existsSync(path.join(source, 'components/TitleTorchBackdrop.tsx'))) {
    console.error(`Subterra sources not found in ${subterra}\nUsage: node tools/intro-scene/build.mjs <path to Subterraneum-v0.1>`);
    process.exit(1);
}
const esbuild = createRequire(path.join(subterra, 'package.json'))('esbuild');

let commit = 'unknown';
try { commit = execFileSync('git', ['-C', subterra, 'rev-parse', '--short', 'HEAD']).toString().trim(); } catch { }

// Deviations from Subterra: its own title art (a lectern with an open codex instead of the chest), a self-turning leaf,
// and on portrait phones the art is pushed further left (cross and corridor).
const TITLE_ART = 'title-key-art-lectern.webp'; // local art in public/intro, not copied from Subterra
const FOCAL_PATCH = [
    '{ fx: 0.79, fy: 0.46 } : { fx: 0.76, fy: 0.42 }',
    '{ fx: 0.97, fy: 0.46 } : { fx: 0.97, fy: 0.42 }'
];

const scriptoriumScene = {
    name: 'scriptorium-scene',
    setup(build) {
        build.onResolve({ filter: /^scriptorium-page-turn$/ }, () => ({ path: path.join(here, 'page-turn-overlay.js') }));
        build.onResolve({ filter: /^react$/ }, () => ({ path: path.join(here, 'react-shim.js') }));
        build.onResolve({ filter: /^subterra\// }, args => {
            const base = path.join(source, args.path.slice('subterra/'.length));
            return { path: [base + '.tsx', base + '.ts'].find(p => fs.existsSync(p)) };
        });
        // Images become plain URLs, and the files are copied next to the other intro assets.
        build.onResolve({ filter: /\.(png|jpg)$/ }, args => ({ path: path.resolve(args.resolveDir, args.path), namespace: 'asset' }));
        build.onLoad({ filter: /.*/, namespace: 'asset' }, args => {
            const name = path.basename(args.path);
            if (name === 'title-key-art.jpg') {
                if (!fs.existsSync(path.join(introDir, TITLE_ART))) throw new Error('Missing Scriptorium title art: ' + TITLE_ART);
                return { contents: `export default '/intro/${TITLE_ART}';`, loader: 'js' };
            }
            const folder = name.startsWith('cat-') ? 'fauna/' : '';
            fs.mkdirSync(path.join(introDir, folder), { recursive: true });
            fs.copyFileSync(args.path, path.join(introDir, folder, name));
            return { contents: `export default '/intro/${folder}${name}';`, loader: 'js' };
        });
        build.onLoad({ filter: /TitleTorchBackdrop\.tsx$/ }, args => {
            const code = fs.readFileSync(args.path, 'utf8');
            if (!code.includes(FOCAL_PATCH[0])) throw new Error('coverFocal() changed in Subterra - update FOCAL_PATCH');
            const init = 'img.src = titleBg;';
            const draw = '// Warm wall torch bounce on masonry & chest';
            if (code.split(init).length !== 2 || code.split(draw).length !== 2) {
                throw new Error('TitleTorchBackdrop changed in Subterra - update the page turn hook');
            }
            const patched = "import { createPageTurnOverlay } from 'scriptorium-page-turn';\n"
                + code.replace(FOCAL_PATCH[0], FOCAL_PATCH[1])
                    .replace(init, init + '\n    const pageTurn = createPageTurnOverlay();')
                    .replace(draw, 'if (darkPlate && dayPlate) pageTurn.draw(ctx, drawX, drawY, drawW, drawH, dt, atmoRef.current);\n      ' + draw);
            return { contents: patched, loader: 'tsx' };
        });
    }
};

await esbuild.build({
    entryPoints: [path.join(here, 'entry.js')],
    outfile: path.join(introDir, 'intro-scene.js'),
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2020',
    charset: 'utf8',
    jsx: 'transform',
    tsconfigRaw: '{"compilerOptions":{"jsx":"react"}}',
    banner: { js: `/* GENERATED from Subterraneum-v0.1 ${commit} by tools/intro-scene/build.mjs - do not edit by hand. */` },
    plugins: [scriptoriumScene]
});
console.log(`public/intro/intro-scene.js built from Subterraneum-v0.1 ${commit}`);
