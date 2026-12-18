(() => {
    "use strict";

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const rootStyle = () => getComputedStyle(document.documentElement);
    const rootVar = (name, fallback) => rootStyle().getPropertyValue(name).trim() || fallback;

    /* 01. Hero typography */

    const hero = document.querySelector(".hero");
    const typeCanvas = document.querySelector(".hero__type-canvas");

    if (!hero || !typeCanvas) return;

    const typeCtx = typeCanvas.getContext("2d");
    const titleText = hero.querySelector(".hero__title")?.textContent.trim() || "UNDEFINED";

    function drawHeroType() {
        if (!typeCtx) return;

        const { width, height } = hero.getBoundingClientRect();

        if (!width || !height) return;

        const ratio = Math.min(window.devicePixelRatio || 1, 2);

        typeCanvas.width = Math.round(width * ratio);
        typeCanvas.height = Math.round(height * ratio);

        typeCtx.setTransform(ratio, 0, 0, ratio, 0, 0);

        const background = rootVar("--mainBg", "#121212");
        const family = rootVar("--mainEng-font", '"Unbounded"');

        typeCtx.fillStyle = background;
        typeCtx.fillRect(0, 0, width, height);

        typeCtx.font = "600 160px " + family + ", Arial, sans-serif";
        typeCtx.textAlign = "left";
        typeCtx.textBaseline = "alphabetic";

        const metrics = typeCtx.measureText(titleText);

        const left = metrics.actualBoundingBoxLeft || 0;
        const right = metrics.actualBoundingBoxRight || metrics.width;
        const ascent = metrics.actualBoundingBoxAscent || 118;
        const descent = metrics.actualBoundingBoxDescent || 0;

        const targetWidth = width * 0.94;
        const targetHeight = Math.min(width * 0.098, height * 0.18);

        const scaleX = targetWidth / Math.max(1, left + right);
        const scaleY = targetHeight / Math.max(1, ascent + descent);

        const totalHeight = targetHeight * 2.4;
        const centerY = height * (width <= 767 ? 0.47 : 0.46);
        const top = centerY - totalHeight / 2;

        /* TYPOGRAPHY COLORS */

        const rows = [
            { y: 0, visible: 0.105, color: "#2b2b2b" },
            { y: 0.248, visible: 0.322, color: "#575757" },
            { y: 0.7, visible: 0.526, color: "#B0B0B0" },
            { y: 1.4, visible: 1, color: "#FFFFFF" },
        ];

        rows.forEach(({ y, visible, color }) => {
            const rowTop = top + y * targetHeight;

            typeCtx.save();
            typeCtx.fillStyle = color;
            typeCtx.beginPath();

            typeCtx.rect(0, rowTop, width, targetHeight * visible);
            typeCtx.clip();

            typeCtx.translate((width - targetWidth) / 2 + left * scaleX, rowTop + ascent * scaleY);

            typeCtx.scale(scaleX, scaleY);
            typeCtx.fillText(titleText, 0, 0);
            typeCtx.restore();
        });

        hero.dataset.typeReady = "true";

        window.dispatchEvent(new CustomEvent("yujoa:type-ready"));
    }

    new ResizeObserver(drawHeroType).observe(hero);

    drawHeroType();

    if (document.fonts) {
        document.fonts.ready.then(drawHeroType);

        document.fonts
            .load("600 160px " + rootVar("--mainEng-font", '"Unbounded"'))
            .then(drawHeroType)
            .catch(() => {});
    }

    /* 02. Virtual 3D space */

    const stage = document.querySelector(".portal__stage");
    const floor = document.querySelector(".portal__floor");
    const orbit = document.querySelector(".portal__orbit");
    const portal = document.querySelector(".portal");

    const cards = Array.from(document.querySelectorAll(".portal-card"));
    const dots = Array.from(document.querySelectorAll(".portal__dots button"));
    const activeLink = document.querySelector(".portal__active-link");

    if (!stage || !floor || !orbit || !portal || !cards.length || !activeLink) return;

    const floorCtx = floor.getContext("2d");

    const titles = cards.map((card) => card.querySelector(".portal-card__word").textContent.trim());

    const step = 360 / cards.length;

    const wrapIndex = (index) => ((index % cards.length) + cards.length) % cards.length;

    let currentAngle = 0;
    let targetAngle = 0;
    let activeIndex = 0;
    let frame = 0;
    let animating = false;
    let angularVelocity = 0;
    let suppressClickUntil = 0;

    /* 3D scene settings */

    if (getComputedStyle(stage).position === "static") {
        stage.style.position = "relative";
    }

    stage.style.overflow = "hidden";
    stage.style.touchAction = "pan-y";
    stage.style.userSelect = "none";

    Object.assign(orbit.style, {
        position: "absolute",
        inset: "0",
        overflow: "visible",
        perspectiveOrigin: "50% 50%",
        transformStyle: "preserve-3d",
    });

    cards.forEach((card) => {
        Object.assign(card.style, {
            position: "absolute",
            top: "50%",
            left: "50%",
            transformOrigin: "50% 50%",
            backfaceVisibility: "visible",
            transitionProperty: "background-color, border-color, color, box-shadow",
            willChange: "transform",
        });
    });

    /* Perspective grid floor */

    function drawFloor(angle = 0) {
        if (!floorCtx) return;

        const width = stage.clientWidth;
        const height = stage.clientHeight;

        if (!width || !height) return;

        const ratio = Math.min(window.devicePixelRatio || 1, 2);

        const pixelWidth = Math.round(width * ratio);
        const pixelHeight = Math.round(height * ratio);

        if (floor.width !== pixelWidth || floor.height !== pixelHeight) {
            floor.width = pixelWidth;
            floor.height = pixelHeight;
        }

        floorCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
        floorCtx.clearRect(0, 0, width, height);

        const horizon = height * 0.43;
        const focal = Math.max(300, width * 0.82);
        const cameraZ = 3.1;
        const floorHeight = height * 0.3 * cameraZ;
        const near = 0.2;

        const rotation = (-angle * Math.PI) / 180;

        const cos = Math.cos(rotation);
        const sin = Math.sin(rotation);

        const gradient = floorCtx.createLinearGradient(0, horizon, 0, height);

        gradient.addColorStop(0, "rgba(190,190,190,0.04)");
        gradient.addColorStop(0.3, "rgba(190,190,190,0.30)");
        gradient.addColorStop(0.65, "rgba(190,190,190,0.30)");
        gradient.addColorStop(1, "rgba(190,190,190,0.015)");

        floorCtx.strokeStyle = gradient;
        floorCtx.lineWidth = 0.75;

        function worldPoint(x, z) {
            return {
                x: x * cos + z * sin,
                d: cameraZ - (-x * sin + z * cos),
            };
        }

        function drawLine(x1, z1, x2, z2) {
            let a = worldPoint(x1, z1);
            let b = worldPoint(x2, z2);

            if (a.d < near && b.d < near) return;

            if (a.d < near) {
                const t = (near - a.d) / (b.d - a.d);

                a = {
                    x: a.x + (b.x - a.x) * t,
                    d: near,
                };
            }

            if (b.d < near) {
                const t = (near - b.d) / (a.d - b.d);

                b = {
                    x: b.x + (a.x - b.x) * t,
                    d: near,
                };
            }

            floorCtx.beginPath();

            floorCtx.moveTo(width / 2 + (a.x * focal) / a.d, horizon + floorHeight / a.d);

            floorCtx.lineTo(width / 2 + (b.x * focal) / b.d, horizon + floorHeight / b.d);

            floorCtx.stroke();
        }

        floorCtx.save();
        floorCtx.beginPath();

        floorCtx.rect(0, horizon, width, height - horizon);

        floorCtx.clip();

        for (let i = -12; i <= 12; i++) {
            const line = i * 0.75;

            drawLine(line, -9, line, 9);
            drawLine(-9, line, 9, line);
        }

        floorCtx.restore();
    }

    /* 03. Open U-shaped portal navigation */

    function renderOrbit(angle) {
        const width = stage.clientWidth;

        if (!width) return;

        const mobile = width < 768;

        /* Virtual camera perspective */

        const perspective = Math.max(220, width * 0.59);

        const maxCardWidth = Math.max(...cards.map((card) => card.offsetWidth || 1));

        const panelScale = Math.min(1, (width * (mobile ? 0.58 : 0.54)) / maxCardWidth);

        const toDegrees = 180 / Math.PI;

        const cardHalfAngle =
            Math.atan((maxCardWidth * panelScale) / (2 * perspective)) * toDegrees;

        const viewportHalfAngle = Math.atan(width / (2 * perspective)) * toDegrees;

        /* Open U-shaped arrangement */

        const slotAngle = Math.min(
            55,
            Math.max(36, cardHalfAngle * 2 + 3, (viewportHalfAngle + cardHalfAngle + 4) / 1.5),
        );

        orbit.style.perspective = perspective + "px";

        cards.forEach((card, index) => {
            const half = cards.length / 2;

            const offset = wrapIndex(index - angle / step + half) - half;

            const theta = (offset * slotAngle * Math.PI) / 180;

            /* Concave 3D positioning */

            const x = Math.sin(theta) * perspective;

            const z = (1 - Math.cos(theta)) * perspective;

            const yaw = -offset * slotAngle;

            /* Screen edge transition */

            const fade = Math.max(0, Math.min(1, (Math.abs(offset) - 1.22) / 0.25));

            const opacity = 1 - fade * fade * (3 - 2 * fade);

            card.style.transform = `
                translate3d(
                    calc(-50% + ${x.toFixed(3)}px),
                    -50%,
                    ${z.toFixed(3)}px
                )
                rotateY(${yaw.toFixed(3)}deg)
                scale(${panelScale.toFixed(4)})
            `;

            card.style.zIndex = String(1000 + Math.round(z));

            card.style.opacity = String(opacity);

            card.style.visibility = opacity < 0.001 ? "hidden" : "visible";

            card.style.pointerEvents = opacity < 0.1 ? "none" : "";
        });

        /* Floor follows camera rotation */

        drawFloor((angle * slotAngle) / step);
    }

    /* Active portal */

    function syncActive(index) {
        activeIndex = wrapIndex(index);

        cards.forEach((card, i) => {
            const selected = i === activeIndex;

            card.classList.toggle("is-active", selected);

            card.tabIndex = selected ? 0 : -1;

            if (selected) {
                card.setAttribute("aria-current", "true");
            } else {
                card.removeAttribute("aria-current");
            }
        });

        dots.forEach((dot, i) => {
            dot.classList.toggle("is-active", i === activeIndex);

            dot.setAttribute("aria-pressed", String(i === activeIndex));
        });

        activeLink.textContent = titles[activeIndex];

        activeLink.href = cards[activeIndex].getAttribute("href");
    }

    /* Fast VR camera rotation */

    function moveTo(angle, omega = 19, launchVelocity = null) {
        cancelAnimationFrame(frame);

        const start = currentAngle;
        const delta = angle - start;
        const wasAnimating = animating;

        /* Preserve camera momentum */

        const initialVelocity = Math.max(
            -step * 9,
            Math.min(step * 9, launchVelocity ?? (wasAnimating ? angularVelocity : delta * 4)),
        );

        targetAngle = angle;

        function finish() {
            currentAngle = targetAngle;
            angularVelocity = 0;
            animating = false;

            renderOrbit(currentAngle);

            syncActive(Math.round(currentAngle / step));
        }

        if (reducedMotion.matches || Math.abs(delta) < 0.01) {
            finish();
            return;
        }

        const begin = performance.now();

        const displacement = start - targetAngle;

        const coefficient = initialVelocity + omega * displacement;

        animating = true;

        /* Critically damped camera movement */

        function tick(now) {
            const elapsed = (now - begin) / 1000;

            const decay = Math.exp(-omega * elapsed);

            const term = displacement + coefficient * elapsed;

            currentAngle = angle + term * decay;

            angularVelocity = (coefficient - omega * term) * decay;

            renderOrbit(currentAngle);

            const settled = Math.abs(angle - currentAngle) < 0.15 && Math.abs(angularVelocity) < 6;

            if (settled || elapsed > 0.65) {
                finish();
            } else {
                frame = requestAnimationFrame(tick);
            }
        }

        frame = requestAnimationFrame(tick);
    }

    /* Continuous rapid navigation */

    function moveBy(direction) {
        if (pointer) return;

        const base = animating ? targetAngle : Math.round(currentAngle / step) * step;

        const next = base + direction * step;

        /* Prevent excessive queued rotations */

        if (Math.abs(next - currentAngle) > step * 2.15) return;

        moveTo(next);
    }

    function selectIndex(index) {
        if (pointer || !Number.isFinite(index)) return;

        const base = animating ? targetAngle : Math.round(currentAngle / step) * step;

        const baseIndex = wrapIndex(Math.round(base / step));

        let delta = wrapIndex(index - baseIndex);

        if (delta > cards.length / 2) {
            delta -= cards.length;
        }

        if (delta) moveBy(delta);
    }

    /* Arrow controls */

    document.querySelector(".portal-arrow--prev")?.addEventListener("click", () => {
        moveBy(-1);
    });

    document.querySelector(".portal-arrow--next")?.addEventListener("click", () => {
        moveBy(1);
    });

    /* Dot controls */

    dots.forEach((dot) => {
        dot.addEventListener("click", () => {
            selectIndex(Number(dot.dataset.dot));
        });
    });

    /* Portal click */

    cards.forEach((card, index) => {
        card.addEventListener("dragstart", (event) => {
            event.preventDefault();
        });

        card.addEventListener("click", (event) => {
            if (performance.now() < suppressClickUntil) {
                event.preventDefault();
                return;
            }

            if (animating || index !== activeIndex) {
                event.preventDefault();
                selectIndex(index);
            }
        });
    });

    activeLink.addEventListener("click", (event) => {
        if (animating || pointer?.dragging) {
            event.preventDefault();
        }
    });

    /* Keyboard navigation */

    portal.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();

            moveBy(event.key === "ArrowRight" ? 1 : -1);
        }
    });

    /* Real-time camera drag and flick */

    let pointer = null;

    stage.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || !event.isPrimary || pointer) return;

        pointer = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            angle: currentAngle,
            anchor: Math.round(currentAngle / step) * step,
            lastAngle: currentAngle,
            lastTime: performance.now(),
            velocity: 0,
            dragging: false,
        };
    });

    window.addEventListener(
        "pointermove",
        (event) => {
            if (!pointer || event.pointerId !== pointer.id) return;

            const dx = event.clientX - pointer.x;
            const dy = event.clientY - pointer.y;

            if (!pointer.dragging) {
                if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
                    pointer = null;
                    return;
                }

                if (Math.abs(dx) < 6) return;

                /* Take control during animation */

                cancelAnimationFrame(frame);

                animating = false;
                angularVelocity = 0;

                pointer.dragging = true;
                pointer.angle = currentAngle;

                pointer.anchor = Math.round(currentAngle / step) * step;

                pointer.lastAngle = currentAngle;
                pointer.lastTime = performance.now();

                targetAngle = currentAngle;
            }

            if (event.cancelable) {
                event.preventDefault();
            }

            if (reducedMotion.matches) return;

            /* Responsive VR drag sensitivity */

            const sensitivity = step / Math.max(1, stage.clientWidth * 0.38);

            const offset = Math.max(-step * 1.2, Math.min(step * 1.2, -dx * sensitivity));

            const nextAngle = pointer.angle + offset;

            const now = performance.now();

            const dt = (now - pointer.lastTime) / 1000;

            /* Track flick momentum */

            if (dt > 0.004) {
                const instantaneous = (nextAngle - pointer.lastAngle) / dt;

                pointer.velocity = pointer.velocity * 0.4 + instantaneous * 0.6;

                pointer.lastAngle = nextAngle;
                pointer.lastTime = now;
            }

            currentAngle = nextAngle;

            renderOrbit(currentAngle);
        },
        { passive: false },
    );

    window.addEventListener("pointerup", (event) => {
        if (!pointer || event.pointerId !== pointer.id) return;

        const drag = pointer;
        const dx = event.clientX - drag.x;

        pointer = null;

        if (!drag.dragging) return;

        suppressClickUntil = performance.now() + 350;

        const velocity =
            performance.now() - drag.lastTime < 90
                ? Math.max(-step * 9, Math.min(step * 9, drag.velocity))
                : 0;

        /* Momentum-based snap */

        const projectedAngle = currentAngle + velocity * 0.1;

        let destination = Math.round(projectedAngle / step) * step;

        if (Math.abs(dx) > 34 && destination === drag.anchor) {
            destination = drag.anchor + (dx < 0 ? step : -step);
        }

        destination = Math.max(drag.anchor - step, Math.min(drag.anchor + step, destination));

        moveTo(destination, 21, velocity);
    });

    window.addEventListener("pointercancel", (event) => {
        if (!pointer || event.pointerId !== pointer.id) return;

        const wasDragging = pointer.dragging;

        pointer = null;

        if (wasDragging) {
            suppressClickUntil = performance.now() + 350;

            moveTo(Math.round(currentAngle / step) * step, 21, 0);
        }
    });

    /* 04. Fit display typography */

    function fitDisplayWords() {
        cards.forEach((card, index) => {
            const word = card.querySelector(".portal-card__word");

            const body = card.querySelector(".portal-card__body");

            if (word.offsetWidth > 0) {
                const target = body.clientWidth * (index === 0 ? 0.76 : 0.84);

                word.style.setProperty("--word-x", String(target / word.offsetWidth));
            }
        });

        const wordmark = document.querySelector(".footer-wordmark");

        const footer = document.querySelector("#footer, .site-footer");

        if (footer && wordmark && wordmark.offsetWidth > 0) {
            const target = footer.clientWidth * (footer.clientWidth < 768 ? 0.86 : 0.73);

            wordmark.style.setProperty("--wordmark-x", String(target / wordmark.offsetWidth));
        }
    }

    /* 05. Resize & initialization */

    new ResizeObserver(() => {
        renderOrbit(currentAngle);
        fitDisplayWords();
    }).observe(stage);

    if (document.fonts) {
        document.fonts.ready.then(fitDisplayWords);
    }

    renderOrbit(0);
    fitDisplayWords();
    syncActive(0);
})();
