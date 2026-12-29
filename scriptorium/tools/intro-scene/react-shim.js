// Just enough of React to run Subterra's TitleTorchBackdrop on a plain canvas.
// The component uses useRef, useEffect (run once) and JSX for one <canvas ref>.
let instance = null;

export function useRef(initial) {
    const i = instance.cursor++;
    if (!(i in instance.slots)) instance.slots[i] = { current: initial };
    return instance.slots[i];
}

export function useEffect(effect) {
    if (instance.first) instance.effects.push(effect);
}

function createElement(type, props) {
    if (type === 'canvas' && props && props.ref) instance.canvasRef = props.ref;
    return null;
}

export function mountComponent(component, canvas) {
    const own = { slots: [], effects: [], cursor: 0, first: true, canvasRef: null, cleanups: [] };
    return {
        render(props) {
            instance = own;
            own.cursor = 0;
            component(props);
            if (!own.first) return;
            own.first = false;
            if (!own.canvasRef) throw new Error('intro-scene: the backdrop rendered no <canvas ref>');
            own.canvasRef.current = canvas;
            own.cleanups = own.effects.map(effect => effect());
        },
        unmount() {
            own.cleanups.forEach(cleanup => { if (typeof cleanup === 'function') cleanup(); });
            own.cleanups = [];
        }
    };
}

export default { createElement };
