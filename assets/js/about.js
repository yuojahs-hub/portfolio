(() => {
    "use strict";

    const section = document.querySelector(".about-scroll");
    const stage = document.querySelector(".about-stage");

    if (!section || !stage) return;

    const panels = [...stage.querySelectorAll(".about-panel")];
    const buttons = [...stage.querySelectorAll("[data-jump]")];
    const axisImage = stage.querySelector(".about-axis");

    if (!panels.length) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    const lastStop = panels.length - 1;

    const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

    const smooth = (n) => {
        n = clamp(n, 0, 1);

        return n * n * (3 - 2 * n);
    };

    let raf = 0;
    let lastRendered = NaN;

    /* SCROLL SETTINGS */

    const dwell = 0.22;

    function bounds() {
        const rect = section.getBoundingClientRect();

        const start = rect.top + window.scrollY;

        const distance = Math.max(1, rect.height - stage.clientHeight);

        return {
            start,
            distance,
        };
    }

    /* SCROLL PROGRESS */

    function scrollPosition() {
        const { start, distance } = bounds();

        const raw = clamp(((window.scrollY - start) / distance) * lastStop, 0, lastStop);

        if (raw >= lastStop) {
            return lastStop;
        }

        const index = Math.floor(raw);
        const local = raw - index;

        const progress = clamp((local - dwell) / (1 - dwell * 2), 0, 1);

        return index + progress;
    }

    /* INDEX NAVIGATION */

    function jumpTo(index) {
        if (!lastStop || !Number.isFinite(index)) {
            return;
        }

        const { start, distance } = bounds();

        window.scrollTo({
            top: start + (distance * clamp(index, 0, lastStop)) / lastStop,
            behavior: reduced.matches ? "instant" : "smooth",
        });
    }

    /* STAGE RENDER */

    function render(unit) {
        const turn = clamp(unit, 0, lastStop);

        const active = Math.round(turn);

        stage.dataset.activePanel = String(active);

        /* SECTION REVEAL */

        panels.forEach((panel, i) => {
            const distance = Math.abs(i - turn);

            const settled = distance < 0.001;

            // 로고 회전이 끝나면 텍스트 순차 등장

            if (settled && !panel.classList.contains("is-revealed")) {
                const items = panel.querySelectorAll(`
                    .about-eyebrow,
                    .about-foundation,
                    .about-education p,
                    .about-certificates li,
                    .about-awards li,
                    .about-tool
                `);

                items.forEach((item, index) => {
                    item.style.setProperty("--reveal-delay", `${index * 65}ms`);
                });

                panel.classList.add("is-revealed");
            }

            const revealed = panel.classList.contains("is-revealed");

            // 텍스트 페이드 아웃

            const opacity = revealed ? 1 - smooth(distance / 0.25) : 0;

            panel.style.opacity = String(opacity);

            panel.classList.toggle("is-active", i === active);

            // 역방향 이동 시에도 등장 효과 재생

            if (!settled && distance >= 0.25) {
                panel.classList.remove("is-revealed");
            }

            panel.setAttribute("aria-hidden", String(i !== active || opacity === 0));
        });

        /* LEFT INDEX */

        buttons.forEach((button, i) => {
            if (i === active) {
                button.setAttribute("aria-current", "true");
            } else {
                button.removeAttribute("aria-current");
            }
        });

        /* ASTERISK ROTATION */

        if (axisImage) {
            const rotation = reduced.matches ? 0 : -turn * 60;

            axisImage.style.transform = `translate(-50%, 56.5%)
                rotate(${rotation}deg)`;
        }
    }

    /* DIRECT SCROLL SCRUB */

    function update(force = false) {
        const current = scrollPosition();

        const displayed = reduced.matches ? Math.round(current) : current;

        if (!force && displayed === lastRendered) {
            return;
        }

        render(displayed);

        lastRendered = displayed;
    }

    function onScroll() {
        if (raf) return;

        raf = requestAnimationFrame(() => {
            raf = 0;

            update();
        });
    }

    /* EVENTS */

    buttons.forEach((button) => {
        button.addEventListener("click", () => {
            jumpTo(Number(button.dataset.jump));
        });
    });

    window.addEventListener("scroll", onScroll, { passive: true });

    new ResizeObserver(() => {
        update(true);
    }).observe(stage);

    reduced.addEventListener?.("change", () => update(true));

    update(true);
})();
