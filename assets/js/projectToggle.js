(() => {
    "use strict";

    const toggle = document.querySelector(".project-toggle");

    if (!toggle) return;

    const PROJECT_LINKS = {
        fwee: { href: "fwee.html", category: "video" },
        audition: { href: "audition.html", category: "video" },
        "cell-fusion-c": {
            href: "cellFusionC.html",
            category: "video",
        },
        hince: { href: "hince.html", category: "design" },
        dasique: { href: "dasique.html", category: "design" },
        bighit: { href: "bighit.html", category: "web" },
    };

    const buttons = [...toggle.querySelectorAll("[data-filter]")];
    const projectButtons = [...toggle.querySelectorAll("[data-toggle-project]")];

    const currentPage = window.location.pathname.split("/").pop().toLowerCase();

    const currentProject =
        Object.keys(PROJECT_LINKS).find(
            (id) => PROJECT_LINKS[id].href.toLowerCase() === currentPage,
        ) || (currentPage === "cell-fusion-c.html" ? "cell-fusion-c" : null);

    const currentCategory = currentProject ? PROJECT_LINKS[currentProject].category : "all";

    const desktopHover = matchMedia("(hover: hover) and (pointer: fine)");

    let openedCategory = null;
    let hoverTimer = 0;
    let pendingCategory = null;

    let lastPointerX = NaN;
    let lastPointerY = NaN;

    function cancelHover() {
        clearTimeout(hoverTimer);

        hoverTimer = 0;
        pendingCategory = null;
    }

    const panels = new Map();

    /* Accordion Setup */
    buttons.forEach((button) => {
        const category = button.dataset.filter;

        const panel = document.getElementById(button.getAttribute("aria-controls"));

        if (!panel || !toggle.contains(panel)) return;

        let links = panel.querySelector(".project-toggle__links");

        if (!links) {
            links = document.createElement("div");

            links.className = "project-toggle__links";

            links.append(...panel.childNodes);
            panel.append(links);
        }

        panel.setAttribute("role", "group");

        panel.setAttribute("aria-label", category.toUpperCase() + " 프로젝트");

        panel.inert = true;
        panel.setAttribute("aria-hidden", "true");

        panels.set(category, {
            panel,
            item: button.closest(".project-toggle__item"),
        });
    });

    /* Current Page */
    buttons.forEach((button) => {
        const active = button.dataset.filter === currentCategory;

        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));

        if (button.dataset.filter === "all") {
            if (active) {
                button.setAttribute("aria-current", "page");
            } else {
                button.removeAttribute("aria-current");
            }
        }
    });

    projectButtons.forEach((button) => {
        const active = button.dataset.toggleProject === currentProject;

        button.classList.toggle("is-current", active);

        if (active) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }
    });

    toggle.dataset.activeCategory = currentCategory;

    /* Accordion */
    function setOpenedCategory(category) {
        openedCategory = panels.has(category) ? category : null;

        toggle.classList.toggle("is-expanded", Boolean(openedCategory));

        buttons.forEach((button) => {
            const id = button.dataset.filter;
            const record = panels.get(id);

            if (!record) return;

            const open = id === openedCategory;

            button.setAttribute("aria-expanded", String(open));

            record.item.classList.toggle("is-open", open);

            record.panel.inert = !open;

            record.panel.setAttribute("aria-hidden", String(!open));
        });
    }

    /* Desktop Hover */
    toggle.addEventListener("pointermove", (event) => {
        if (!desktopHover.matches || event.pointerType !== "mouse") {
            return;
        }

        if (event.clientX === lastPointerX && event.clientY === lastPointerY) {
            return;
        }

        lastPointerX = event.clientX;
        lastPointerY = event.clientY;

        const button = event.target.closest("[data-filter]");
        const category = button?.dataset.filter;

        if (!category || category === "all" || category === openedCategory) {
            cancelHover();
            return;
        }

        if (pendingCategory === category) return;

        cancelHover();

        pendingCategory = category;

        hoverTimer = setTimeout(() => {
            cancelHover();

            if (button.matches(":hover")) {
                setOpenedCategory(category);
            }
        }, 90);
    });

    toggle.addEventListener("pointerleave", (event) => {
        if (!desktopHover.matches || event.pointerType !== "mouse") {
            return;
        }

        cancelHover();

        lastPointerX = NaN;
        lastPointerY = NaN;

        hoverTimer = setTimeout(() => {
            cancelHover();

            if (toggle.matches(":hover")) return;

            if (document.activeElement?.closest(".project-toggle__popover")) {
                return;
            }

            setOpenedCategory(currentProject ? currentCategory : null);
        }, 150);
    });

    /* Category Navigation */
    buttons.forEach((button) => {
        const category = button.dataset.filter;

        button.addEventListener("click", (event) => {
            cancelHover();

            if (category === "all") {
                window.location.href = "project.html";
                return;
            }

            const mouseClick =
                desktopHover.matches &&
                (event.pointerType === "mouse" || (!event.pointerType && event.detail > 0));

            if (mouseClick) {
                setOpenedCategory(category);
            } else {
                setOpenedCategory(openedCategory === category ? null : category);
            }
        });

        button.addEventListener("keydown", (event) => {
            const index = buttons.indexOf(button);

            if (event.key === "ArrowDown" || event.key === "ArrowRight") {
                event.preventDefault();

                buttons[(index + 1) % buttons.length].focus();
            } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
                event.preventDefault();

                buttons[(index - 1 + buttons.length) % buttons.length].focus();
            }
        });
    });

    /* Detail Navigation */
    projectButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const project = PROJECT_LINKS[button.dataset.toggleProject];

            if (project) {
                window.location.href = project.href;
            }
        });
    });

    /* Close */
    toggle.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || !openedCategory) return;

        event.stopPropagation();

        cancelHover();

        const previous = openedCategory;

        setOpenedCategory(null);

        buttons.find((button) => button.dataset.filter === previous)?.focus();
    });

    document.addEventListener("click", (event) => {
        if (toggle.contains(event.target)) return;

        cancelHover();

        if (desktopHover.matches && event.pointerType === "mouse") {
            setOpenedCategory(currentProject ? currentCategory : null);
        } else if (openedCategory) {
            setOpenedCategory(null);
        }
    });

    /* Initialize */
    setOpenedCategory(currentProject ? currentCategory : null);

    panels.forEach(({ panel }) => {
        panel.hidden = false;
    });
})();
(() => {
    "use strict";

    const toggle = document.querySelector(".project-toggle");
    const main = document.querySelector("#main");
    const header = document.querySelector("#header");
    const footer = document.querySelector("#footer");

    if (!toggle || !main) return;

    main.classList.add("has-project-toggle");

    if (toggle.parentElement !== main) {
        main.append(toggle);
    }

    let raf = 0;

    function updatePosition() {
        const viewportHeight = document.documentElement.clientHeight;

        const mainRect = main.getBoundingClientRect();
        const toggleHeight = toggle.getBoundingClientRect().height;

        const headerBottom = header ? header.getBoundingClientRect().bottom : 0;

        const footerTop = footer ? footer.getBoundingClientRect().top : mainRect.bottom;

        const gap = Math.max(12, Math.min(window.innerWidth * 0.025, 48));

        const center = Math.max(
            viewportHeight / 2,
            Math.max(0, headerBottom, mainRect.top) + gap + toggleHeight / 2,
        );

        const toggleBottom = center + toggleHeight / 2;

        const bottomBoundary = Math.min(mainRect.bottom, footerTop) - gap;

        const reachedEnd = toggleBottom >= bottomBoundary;

        toggle.classList.toggle("is-main-end", reachedEnd);

        toggle.style.setProperty("--toggle-center-y", `${center}px`);

        toggle.style.setProperty("--toggle-bottom-gap", `${mainRect.bottom - bottomBoundary}px`);
    }

    function requestUpdate() {
        if (raf) return;

        raf = requestAnimationFrame(() => {
            raf = 0;
            updatePosition();
        });
    }

    window.addEventListener("scroll", requestUpdate, {
        passive: true,
    });

    window.addEventListener("resize", requestUpdate);
    window.addEventListener("load", requestUpdate);

    const observer = new ResizeObserver(requestUpdate);

    observer.observe(main);
    observer.observe(toggle);

    if (header) observer.observe(header);
    if (footer) observer.observe(footer);

    updatePosition();
})();
