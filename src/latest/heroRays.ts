/**
 * The band of coloured light at the top of /latest (after cyze.dev's hero): a fan of
 * soft rays pouring down from just above the top centre, coloured as a spectrum by
 * their angle, slowly swaying and drifting, inside a rounded field that fades into
 * the page. On arrival it switches on as a thin sliver, widens and pours down.
 * Plain WebGL2 at half resolution; it pauses off-screen and in a hidden tab, and
 * with reduced motion it draws one still frame. No WebGL: nothing is drawn.
 */

type Theme = { dark: boolean };

/** OKLab of her two backgrounds and the accent hue, from the page's tokens (oklch). */
const BG = { light: oklab(0.975, 0.012, 350), dark: oklab(0.19, 0.022, 350) };
/** Dark mode leans the light towards the page's pink, so its fading edge melts into the pink-black. */
const ACCENT_HUE = { light: hue(265), dark: hue(350) };
/** Light and dark looks (the dark one hotter, softer, and pulled towards the accent). */
const LOOK = {
    light: { intensity: 1.1, wave: 0.35, tint: 0, chroma: 1, contrast: 1 },
    dark: { intensity: 1.6, wave: 0.5, tint: 0.35, chroma: 0.6, contrast: 0.35 },
};
const SPEED = 0.6;
const SPREAD = 1.8;
const RAY_LENGTH = 2;
const REACH = 0.85;
const FIELD_WIDTH = 1.5;

function oklab(l: number, c: number, h: number): [number, number, number] {
    const r = (h * Math.PI) / 180;
    return [l, c * Math.cos(r), c * Math.sin(r)];
}
function hue(h: number): [number, number] {
    const r = (h * Math.PI) / 180;
    return [Math.cos(r), Math.sin(r)];
}

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 res;      // canvas pixels
uniform float ratio;   // canvas pixels per CSS pixel
uniform float time;
uniform float reveal;  // 0 → 1 as it switches on
uniform vec3 bg;       // page background, OKLab
uniform vec2 accent;   // accent hue direction
uniform float dark;
uniform float intensity, wave, tint, chroma, contrast;
out vec4 color;

const float SPEED = ${SPEED.toFixed(2)};
const float SPREAD = ${SPREAD.toFixed(2)};
const float RAY_LENGTH = ${RAY_LENGTH.toFixed(2)};
const float REACH = ${REACH.toFixed(2)};
const float FIELD_WIDTH = ${FIELD_WIDTH.toFixed(2)};

// Eased progress of the reveal between two of its moments.
float stage(float a, float b) {
    float x = clamp((reveal - a) / (b - a), 0.0, 1.0);
    return 1.0 - pow(1.0 - x, 3.0);
}

