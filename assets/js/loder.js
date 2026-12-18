(() => {
    "use strict";

    const loader = document.getElementById("site-loader");

    if (!loader) return;

    const number = loader.querySelector("[data-loader-number]");
    const progressBar = loader.querySelector("[data-loader-progress]");
    const label = loader.querySelector("[data-loader-label]");

    if (!number || !progressBar || !label) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    const root = document.documentElement;

    const ready = {
        dom: false,
        fonts: false,
        type: false,
        glass: false,
    };

    let current = 0;
    let target = 0;
    let frame = 0;
    let timeout = 0;
    let closeTimer = 0;
    let visibleSince = performance.now();
    let observer = null;
    let finished = false;

    loader.hidden = false;
    root.classList.add("is-site-loading");

    requestAnimationFrame(() => {
        visibleSince = performance.now();
    });

    /* Progress */
    function render() {
        number.textContent = String(current).padStart(3, "0");

        progressBar.style.transform = `scaleX(${current / 100})`;
    }

    function tick() {
        frame = 0;

        if (finished) return;

        if (reduced.matches) {
            current = target;
        } else {
            const remaining = target - current;

            current += Math.min(remaining, Math.max(1, Math.ceil(remaining * 0.2)));
        }

        render();

        if (current === 100) {
            const remaining = Math.max(0, 1000 - (performance.now() - visibleSince));

            closeTimer = setTimeout(() => finish(), remaining);
        } else if (current < target) {
            frame = requestAnimationFrame(tick);
        }
    }

    function markReady(key) {
        if (finished || ready[key]) return;

        ready[key] = true;

        const values = Object.values(ready);

        target = Math.round((values.filter(Boolean).length / values.length) * 100);

        if (!frame) {
            frame = requestAnimationFrame(tick);
        }
    }

    /* Reveal */
    function finish(timedOut = false) {
        if (finished) return;

        finished = true;

        clearTimeout(timeout);
        clearTimeout(closeTimer);
        cancelAnimationFrame(frame);

        observer?.disconnect();

        if (timedOut) {
            label.textContent = "ENTERING...";
        }

        let cleaned = false;

        function cleanup() {
            if (cleaned) return;

            cleaned = true;

            loader.hidden = true;
            root.classList.remove("is-site-loading");
        }

        if (reduced.matches) {
            cleanup();
            return;
        }

        loader.addEventListener("transitionend", (event) => {
            if (event.target === loader && event.propertyName === "transform") {
                cleanup();
            }
        });

        loader.classList.add("is-leaving");

        setTimeout(cleanup, 900);
    }

    /* Home Readiness */
    function init() {
        if (finished) return;

        const hero = document.querySelector(".hero");

        if (!hero) {
            finish(true);
            return;
        }

        markReady("dom");

        function checkHero() {
            if (hero.dataset.typeReady === "true") {
                markReady("type");
            }

            if (hero.dataset.webgl === "true") {
                markReady("glass");
            }
        }

        observer = new MutationObserver(checkHero);

        observer.observe(hero, {
            attributes: true,
            attributeFilter: ["data-type-ready", "data-webgl"],
        });

        checkHero();

        if (document.fonts?.ready) {
            document.fonts.ready.then(
                () => markReady("fonts"),
                () => markReady("fonts"),
            );
        } else {
            markReady("fonts");
        }
    }

    /* Fail-safe */
    timeout = setTimeout(() => finish(current < 100), 6500);

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, {
            once: true,
        });
    } else {
        init();
    }
})();
