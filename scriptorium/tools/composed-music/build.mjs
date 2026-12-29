// Rebuilds src/systems/ComposedMusic.js from the Subterra sources. Subterra stays the source of the music.
// Usage: node tools/composed-music/build.mjs <path to Subterraneum-v0.1>   (its node_modules provide esbuild)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outfile = path.resolve(here, '../../src/systems/ComposedMusic.js');
const subterra = path.resolve(process.argv[2] || path.resolve(here, '../../../../Subterraneum-v0.1'));
const source = path.join(subterra, 'src');
if (!fs.existsSync(path.join(source, 'game/audio/musicaSynth.ts'))) {
    console.error(`Subterra sources not found in ${subterra}\nUsage: node tools/composed-music/build.mjs <path to Subterraneum-v0.1>`);
    process.exit(1);
}
const esbuild = createRequire(path.join(subterra, 'package.json'))('esbuild');

let commit = 'unknown';
try { commit = execFileSync('git', ['-C', subterra, 'rev-parse', '--short', 'HEAD']).toString().trim(); } catch { }

// The one deviation from Subterra: a hidden tab gets its timers once a second, so notes are scheduled further ahead.
const HIDDEN_PATCH = [
    'horizon=now+.22;',
    "horizon=now+(typeof document!=='undefined'&&document.hidden?1.5:.22);"
];

const scriptoriumMusic = {
    name: 'scriptorium-music',
    setup(build) {
        build.onResolve({ filter: /^subterra\// }, args => ({
            path: path.join(source, args.path.slice('subterra/'.length) + '.ts')
        }));
        build.onLoad({ filter: /musicaSynth\.ts$/ }, args => {
            const code = fs.readFileSync(args.path, 'utf8');
            if (!code.includes(HIDDEN_PATCH[0])) throw new Error('schedule() changed in Subterra - update HIDDEN_PATCH');
            return { contents: code.replace(HIDDEN_PATCH[0], HIDDEN_PATCH[1]), loader: 'ts' };
        });
    }
};

await esbuild.build({
    entryPoints: [path.join(here, 'entry.js')],
    outfile,
    bundle: true,
    format: 'iife',
    globalName: 'ComposedMusic',
    target: 'es2020',
    charset: 'utf8',
    banner: { js: `// GENERATED from Subterraneum-v0.1 ${commit} by tools/composed-music/build.mjs - do not edit by hand.\n// Lumen sub terra and Vox abyssi (music tracks IV and V).` },
    plugins: [scriptoriumMusic]
});
console.log(`src/systems/ComposedMusic.js built from Subterraneum-v0.1 ${commit}`);
