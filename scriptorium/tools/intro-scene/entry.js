// Entry of public/intro/intro-scene.js: Subterra's title backdrop, Olomouc atmosphere and weather sound.
// Labels, buttons and audio context stay in src/systems/IntroScreen.js.
import { TitleTorchBackdrop } from 'subterra/components/TitleTorchBackdrop';
import {
    initialOlomoucAtmosphere, fetchLiveOlomoucAtmosphere, refreshOlomoucClock,
    getPresetAtmosphere, nextAtmospherePreset
} from 'subterra/game/titleAtmosphere';
import { TitleWeatherAudio } from 'subterra/game/audio/titleWeatherAudio';
import { mountComponent } from './react-shim.js';

// Same refresh rhythm as Subterra's useOlomoucAtmosphere: clock every minute, weather every 15 minutes.
function mount(stage, { onChange, onLightning }) {
    const canvas = document.createElement('canvas');
    canvas.className = 'intro-canvas';
    stage.appendChild(canvas);

    const view = mountComponent(TitleTorchBackdrop, canvas);
    const controller = new AbortController();
    const atNow = atmosphere => refreshOlomoucClock(atmosphere, new Date(), window.location.search);
    let live = atNow(initialOlomoucAtmosphere());
    let presetId = 'live';
    let pending = false;

    const publish = () => {
        const atmosphere = presetId === 'live' ? live : getPresetAtmosphere(presetId);
        view.render({ atmosphere, onLightning });
        onChange(atmosphere, presetId !== 'live');
    };
    const tick = () => { live = atNow(live); publish(); };
    const load = async () => {
        if (pending) return;
        pending = true;
        try {
            const next = await fetchLiveOlomoucAtmosphere(controller.signal);
            if (!controller.signal.aborted) { live = atNow(next); publish(); }
        } finally { pending = false; }
    };
    const resume = () => { if (document.visibilityState === 'visible') { tick(); load(); } };

    publish();
    load();
    const clockTimer = window.setInterval(tick, 60000);
    const weatherTimer = window.setInterval(load, 15 * 60000);
    document.addEventListener('visibilitychange', resume);

    return {
        cyclePreview() { presetId = nextAtmospherePreset(presetId); publish(); },
        refresh: publish,
        destroy() {
            controller.abort();
            window.clearInterval(clockTimer);
            window.clearInterval(weatherTimer);
            document.removeEventListener('visibilitychange', resume);
            view.unmount();
            canvas.remove();
        }
    };
}

window.IntroScene = {
    mount,
    createWeatherAudio: (context, destination) => new TitleWeatherAudio(context, destination)
};
