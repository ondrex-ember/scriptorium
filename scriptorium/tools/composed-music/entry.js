// Scriptorium's engine around the two pieces composed for Subterra (tracks IV and V).
// Scores and synthesizer are Subterra's. They are required lazily: nothing is arranged until first use.
const synth = () => require('subterra/game/audio/musicaSynth');
const playlist = () => require('subterra/game/audio/musicaPlaylist');

// Length of a piece, for the player before the piece has been started. Arranges the scores on first use.
export function trackInfo(id) {
    const track = playlist().trackById(id);
    return { duration: track.duration, movements: track.movements.length };
}

// Output level. Measured RMS with 1.0: I -11 dB, II -21 dB, III -8 dB, IV -29 dB, V -27 dB; 3.5 puts IV and V between II and I.
const LEVEL = 3.5;

// Same interface as the generative engines (start/stop/_started), plus pause, seek, repeat and info for the player.
// repeat: 'one' loops the chosen piece, 'all' plays Lumen sub terra and Vox abyssi in turn.
export function create(ctx, destination, id, repeat = 'one') {
    const { MusicaTransport } = synth();
    const out = ctx.createGain();
    out.gain.value = LEVEL;
    out.connect(destination);
    const transport = new MusicaTransport(ctx, out, id, repeat);
    let disposed = false;
    let paused = false;
    // The transport starts only on a running context, so wait for it if the browser has not resumed yet.
    const activate = () => { if (engine._started && !paused && ctx.state === 'running') transport.setActive(true); };
    const engine = {
        _started: false,
        start() {
            if (this._started || disposed) return;
            this._started = true;
            ctx.addEventListener('statechange', activate);
            activate();
        },
        stop() {
            if (disposed) return;
            disposed = true;
            this._started = false;
            ctx.removeEventListener('statechange', activate);
            transport.dispose();
            out.disconnect();
        },
        // Pause keeps the position; stop() discards the engine.
        pause() { if (disposed) return; paused = true; transport.setActive(false); },
        resume() { if (disposed) return; paused = false; activate(); },
        seek(seconds) { transport.seek(seconds); },
        setRepeat(mode) { transport.setRepeat(mode); },
        // movement is 1-based, for the translated names (music.movement.<id><n>).
        info() {
            const { track, position } = transport.current;
            const count = track.movements.length;
            const movement = Math.min(count - 1, Math.floor(position / (track.duration / count))) + 1;
            return { id: track.id, position, duration: track.duration, movement };
        }
    };
    return engine;
}
