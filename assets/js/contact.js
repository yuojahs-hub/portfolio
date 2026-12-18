(() => {
    "use strict";

    const page = document.querySelector(".contact-page");

    if (!page) return;

    // 연락처 데이터

    const CONTACTS = [
        {
            label: "E-MAIL",
            value: "yuojahs@gmail.com",
            type: "copy",
        },
        {
            label: "PHONE",
            value: "010-4654-0130",
            type: "copy",
        },
        {
            label: "GITHUB",
            value: "github.com/yuojahs-hub",
            href: "https://github.com/yuojahs-hub",
            type: "link",
        },
    ];

    const $ = (selector) => page.querySelector(selector);

    const card = $(".contact-card");
    const content = $(".contact-card__content");

    const number = $("[data-contact-number]");
    const label = $("[data-contact-label]");
    const action = $("[data-contact-action]");
    const feedback = $("[data-contact-feedback]");
    const fraction = $("[data-contact-fraction]");

    const prev = $("[data-contact-prev]");
    const next = $("[data-contact-next]");

    const object = $("[data-contact-object]");
    const canvas = $("[data-contact-canvas]");

    if (
        ![
            card,
            content,
            number,
            label,
            action,
            feedback,
            fraction,
            prev,
            next,
            object,
            canvas,
        ].every(Boolean)
    )
        return;

    const ctx = canvas.getContext("2d");

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const hashContacts = {
        "#email": 0,
        "#phone": 1,
        "#github": 2,
    };

    const pad = (value) => String(value).padStart(2, "0");

    let index = hashContacts[location.hash.toLowerCase()] ?? 0;
    let busy = false;
    let desired = index;
    let feedbackTimer = 0;

    // 블록 설정

    const W = 750;
    const H = 758;

    const SIDE = 490;
    const THICK = 105;

    const PITCH = 0.52;
    const BASE_ANGLE = Math.PI / 4;

    const QUARTER = Math.PI / 2;
    const ACTIVE_TILT = -0.22;

    const DURATION = 850;
    const TEXT_SPEED = 0.028;
    const TEXT_GAP = 24;

    const BG = "#121212";
    const LINE = "#f6f6f6";
    const FRONT_PINK = "#ffcee7";
    const RIGHT_PINK = "#ffa3cf";

    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;

    let phase = 0;
    let lastTime = 0;
    let frameId = 0;

    let transition = null;
    let inView = true;

    let canvasFont = getComputedStyle(page).fontFamily || "Arial, sans-serif";

    // 보간 및 색상 계산

    const mix = (a, b, t) => a + (b - a) * t;

    const ease = (t) => 1 - Math.pow(1 - t, 4);

    function mixColor(a, b, t) {
        const result = [0, 1, 2].map((i) => {
            const start = parseInt(a.slice(i * 2 + 1, i * 2 + 3), 16);

            const end = parseInt(b.slice(i * 2 + 1, i * 2 + 3), 16);

            return Math.round(mix(start, end, t))
                .toString(16)
                .padStart(2, "0");
        });

        return "#" + result.join("");
    }

    // 블록 위치

    function getCenters(activeIndex) {
        const top = 190;

        let gap1 = 10;
        let gap2 = 10;

        if (activeIndex === 0) {
            gap1 = 46;
            gap2 = 10;
        } else if (activeIndex === 1) {
            gap1 = 28;
            gap2 = 28;
        } else {
            gap1 = 10;
            gap2 = 46;
        }

        const middle = top + THICK + gap1;
        const bottom = middle + THICK + gap2;

        return [top, middle, bottom];
    }

    const initialCenters = getCenters(index);

    const layers = CONTACTS.map((contact, i) => ({
        id: i,
        label: contact.label,
        y: initialCenters[i],
        rotation: i === index ? ACTIVE_TILT : 0,
        active: i === index ? 1 : 0,
    }));

    // 연락처 카드

    function updateButtons() {
        prev.disabled = busy || index === 0;

        next.disabled = busy || index === CONTACTS.length - 1;
    }

    function updateCard(animate = true) {
        const contact = CONTACTS[index];

        number.textContent = pad(index + 1);

        label.textContent = contact.label;

        action.textContent = contact.value || "전화번호 입력";

        action.disabled = !contact.value;

        action.title = !contact.value
            ? "전화번호 미등록"
            : contact.type === "link"
              ? "새 탭에서 열기"
              : "클릭하여 복사";

        fraction.textContent = pad(index + 1) + " / " + pad(CONTACTS.length);

        clearTimeout(feedbackTimer);

        feedback.textContent = "";

        content.classList.remove("is-changing");

        if (animate && !motion.matches) {
            void content.offsetWidth;

            content.classList.add("is-changing");
        }

        updateButtons();
    }

    // 3D 좌표 투영

    function project(x, z, y, rotation) {
        const angle = BASE_ANGLE + rotation;

        const depth = x * Math.sin(angle) + z * Math.cos(angle);

        const screenX = W / 2 + (x * Math.cos(angle) - z * Math.sin(angle)) * SIDE;

        const screenY = y + depth * SIDE * PITCH;

        return {
            x: screenX,
            y: screenY,
            depth,
        };
    }

    // 블록 면 렌더링

    function polygon(points, fill) {
        ctx.beginPath();

        points.forEach((point, i) => {
            if (i === 0) {
                ctx.moveTo(point.x, point.y);
            } else {
                ctx.lineTo(point.x, point.y);
            }
        });

        ctx.closePath();

        ctx.fillStyle = fill;
        ctx.fill();

        ctx.strokeStyle = LINE;
        ctx.lineWidth = 1.4;
        ctx.lineJoin = "round";

        ctx.stroke();
    }

    // 블록 전체 둘레에 연결되는 타이포그래피

    function drawFaceText(a, b, text, alpha, edgeIndex) {
        if (alpha <= 0.001) return;

        let left = a;
        let right = b;

        if (left.x > right.x) {
            left = b;
            right = a;
        }

        ctx.save();

        ctx.beginPath();

        ctx.moveTo(left.x, left.y);
        ctx.lineTo(right.x, right.y);
        ctx.lineTo(right.x, right.y + THICK);
        ctx.lineTo(left.x, left.y + THICK);

        ctx.closePath();
        ctx.clip();

        ctx.transform((right.x - left.x) / SIDE, (right.y - left.y) / SIDE, 0, 1, left.x, left.y);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#ffffff";
        ctx.textBaseline = "middle";

        const fontSize = THICK * 0.67;

        ctx.font = "700 " + fontSize + "px " + canvasFont;

        const perimeter = SIDE * 4;

        const textWidth = ctx.measureText(text).width;

        const repeatCount = Math.max(1, Math.round(perimeter / (textWidth + TEXT_GAP)));

        const step = perimeter / repeatCount;

        const faceOffset = (3 - edgeIndex) * SIDE;

        const offset = phase + faceOffset;

        const start = -(((offset % step) + step) % step);

        for (let x = start; x < SIDE + step; x += step) {
            ctx.fillText(text, x, THICK * 0.52, step - TEXT_GAP);
        }

        ctx.restore();
    }

    // 개별 블록 렌더링

    function drawLayer(layer) {
        const corners = [
            [-0.5, -0.5],
            [0.5, -0.5],
            [0.5, 0.5],
            [-0.5, 0.5],
        ].map(([x, z]) => project(x, z, layer.y, layer.rotation));

        const faces = [];

        for (let i = 0; i < 4; i++) {
            const a = corners[i];
            const b = corners[(i + 1) % 4];

            const depth = (a.depth + b.depth) / 2;

            if (depth > 0.00001) {
                faces.push({
                    a,
                    b,
                    depth,
                    edge: i,
                });
            }
        }

        faces.sort((a, b) => a.depth - b.depth);

        faces.forEach((face) => {
            const { a, b, edge } = face;

            const middleX = (a.x + b.x) / 2;

            const pink = middleX < W / 2 ? FRONT_PINK : RIGHT_PINK;

            const fill = mixColor(BG, pink, layer.active);

            polygon(
                [
                    a,
                    b,
                    {
                        x: b.x,
                        y: b.y + THICK,
                    },
                    {
                        x: a.x,
                        y: a.y + THICK,
                    },
                ],
                fill,
            );

            drawFaceText(a, b, layer.label, layer.active, edge);
        });

        polygon(corners, mixColor(BG, "#000000", layer.active));
    }

    // 전체 블록 렌더링

    function draw() {
        if (!ctx || !canvas.width || !canvas.height) return;

        ctx.setTransform(1, 0, 0, 1, 0, 0);

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

        for (let i = layers.length - 1; i >= 0; i--) {
            drawLayer(layers[i]);
        }
    }

    // 캔버스 리사이즈

    function resize() {
        if (!ctx) return;

        const rect = object.getBoundingClientRect();

        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.max(1, Math.round(rect.width * dpr));

        canvas.height = Math.max(1, Math.round(rect.height * dpr));

        scale = Math.min(canvas.width / W, canvas.height / H);

        offsetX = (canvas.width - W * scale) / 2;

        offsetY = (canvas.height - H * scale) / 2;

        draw();
    }

    // 애니메이션 루프

    function requestFrame() {
        if (!frameId && inView && !document.hidden && ctx) {
            frameId = requestAnimationFrame(tick);
        }
    }

    function tick(now) {
        frameId = 0;

        const dt = lastTime ? Math.min(50, now - lastTime) : 0;

        lastTime = now;

        if (!motion.matches) {
            phase += dt * TEXT_SPEED;
        }

        if (transition) {
            const elapsed = now - transition.start;

            const progress = Math.min(1, elapsed / DURATION);

            const t = ease(progress);

            layers.forEach((layer, i) => {
                const from = transition.from[i];
                const to = transition.to[i];

                layer.y = mix(from.y, to.y, t);

                layer.rotation = mix(from.rotation, to.rotation, t);

                layer.active = mix(from.active, to.active, t);
            });

            if (progress >= 1) {
                layers.forEach((layer, i) => {
                    Object.assign(layer, transition.to[i]);
                });

                transition = null;
                busy = false;

                updateButtons();

                if (desired !== index) {
                    select(desired);
                }
            }
        }

        draw();

        if (transition || !motion.matches) {
            requestFrame();
        }
    }

    // 선택된 블록의 회전 및 이동

    function getTargetState(target, direction) {
        const centers = getCenters(target);

        return layers.map((layer, i) => {
            const aligned = Math.round(layer.rotation / QUARTER) * QUARTER;

            let rotation = aligned;

            if (i === target) {
                rotation = aligned + direction * QUARTER + ACTIVE_TILT;
            }

            return {
                y: centers[i],
                rotation,
                active: i === target ? 1 : 0,
            };
        });
    }

    function select(target) {
        if (target < 0 || target >= CONTACTS.length) return;

        desired = target;

        if (busy || target === index) return;

        const direction = target > index ? 1 : -1;

        const to = getTargetState(target, direction);

        index = target;

        if (!ctx || motion.matches || !inView || document.hidden) {
            layers.forEach((layer, i) => {
                Object.assign(layer, to[i]);
            });

            transition = null;
            busy = false;

            updateCard(false);
            draw();

            return;
        }

        busy = true;

        transition = {
            start: performance.now(),

            from: layers.map((layer) => ({
                y: layer.y,
                rotation: layer.rotation,
                active: layer.active,
            })),

            to,
        };

        updateCard();
        requestFrame();
    }

    // 이전, 다음 버튼

    prev.addEventListener("click", () => {
        select(index - 1);
    });

    next.addEventListener("click", () => {
        select(index + 1);
    });

    // 푸터 연락처 바로가기

    window.addEventListener("hashchange", () => {
        const target = hashContacts[location.hash.toLowerCase()];

        if (target !== undefined) {
            select(target);
        }
    });

    // 키보드 제어

    card.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

        event.preventDefault();

        select(index + (event.key === "ArrowRight" ? 1 : -1));
    });

    // 드래그 및 스와이프

    let pointerStart = null;

    object.addEventListener("pointerdown", (event) => {
        if (!event.isPrimary || event.button !== 0) return;

        pointerStart = {
            x: event.clientX,
            y: event.clientY,
        };

        object.setPointerCapture?.(event.pointerId);
    });

    object.addEventListener("pointerup", (event) => {
        if (!pointerStart) return;

        const dx = event.clientX - pointerStart.x;

        const dy = event.clientY - pointerStart.y;

        pointerStart = null;

        if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) {
            select(index + (dx < 0 ? 1 : -1));
        }
    });

    object.addEventListener("pointercancel", () => {
        pointerStart = null;
    });

    // 연락처 복사

    async function copyText(value) {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(value);

                return true;
            }
        } catch (_) {}

        const area = document.createElement("textarea");

        area.value = value;

        area.style.cssText = "position:fixed;" + "left:-9999px;" + "top:0;";

        document.body.append(area);

        area.select();

        let copied = false;

        try {
            copied = document.execCommand("copy");
        } catch (_) {}

        area.remove();
        action.focus();

        return copied;
    }

    action.addEventListener("click", async () => {
        const contact = CONTACTS[index];

        if (!contact.value) return;

        if (contact.type === "link") {
            window.open(contact.href, "_blank", "noopener,noreferrer");

            return;
        }

        const copiedIndex = index;

        const copied = await copyText(contact.value);

        if (index !== copiedIndex) return;

        feedback.textContent = copied ? "COPIED!" : "COPY FAILED";

        clearTimeout(feedbackTimer);

        feedbackTimer = setTimeout(() => {
            feedback.textContent = "";
        }, 1800);
    });

    // 초기화

    updateCard(false);

    if (!ctx) return;

    object.classList.add("is-ready");

    resize();

    if ("ResizeObserver" in window) {
        new ResizeObserver(resize).observe(object);
    } else {
        window.addEventListener("resize", resize);
    }

    if ("IntersectionObserver" in window) {
        new IntersectionObserver(
            ([entry]) => {
                inView = entry.isIntersecting;
                lastTime = 0;

                if (inView) {
                    requestFrame();
                }
            },
            {
                rootMargin: "120px",
            },
        ).observe(object);
    }

    document.addEventListener("visibilitychange", () => {
        lastTime = 0;

        if (!document.hidden) {
            requestFrame();
        }
    });

    motion.addEventListener?.("change", () => {
        if (motion.matches && transition) {
            layers.forEach((layer, i) => {
                Object.assign(layer, transition.to[i]);
            });

            transition = null;
            busy = false;

            updateCard(false);

            if (desired !== index) {
                select(desired);
            }
        }

        draw();
        requestFrame();
    });

    document.fonts?.ready.then(() => {
        canvasFont = getComputedStyle(page).fontFamily || "Arial, sans-serif";

        draw();
    });

    requestFrame();
})();