vec3 toLinear(vec3 lab) {
    vec3 lms = vec3(
        lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z,
        lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z,
        lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z);
    lms = lms * lms * lms;
    return vec3(
        4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z,
        -1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z,
        -0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.7076147010 * lms.z);
}
vec3 toSrgb(vec3 c) {
    c = max(c, 0.0);
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

// Brightness along the fan: two waves over the angle, drifting with time.
float beams(float a, float f1, float f2, float speed, float t) {
    return clamp(0.45 + 0.15 * sin(a * f1 + t * speed) + 0.3 + 0.2 * cos(-a * f2 + t * speed), 0.0, 1.0);
}

void main() {
    vec2 size = res / ratio;
    vec2 xy = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / ratio; // CSS px, y down

    // The field: an ellipse hanging from the top centre (wider on narrow screens).
    float narrow = 1.0 - smoothstep(480.0, 900.0, size.x);
    vec2 radius = vec2(
        0.5 * size.x * FIELD_WIDTH * (1.0 + 0.5 * narrow) * mix(0.15, 1.0, stage(0.0, 0.7)),
        size.y * REACH * mix(0.1, 1.0, stage(0.1, 1.0)));
    float field = length(vec2(xy.x - 0.5 * size.x, xy.y) / radius);
    if (field >= 1.0) { color = vec4(0.0); return; }

    float t = time * SPEED;
    // The light sits above the top and wanders a little, on two unrelated periods.
    float drift = sin(t * 0.21) * 0.6 + sin(t * 0.13 + 1.7) * 0.4;
    vec2 d = xy - vec2((0.5 + 0.05 * drift) * size.x, -0.2 * size.y);
    float dist = length(d);
    float a = atan(d.x, d.y);
    float sway = a + wave * 0.12 * sin(t * 2.0 + dist * 0.02 + a * 2.3);

    float spread = SPREAD * mix(0.25, 1.0, stage(0.15, 0.7));
    float fan = pow(max(cos(sway), 0.0), 1.0 / spread);
    float reach = clamp((size.x * RAY_LENGTH - dist) / (size.x * RAY_LENGTH), 0.0, 1.0);
    float rays = fan * reach * (beams(sway, 21.7, 12.7, 1.5, t) * 0.5 + beams(sway, 13.4, 10.8, 1.1, t) * 0.4);
    rays = max(mix(0.55, rays, contrast), 0.0);

    // A spectrum across the fan, travelling slowly.
    float h = 6.28318530718 * (a * 0.55 + t * 0.02);
    float crest = smoothstep(0.55, 0.9, rays);
    float L = mix(0.72, 0.78, dark) + crest * mix(0.04, 0.08, dark);
    float C = chroma * mix(0.19, 0.17, dark) * (1.0 - 0.35 * crest * dark);
    vec3 lab = vec3(L, C * cos(h), C * sin(h));
    lab.yz = mix(lab.yz, accent * C, tint);

    float fall = 1.0 - field * field;
    fall = fall * fall * fall;
    float bloom = stage(0.0, 0.5) * (1.0 + 0.15 * sin(3.14159265 * stage(0.4, 1.0)));
    float energy = max(intensity * bloom * rays * fall, 0.0);
    float s = mix(min(energy, 1.0), 1.0 - exp(-1.4 * energy), dark);

    // The light itself, laid over the page with transparency (not mixed into a painted copy of
    // the background): as it fades, the page, and its faint grid, show through, so it has no edge.
    // On dark, it dims faster than it fades, like light sinking into the dark.
    float alpha = mix(s, pow(s, 1.7), dark);
    vec3 rgb = toSrgb(toLinear(lab));
    rgb += (fract(sin(dot(gl_FragCoord.xy + fract(time), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
    color = vec4(clamp(rgb, 0.0, 1.0) * alpha, alpha);
}`;

export function mountRays(host: HTMLElement, theme: Theme, revealMs: number) {
    const canvas = document.createElement('canvas');
    host.appendChild(canvas);
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true });
    if (!gl) {
        canvas.remove();
        return null;
    }
    const compile = (type: number, src: string) => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
        return s;
    };
    const prog = gl.createProgram()!;
    try {
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    } catch {
        canvas.remove();
        return null;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = { res: u('res'), ratio: u('ratio'), time: u('time'), reveal: u('reveal'), bg: u('bg'), accent: u('accent'), dark: u('dark'), intensity: u('intensity'), wave: u('wave'), tint: u('tint'), chroma: u('chroma'), contrast: u('contrast') };

    const setTheme = (t: Theme) => {
        const k = t.dark ? 'dark' : 'light';
        const look = LOOK[k];
        gl.uniform3fv(U.bg, BG[k]);
        gl.uniform2fv(U.accent, ACCENT_HUE[k]);
        gl.uniform1f(U.dark, t.dark ? 1 : 0);
        gl.uniform1f(U.intensity, look.intensity);
        gl.uniform1f(U.wave, look.wave);
        gl.uniform1f(U.tint, look.tint);
        gl.uniform1f(U.chroma, look.chroma);
        gl.uniform1f(U.contrast, look.contrast);
    };
    setTheme(theme);

    // Half resolution (the light is soft), at most 1.25 × the screen's density.
    let ratio = 1;
    const size = () => {
        ratio = Math.min(window.devicePixelRatio || 1, 1.25) * 0.5;
        canvas.width = Math.max(1, Math.round(host.clientWidth * ratio));
        canvas.height = Math.max(1, Math.round(host.clientHeight * ratio));
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(U.res, canvas.width, canvas.height);
        gl.uniform1f(U.ratio, ratio);
    };
    size();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let visible = true;
    let raf = 0;
    const draw = (now: number) => {
        const t = reduced ? 8 : (now - start) / 1000;
        const r = reduced ? 1 : Math.min(1, (now - start) / revealMs);
        gl.uniform1f(U.time, t);
        gl.uniform1f(U.reveal, r);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
        raf = 0;
        draw(now);
        if (!reduced && visible && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const kick = () => {
        if (!raf) raf = requestAnimationFrame(loop);
    };
    kick();

    const ro = new ResizeObserver(() => {
        size();
        kick();
    });
    ro.observe(host);
    const io = new IntersectionObserver(
        ([e]) => {
            visible = !!e?.isIntersecting;
            if (visible) kick();
        },
        { rootMargin: '64px' },
    );
    io.observe(host);
    document.addEventListener('visibilitychange', kick);

    return {
        setTheme(t: Theme) {
            setTheme(t);
            kick();
        },
        dispose() {
            cancelAnimationFrame(raf);
            ro.disconnect();
            io.disconnect();
            document.removeEventListener('visibilitychange', kick);
            gl.getExtension('WEBGL_lose_context')?.loseContext();
            canvas.remove();
        },
    };
}
