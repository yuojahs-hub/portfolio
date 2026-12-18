import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const hero = document.querySelector(".hero");
const canvas = document.querySelector(".hero__glass-canvas");
const backgroundCanvas = document.querySelector(".hero__type-canvas");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function initGlass() {
    if (!hero || !canvas || !backgroundCanvas) return;

    let renderer;

    try {
        renderer = new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
        });
    } catch {
        return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

    const scene = new THREE.Scene();

    const camera = new THREE.OrthographicCamera(-5, 5, 3.5, -3.5, 0.1, 50);

    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);

    /* 01. Asterisk geometry */

    const shape = new THREE.Shape();
    const points = [];

    const radius = 1.68;
    const halfWidth = 0.42;
    const valleyRadius = 0.76;

    for (let i = 0; i < 6; i++) {
        const angle = Math.PI / 2 + (i * Math.PI) / 3;

        const x = Math.cos(angle);
        const y = Math.sin(angle);

        const tx = -y;
        const ty = x;

        points.push([x * radius - tx * halfWidth, y * radius - ty * halfWidth]);

        points.push([x * radius + tx * halfWidth, y * radius + ty * halfWidth]);

        const valley = angle + Math.PI / 6;

        points.push([Math.cos(valley) * valleyRadius, Math.sin(valley) * valleyRadius]);
    }

    points.forEach(([x, y], i) => {
        if (i === 0) {
            shape.moveTo(x, y);
        } else {
            shape.lineTo(x, y);
        }
    });

    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: 0.75,
        steps: 1,
        bevelEnabled: true,
        bevelThickness: 0.11,
        bevelSize: 0.13,
        bevelSegments: 5,
        curveSegments: 1,
    });

    geometry.center();
    geometry.computeBoundingBox();

    const modelWidth = geometry.boundingBox.max.x - geometry.boundingBox.min.x;

    const logoWidthRatio = 0.28;

    /* 02. Background texture */

    function createBackgroundTexture() {
        const tex = new THREE.CanvasTexture(backgroundCanvas);

        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;

        return tex;
    }

    let texture = createBackgroundTexture();

    let textureWidth = backgroundCanvas.width;
    let textureHeight = backgroundCanvas.height;

    function refreshBackground() {
        const width = backgroundCanvas.width;
        const height = backgroundCanvas.height;

        if (!width || !height) return;

        /* Recreate texture when canvas dimensions change */

        if (width !== textureWidth || height !== textureHeight) {
            const previous = texture;

            texture = createBackgroundTexture();

            textureWidth = width;
            textureHeight = height;

            material.uniforms.uBackground.value = texture;

            previous.dispose();
        } else {
            texture.needsUpdate = true;
        }
    }

    /* 03. Acrylic shader */

    const material = new THREE.ShaderMaterial({
        uniforms: {
            uBackground: {
                value: texture,
            },

            uBackgroundDepth: {
                value: -11.65,
            },

            uPoints: {
                value: points.map(([x, y]) => new THREE.Vector2(x, y)),
            },

            uObjectView: {
                value: new THREE.Matrix4(),
            },

            uProjection: {
                value: camera.projectionMatrix,
            },
        },

        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vLocalNormal;
            varying vec3 vLocalPosition;
            varying vec3 vLocalView;

            void main() {
                vNormal = normalize(normalMatrix * normal);
                vLocalNormal = normal;
                vLocalPosition = position;

                vLocalView = normalize(vec3(
                    modelViewMatrix[0].z,
                    modelViewMatrix[1].z,
                    modelViewMatrix[2].z
                ));

                gl_Position =
                    projectionMatrix *
                    modelViewMatrix *
                    vec4(position, 1.0);
            }
        `,

        fragmentShader: `
            uniform sampler2D uBackground;
            uniform float uBackgroundDepth;
            uniform vec2 uPoints[18];
            uniform mat4 uObjectView;
            uniform mat4 uProjection;

            varying vec3 vNormal;
            varying vec3 vLocalNormal;
            varying vec3 vLocalPosition;
            varying vec3 vLocalView;

            float cross2(vec2 a, vec2 b) {
                return a.x * b.y - a.y * b.x;
            }

            vec3 palette(float phase) {
                return .5 + .5 * cos(
                    6.2831853 *
                    (phase + vec3(0., .33, .67))
                );
            }

            float lightBox(
                vec3 r,
                vec3 light,
                float focus
            ) {
                return pow(
                    max(dot(r, normalize(light)), 0.),
                    focus
                );
            }


            /* Studio reflection */

            vec3 studio(vec3 r) {
                float broad = max(
                    lightBox(r, vec3(-.9, .35, .7), 4.5),
                    lightBox(r, vec3(.75, -.45, .7), 6.)
                );

                float sharp = max(
                    lightBox(r, vec3(-.7, .85, .5), 24.),
                    lightBox(r, vec3(.4, .9, -.4), 22.)
                );

                float strip = exp(
                    -pow((r.y + .23 * r.x - .17) * 7., 2.)
                );

                float panel =
                    smoothstep(-.7, -.40, r.x) *
                    (1. - smoothstep(.50, .85, r.x));

                return clamp(
                    vec3(.075, .09, .12) +
                    vec3(.94, .97, 1.) *
                    (
                        broad * .85 +
                        sharp * .95 +
                        strip * .88 +
                        panel * .28
                    ),
                    0.,
                    1.
                );
            }


            /* Ray intersection */

            bool exitPrism(
                vec3 p,
                vec3 d,
                out vec3 hit,
                out vec3 n
            ) {
                float best = 10000.;
                float halfDepth = .485;

                hit = p;
                n = vec3(0., 0., 1.);

                if (abs(d.z) > .0001) {
                    float capZ =
                        d.z > 0. ? halfDepth : -halfDepth;

                    float t = (capZ - p.z) / d.z;

                    if (t > .007) {
                        best = t;
                        n = vec3(0., 0., sign(d.z));
                    }
                }

                for (int i = 0; i < 18; i++) {
                    int j = i + 1;

                    if (j == 18) j = 0;

                    vec2 a = uPoints[i];
                    vec2 e = uPoints[j] - a;

                    vec2 outN = normalize(
                        vec2(e.y, -e.x)
                    );

                    float denom = cross2(d.xy, e);

                    if (
                        abs(denom) > .00001 &&
                        dot(d.xy, outN) > .0001
                    ) {
                        float t =
                            cross2(a - p.xy, e) / denom;

                        float u =
                            cross2(a - p.xy, d.xy) / denom;

                        float z = p.z + d.z * t;

                        if (
                            t > .007 &&
                            t < best &&
                            u >= -.002 &&
                            u <= 1.002 &&
                            abs(z) <= halfDepth + .005
                        ) {
                            best = t;
                            n = vec3(outN, 0.);
                        }
                    }
                }

                if (best < 9999.) {
                    hit = p + d * best;
                }

                return best < 9999.;
            }


            /* Background refraction */

            vec3 readBackground(vec3 hit, vec3 dir) {
                vec3 viewPos =
                    (uObjectView * vec4(hit, 1.)).xyz;

                vec3 viewDir = normalize(
                    mat3(uObjectView) * dir
                );

                vec3 result = studio(viewDir);

                if (viewDir.z < -.025) {
                    float t =
                        (uBackgroundDepth - viewPos.z) / viewDir.z;

                    vec3 samplePos =
                        viewPos + viewDir * max(t, 0.);

                    vec4 clip =
                        uProjection * vec4(samplePos, 1.);

                    vec2 uv =
                        clip.xy / clip.w * .5 + .5;

                    if (
                        uv.x >= 0. && uv.x <= 1. &&
                        uv.y >= 0. && uv.y <= 1.
                    ) {
                        result = texture2D(uBackground, uv).rgb;
                    }
                }

                return result;
            }

            vec3 refractPrism(
                float ior,
                vec3 entry,
                vec3 entryN,
                vec3 incident
            ) {
                vec3 d = normalize(
                    refract(incident, entryN, 1. / ior)
                );

                vec3 p = entry + d * .012;

                vec3 hit = p;
                vec3 n = entryN;
                vec3 result = vec3(0.);

                if (exitPrism(p, d, hit, n)) {
                    vec3 outRay = refract(d, -n, ior);

                    if (dot(outRay, outRay) < .00001) {
                        d = normalize(reflect(d, n));
                        p = hit + d * .012;

                        if (exitPrism(p, d, hit, n)) {
                            outRay = refract(d, -n, ior);

                            if (dot(outRay, outRay) < .00001) {
                                result = studio(
                                    normalize(
                                        mat3(uObjectView) *
                                        reflect(d, n)
                                    )
                                );
                            } else {
                                result = readBackground(
                                    hit,
                                    normalize(outRay)
                                );
                            }
                        } else {
                            result = studio(
                                normalize(mat3(uObjectView) * d)
                            );
                        }
                    } else {
                        result = readBackground(
                            hit,
                            normalize(outRay)
                        );
                    }
                } else {
                    result = readBackground(entry, incident);
                }

                return result;
            }


            /* Clear opalescent acrylic */

            void main() {
                vec3 N = normalize(vNormal);
                vec3 localN = normalize(vLocalNormal);
                vec3 localV = normalize(vLocalView);

                vec3 incident = -localV;

                float facing = clamp(
                    dot(N, vec3(0., 0., 1.)),
                    0.,
                    1.
                );

                float fresnel =
                    .045 + .955 * pow(1. - facing, 5.);

                float edge =
                    1. - smoothstep(.90, .995, abs(localN.z));

                float side =
                    1. - smoothstep(.02, .18, abs(localN.z));

                float bevel = edge * (1. - side);


                /* Chromatic dispersion */

                vec3 red = refractPrism(
                    1.484,
                    vLocalPosition,
                    localN,
                    incident
                );

                vec3 green = refractPrism(
                    1.50,
                    vLocalPosition,
                    localN,
                    incident
                );

                vec3 blue = refractPrism(
                    1.528,
                    vLocalPosition,
                    localN,
                    incident
                );

                vec3 transmitted = vec3(
                    red.r,
                    green.g,
                    blue.b
                );

                transmitted = mix(
                    green,
                    transmitted,
                    .43 + edge * .32
                );


                /* Pearlescent reflections */

                vec3 reflectedRay = reflect(
                    vec3(0., 0., -1.),
                    N
                );

                vec3 reflected = studio(reflectedRay);

                float phase =
                    atan(N.y, N.x) / 6.2831853 +
                    (1. - facing) * .48 +
                    vLocalPosition.y * .23 +
                    vLocalPosition.x * .10;

                vec3 opal = mix(
                    vec3(1.),
                    palette(phase),
                    .34
                );

                float band = exp(
                    -pow((localN.z - .57) * 4.8, 2.)
                );

                float edgeLight =
                    .22 + .78 * max(
                        reflected.r,
                        max(reflected.g, reflected.b)
                    );

                float rim = clamp(
                    fresnel + bevel * .47 + side * .27,
                    0.,
                    .88
                );

                vec3 reflectedColor = mix(
                    reflected,
                    opal,
                    .08 + bevel * .28 + side * .21
                );

                vec3 color = mix(
                    transmitted,
                    reflectedColor,
                    rim
                );

                color += opal * (
                    bevel * .12 +
                    band * bevel * edgeLight * .5 +
                    side * edgeLight * .12
                );

                color +=
                    vec3(.9, .95, 1.) *
                    bevel *
                    pow(edgeLight, 3.) *
                    .18;

                gl_FragColor = vec4(
                    clamp(color, 0., 1.),
                    1.
                );
            }
        `,

        depthWrite: true,
    });

    /* 04. Mesh */

    const glass = new THREE.Mesh(geometry, material);

    scene.add(glass);

    const baseX = -0.14;
    const baseY = 0.5;
    const baseZ = -0.04;

    glass.rotation.set(baseX, baseY, baseZ);

    /* 05. Interaction */

    const pointer = {
        x: 0,
        y: 0,
    };

    let isVisible = true;
    let hasContext = true;
    let last = 0;

    /* Responsive resize */

    function resize() {
        const width = hero.clientWidth;
        const height = hero.clientHeight;

        if (!width || !height) return;

        const aspect = width / height;
        const worldHeight = 6.7;

        camera.left = (-worldHeight * aspect) / 2;
        camera.right = (worldHeight * aspect) / 2;
        camera.top = worldHeight / 2;
        camera.bottom = -worldHeight / 2;

        camera.updateProjectionMatrix();

        /* Typography alignment */

        const centerY = height * (width <= 767 ? 0.47 : 0.46);

        glass.position.y = worldHeight * (0.5 - centerY / height);

        /* Responsive logo width */

        const worldWidth = camera.right - camera.left;

        const scale = (worldWidth * logoWidthRatio) / modelWidth;

        glass.scale.setScalar(scale);

        /* Responsive refraction */

        material.uniforms.uBackgroundDepth.value = -camera.position.z - 1.65 * scale;

        renderer.setSize(width, height, false);

        refreshBackground();

        if (hasContext) draw();
    }

    new ResizeObserver(resize).observe(hero);

    /* Background texture synchronization */

    window.addEventListener("yujoa:type-ready", () => {
        refreshBackground();
    });

    /* Pointer interaction */

    hero.addEventListener("pointermove", (event) => {
        if (reducedMotion.matches) return;

        const rect = hero.getBoundingClientRect();

        pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;

        pointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    });

    hero.addEventListener("pointerleave", () => {
        pointer.x = 0;
        pointer.y = 0;
    });

    new IntersectionObserver(([entry]) => {
        isVisible = entry.isIntersecting;
    }).observe(hero);

    /* WebGL context */

    canvas.addEventListener("webglcontextlost", (event) => {
        event.preventDefault();

        hasContext = false;

        delete hero.dataset.webgl;
    });

    canvas.addEventListener("webglcontextrestored", () => {
        hasContext = true;

        refreshBackground();

        resize();

        hero.dataset.webgl = "true";
    });

    /* 06. Rendering */

    function draw() {
        glass.updateMatrixWorld();

        material.uniforms.uObjectView.value.multiplyMatrices(
            camera.matrixWorldInverse,
            glass.matrixWorld,
        );

        renderer.render(scene, camera);
    }

    resize();

    hero.dataset.webgl = "true";

    /* 07. Animation */

    renderer.setAnimationLoop((now) => {
        const delta = Math.min((now - last) / 1000 || 0.016, 0.1);

        last = now;

        if (!isVisible || !hasContext) return;

        const ease = 1 - Math.exp(-6 * delta);

        const drift = reducedMotion.matches ? 0 : Math.sin(now * 0.00042) * 0.08;

        const targetX = baseX + (reducedMotion.matches ? 0 : -pointer.y * 0.28);

        const targetY = baseY + (reducedMotion.matches ? 0 : pointer.x * 0.49 + drift);

        glass.rotation.x += (targetX - glass.rotation.x) * ease;

        glass.rotation.y += (targetY - glass.rotation.y) * ease;

        glass.rotation.z += (baseZ - glass.rotation.z) * ease;

        draw();
    });
}

initGlass();
