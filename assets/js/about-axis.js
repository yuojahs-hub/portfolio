(() => {
    "use strict";

    const canvas = document.querySelector(".about-axis");

    if (!(canvas instanceof HTMLCanvasElement)) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    const gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
    });

    if (!gl) return;

    /* Vertex shader */

    const vs = `
        attribute vec3 position, normal;
        uniform vec3 rotation;
        varying vec3 P, N, Q, L;

        void main() {
            float a = cos(rotation.x);
            float b = sin(rotation.x);

            mat3 X = mat3(
                1., 0., 0.,
                0., a, b,
                0., -b, a
            );

            a = cos(rotation.y);
            b = sin(rotation.y);

            mat3 Y = mat3(
                a, 0., -b,
                0., 1., 0.,
                b, 0., a
            );

            a = cos(rotation.z);
            b = sin(rotation.z);

            mat3 Z = mat3(
                a, b, 0.,
                -b, a, 0.,
                0., 0., 1.
            );

            mat3 M = Z * X * Y;

            P = position;
            L = normal;
            Q = M * position;
            N = M * normal;

            gl_Position = vec4(
                Q.x * 3.18,
                Q.y * 3.18,
                -Q.z,
                4.4 - Q.z
            );
        }
    `;

    /* Chrome material */

    const fs = `
        precision highp float;

        varying vec3 P, N, Q, L;

        float h(vec3 p) {
            p = fract(p * .3183099 + vec3(.12, .48, .71));
            p *= 17.;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 p) {
            vec3 i = floor(p);
            vec3 f = fract(p);

            f = f * f * (3. - 2. * f);

            return mix(
                mix(
                    mix(h(i), h(i + vec3(1, 0, 0)), f.x),
                    mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x),
                    f.y
                ),
                mix(
                    mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x),
                    mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x),
                    f.y
                ),
                f.z
            );
        }

        float fbm(vec3 p) {
            return .52 * noise(p)
                + .25 * noise(p * 2.03)
                + .15 * noise(p * 4.13)
                + .08 * noise(p * 8.29);
        }

        void main() {
            vec3 n = normalize(N);
            vec3 v = normalize(vec3(0., 0., 4.4) - Q);

            vec3 warp = vec3(
                fbm(P * 4.5),
                fbm(P * 4.5 + 4.),
                fbm(P * 4.5 + 9.)
            );

            vec3 p = P * 6. + warp * 2.4;

            float coarse = fbm(p);
            float fine = fbm(p * 4.7);
            float detail = fbm(p * 10.);

            float vein =
                1. - smoothstep(.008, .026, abs(coarse - .50));

            float micro =
                1. - smoothstep(.008, .035, abs(fine - .52));

            vec3 r = reflect(
                -v,
                normalize(n + (warp - .5) * .13)
            );

            float env = fbm(r * 4.2 + vec3(1.5, 5.3, -2.1));

            float band =
                1. - smoothstep(.1, .28, abs(r.y + .4 * r.x - .35));

            float reflectField = max(
                smoothstep(.4, .66, env) * .65,
                band
            );

            float scratch = vein * .76 + micro * .52;

            float dust = h(floor(P * 245.));

            float broken =
                smoothstep(.56, .76, fine + dust * .19);

            float rim = pow(1. - abs(dot(n, v)), 2.8);

            float bevel =
                smoothstep(.03, .45, abs(L.z))
                * (1. - smoothstep(.94, 1., abs(L.z)));

            float c =
                .012
                + reflectField * .51 * step(.48, coarse)
                + scratch * (.32 + reflectField * .69)
                + broken * .56
                + smoothstep(.66, .94, detail) * .64
                + rim * .33;

            c += bevel * (.22 + reflectField * .4);

            c = mix(c, smoothstep(.12, .67, c), .78);

            gl_FragColor = vec4(
                vec3(clamp(c, .012, 1.)),
                1.
            );
        }
    `;

    /* Glitch shader */

    const postVS = `
        attribute vec2 xy;
        varying vec2 uv;

        void main() {
            uv = xy * .5 + .5;
            gl_Position = vec4(xy, 0., 1.);
        }
    `;

    const postFS = `
        precision highp float;

        varying vec2 uv;

        uniform sampler2D scene;
        uniform vec2 res;
        uniform float tick;

        float hash(vec2 p) {
            return fract(
                sin(dot(p, vec2(127.1, 311.7))) * 43758.5453
            );
        }

        vec4 at(vec2 p) {
            return texture2D(scene, clamp(p / res, 0., 1.));
        }

        void main() {
            vec2 p = uv * res;
            vec4 color = texture2D(scene, uv);

            float t = floor(tick * 6.);
            float s = max(3., res.y * .005);

            vec2 grid = floor(p / s);
            vec2 center = (grid + .5) * s;

            vec4 mid = at(center);
            vec4 a = at(center + vec2(s * .75, 0.));
            vec4 b = at(center - vec2(s * .75, 0.));
            vec4 c = at(center + vec2(0., s * .75));
            vec4 d = at(center - vec2(0., s * .75));

            float lo = min(
                mid.a,
                min(min(a.a, b.a), min(c.a, d.a))
            );

            float hi = max(
                mid.a,
                max(max(a.a, b.a), max(c.a, d.a))
            );

            float edge =
                step(.7, hi) * (1. - step(.3, lo));

            float rnd = hash(grid + vec2(t * 19.19, 21.7));

            float hit = edge * step(.985, rnd);

            vec2 local = abs(p - center);

            float border = smoothstep(
                s * .5 - .7,
                s * .5 - .2,
                max(local.x, local.y)
            );

            float glitch = hit * border * .20;

            color.rgb = mix(color.rgb, vec3(1.), glitch);
            color.a = max(color.a, glitch);

            gl_FragColor = color;
        }
    `;

    /* Shader programs */

    function shader(type, source) {
        const sh = gl.createShader(type);

        gl.shaderSource(sh, source);
        gl.compileShader(sh);

        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            throw Error(gl.getShaderInfoLog(sh));
        }

        return sh;
    }

    function program(v, f) {
        const p = gl.createProgram();

        gl.attachShader(p, shader(gl.VERTEX_SHADER, v));
        gl.attachShader(p, shader(gl.FRAGMENT_SHADER, f));

        gl.linkProgram(p);

        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
            throw Error(gl.getProgramInfoLog(p));
        }

        return p;
    }

    let metal;
    let post;

    try {
        metal = program(vs, fs);
        post = program(postVS, postFS);
    } catch (error) {
        console.warn(error);
        return;
    }

    /* Asterisk geometry */

    const poly = [];
    const arm = 1.13;
    const half = 0.25;
    const step = Math.PI / 3;

    for (let i = 0; i < 6; i++) {
        const a = Math.PI / 2 + i * step;

        const x = Math.cos(a);
        const y = Math.sin(a);

        poly.push(
            [arm * x + half * y, arm * y - half * x],
            [arm * x - half * y, arm * y + half * x],
            [half * 2 * Math.cos(a + step / 2), half * 2 * Math.sin(a + step / 2)],
        );
    }

    const len = poly.length;

    const inset = poly.map((p, i) => {
        const a = poly[(i + len - 1) % len];
        const b = poly[(i + 1) % len];

        const x = p[0] - a[0];
        const y = p[1] - a[1];

        const u = b[0] - p[0];
        const v = b[1] - p[1];

        const d = Math.hypot(x, y);
        const e = Math.hypot(u, v);

        const n = [-y / d, x / d];
        const m = [-v / e, u / e];

        const q = 1 + n[0] * m[0] + n[1] * m[1];

        return [(n[0] + m[0]) / q, (n[1] + m[1]) / q];
    });

    const rings = [
        [-0.32, 0.075],
        [-0.3, 0.038],
        [-0.26, 0.012],
        [-0.21, 0],
        [0.21, 0],
        [0.26, 0.012],
        [0.3, 0.038],
        [0.32, 0.075],
    ];

    const data = [];

    function pt(i, k) {
        const [z, r] = rings[k];

        return [poly[i][0] + inset[i][0] * r, poly[i][1] + inset[i][1] * r, z];
    }

    function tri(a, b, c, n) {
        data.push(...a, ...n, ...b, ...n, ...c, ...n);
    }

    for (let i = 0; i < len; i++) {
        const j = (i + 1) % len;

        tri([0, 0, -0.32], pt(j, 0), pt(i, 0), [0, 0, -1]);

        tri([0, 0, 0.32], pt(i, 7), pt(j, 7), [0, 0, 1]);

        const dx = poly[j][0] - poly[i][0];
        const dy = poly[j][1] - poly[i][1];

        const l = Math.hypot(dx, dy);

        for (let k = 0; k < 7; k++) {
            const dz = rings[k + 1][0] - rings[k][0];
            const dr = rings[k + 1][1] - rings[k][1];

            const d = Math.hypot(dz, dr);

            const n = [(dy / l) * (dz / d), (-dx / l) * (dz / d), dr / d];

            tri(pt(i, k), pt(j, k), pt(j, k + 1), n);

            tri(pt(i, k), pt(j, k + 1), pt(i, k + 1), n);
        }
    }

    /* Buffers */

    function buffer(values) {
        const b = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, b);

        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);

        return b;
    }

    const mesh = buffer(data);

    const quad = buffer([-1, -1, 1, -1, -1, 1, 1, 1]);

    const tex = gl.createTexture();
    const depth = gl.createRenderbuffer();
    const fbo = gl.createFramebuffer();

    gl.bindTexture(gl.TEXTURE_2D, tex);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const pos = gl.getAttribLocation(metal, "position");
    const normal = gl.getAttribLocation(metal, "normal");

    const xy = gl.getAttribLocation(post, "xy");

    const rot = gl.getUniformLocation(metal, "rotation");
    const res = gl.getUniformLocation(post, "res");
    const tick = gl.getUniformLocation(post, "tick");
    const sampler = gl.getUniformLocation(post, "scene");

    let width = 0;
    let visible = true;
    let failed = false;
    let frame = 0;
    let lastStamp = -1;

    /* Canvas resize */

    function resize() {
        const limit = Math.min(
            1280,
            gl.getParameter(gl.MAX_TEXTURE_SIZE),
            gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
        );

        const size = Math.min(
            limit,
            Math.max(256, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.3))),
        );

        if (size === width) return true;

        width = canvas.width = canvas.height = size;

        gl.bindTexture(gl.TEXTURE_2D, tex);

        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, width, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

        gl.bindRenderbuffer(gl.RENDERBUFFER, depth);

        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, width);

        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);

        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);

        const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);

        return complete;
    }

    /* Render */

    function draw(time = 0) {
        if (failed || !visible) return;

        if (!resize()) {
            failed = true;
            return;
        }

        gl.viewport(0, 0, width, width);

        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.bindTexture(gl.TEXTURE_2D, null);

        gl.enable(gl.DEPTH_TEST);

        gl.clearColor(0, 0, 0, 0);

        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        gl.useProgram(metal);

        gl.bindBuffer(gl.ARRAY_BUFFER, mesh);

        gl.enableVertexAttribArray(pos);

        gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 24, 0);

        gl.enableVertexAttribArray(normal);

        gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12);

        gl.uniform3f(rot, 0, 0, 0);

        gl.drawArrays(gl.TRIANGLES, 0, data.length / 6);

        gl.disableVertexAttribArray(pos);
        gl.disableVertexAttribArray(normal);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);

        gl.disable(gl.DEPTH_TEST);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.useProgram(post);

        gl.bindBuffer(gl.ARRAY_BUFFER, quad);

        gl.enableVertexAttribArray(xy);

        gl.vertexAttribPointer(xy, 2, gl.FLOAT, false, 0, 0);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);

        gl.uniform1i(sampler, 0);
        gl.uniform2f(res, width, width);
        gl.uniform1f(tick, time);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.disableVertexAttribArray(xy);
    }

    /* Animation */

    function loop(now) {
        frame = 0;

        if (failed || !visible || reduced.matches || document.hidden) return;

        const stamp = Math.floor((now / 1000) * 6);

        if (stamp !== lastStamp) {
            draw(now / 1000);
            lastStamp = stamp;
        }

        if (!failed) {
            frame = requestAnimationFrame(loop);
        }
    }

    function stop() {
        cancelAnimationFrame(frame);
        frame = 0;
    }

    function start() {
        if (failed || !visible || document.hidden) return;

        if (reduced.matches) {
            stop();
            draw(0);
        } else if (!frame) {
            frame = requestAnimationFrame(loop);
        }
    }

    /* Events */

    new ResizeObserver(() => {
        if (visible && !failed) {
            draw(reduced.matches ? 0 : performance.now() / 1000);
        }
    }).observe(canvas);

    if ("IntersectionObserver" in window) {
        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;

            if (visible) {
                draw(reduced.matches ? 0 : performance.now() / 1000);

                start();
            } else {
                stop();
            }
        }).observe(canvas);
    }

    reduced.addEventListener?.("change", start);

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            stop();
        } else {
            draw(reduced.matches ? 0 : performance.now() / 1000);

            start();
        }
    });

    canvas.addEventListener("webglcontextlost", () => {
        failed = true;
        stop();
    });

    window.addEventListener("pagehide", stop);
    window.addEventListener("pageshow", start);

    draw(reduced.matches ? 0 : performance.now() / 1000);

    start();
})();
