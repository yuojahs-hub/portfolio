(() => {
    "use strict";

    const toggle = document.querySelector(".project-toggle");

    if (!toggle) return;

    const PROJECT_LINKS = {
        fwee: {
            href: "fwee.html",
            category: "video",
        },

        audition: {
            href: "audition.html",
            category: "video",
        },

        "cell-fusion-c": {
            href: "cellFusionC.html",
            category: "video",
        },

        hince: {
            href: "hince.html",
            category: "design",
        },

        dasique: {
            href: "dasique.html",
            category: "design",
        },

        bighit: {
            href: "bighit.html",
            category: "web",
        },
    };

    const items = [...toggle.querySelectorAll(".project-toggle__item")];

    const buttons = [...toggle.querySelectorAll("[data-filter]")];

    const popovers = [...toggle.querySelectorAll(".project-toggle__popover")];

    const projectButtons = [...toggle.querySelectorAll("[data-toggle-project]")];

    const toggleStage = toggle.closest("main") || document.querySelector("main");

    const siteHeader = document.querySelector(".site-header") || document.querySelector("header");

    const siteFooter = document.querySelector(".site-footer") || document.querySelector("footer");

    const mobile = window.matchMedia("(max-width: 760px)");

    const currentPage = window.location.pathname.split("/").pop();

    const currentProject =
        Object.keys(PROJECT_LINKS).find(
            (id) => PROJECT_LINKS[id].href.split("/").pop() === currentPage,
        ) || null;

    const currentCategory = currentProject ? PROJECT_LINKS[currentProject].category : "all";

    let openedCategory = null;
    let positionFrame = null;
    let closeTimer = null;
    let lastPointerType = "";

    /* ACTIVE CATEGORY */

    function setCategory(category) {
        buttons.forEach((button) => {
            const active = button.dataset.filter === category;

            button.classList.toggle("is-active", active);

            button.setAttribute("aria-pressed", String(active));
        });

        toggle.dataset.activeCategory = category;
    }

    /* ACTIVE DETAIL */

    function markCurrentProject() {
        projectButtons.forEach((button) => {
            const active = button.dataset.toggleProject === currentProject;

            button.classList.toggle("is-current", active);

            if (active) {
                button.setAttribute("aria-current", "page");
            } else {
                button.removeAttribute("aria-current");
            }
        });
    }

    /* CLOSE SUBMENU */

    function cancelClose() {
        clearTimeout(closeTimer);
        closeTimer = null;
    }

    function closePopovers(restoreFocus = false) {
        cancelClose();

        const previous = openedCategory;

        openedCategory = null;

        popovers.forEach((popover) => {
            popover.hidden = true;
        });

        buttons.forEach((button) => {
            if (button.hasAttribute("aria-expanded")) {
                button.setAttribute("aria-expanded", "false");
            }
        });

        setCategory(currentCategory);

        if (restoreFocus && previous) {
            buttons.find((button) => button.dataset.filter === previous)?.focus();
        }
    }

    function scheduleClose() {
        cancelClose();

        closeTimer = setTimeout(() => {
            if (!toggle.matches(":hover") && !toggle.querySelector(":focus-visible")) {
                closePopovers();
            }
        }, 180);
    }

    /* OPEN SUBMENU */

    function openCategory(button) {
        cancelClose();

        const category = button.dataset.filter;

        if (category === "all") {
            closePopovers();
            setCategory("all");
            return;
        }

        if (openedCategory === category) return;

        const panel = document.getElementById(button.getAttribute("aria-controls"));

        if (!panel || !toggle.contains(panel)) return;

        closePopovers();

        setCategory(category);

        openedCategory = category;

        panel.hidden = false;

        button.setAttribute("aria-expanded", "true");
    }

    /* CATEGORY HOVER */

    items.forEach((item) => {
        const button = item.querySelector("[data-filter]");

        if (!button) return;

        item.addEventListener("pointerenter", (event) => {
            if (event.pointerType !== "mouse" || mobile.matches) return;

            cancelClose();
            openCategory(button);
        });
    });

    toggle.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "mouse") {
            cancelClose();
        }
    });

    toggle.addEventListener("pointerleave", (event) => {
        if (event.pointerType === "mouse") {
            scheduleClose();
        }
    });

    /* TOGGLE CLICK */

    buttons.forEach((button) => {
        button.addEventListener("pointerdown", (event) => {
            lastPointerType = event.pointerType;
        });

        button.addEventListener("click", (event) => {
            const category = button.dataset.filter;

            cancelClose();

            if (category === "all") {
                window.location.href = "project.html";
                return;
            }

            const mouseClick =
                !mobile.matches &&
                event.detail > 0 &&
                (event.pointerType || lastPointerType) === "mouse";

            if (mouseClick) {
                openCategory(button);
                return;
            }

            if (openedCategory === category) {
                closePopovers();
            } else {
                openCategory(button);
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

    /* DETAIL NAVIGATION */

    projectButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const project = PROJECT_LINKS[button.dataset.toggleProject];

            if (project) {
                window.location.href = project.href;
            }
        });
    });

    /* CLOSE EVENTS */

    document.addEventListener("click", (event) => {
        if (!toggle.contains(event.target)) {
            closePopovers();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && openedCategory) {
            closePopovers(toggle.contains(document.activeElement));
        }
    });

    toggle.addEventListener("focusout", (event) => {
        if (!toggle.contains(event.relatedTarget) && !toggle.matches(":hover")) {
            closePopovers();
        }
    });

    /* TOGGLE POSITION */

    function updateTogglePosition() {
        if (mobile.matches) {
            toggle.style.removeProperty("top");
            return;
        }

        const viewportHeight = window.innerHeight;

        const toggleHeight = toggle.offsetHeight;

        const headerBottom = siteHeader ? siteHeader.getBoundingClientRect().bottom : 0;

        const footerTop = siteFooter ? siteFooter.getBoundingClientRect().top : Infinity;

        const stageRect = toggleStage
            ? toggleStage.getBoundingClientRect()
            : {
                  top: 0,
                  bottom: Infinity,
              };

        const gap = 24;

        const minCenter = Math.max(0, headerBottom, stageRect.top) + gap + toggleHeight / 2;

        const maxCenter =
            Math.min(viewportHeight, footerTop, stageRect.bottom) - gap - toggleHeight / 2;

        const center = Math.min(Math.max(viewportHeight / 2, minCenter), maxCenter);

        toggle.style.top = `${center}px`;
    }

    function scheduleTogglePosition() {
        if (positionFrame !== null) return;

        positionFrame = requestAnimationFrame(() => {
            positionFrame = null;

            updateTogglePosition();
        });
    }

    window.addEventListener("scroll", scheduleTogglePosition, {
        passive: true,
    });

    window.addEventListener("resize", scheduleTogglePosition);

    window.addEventListener("load", scheduleTogglePosition);

    mobile.addEventListener("change", () => {
        closePopovers();
        scheduleTogglePosition();
    });

    if ("ResizeObserver" in window) {
        const resizeObserver = new ResizeObserver(scheduleTogglePosition);

        if (toggleStage) {
            resizeObserver.observe(toggleStage);
        }

        if (siteHeader) {
            resizeObserver.observe(siteHeader);
        }

        if (siteFooter) {
            resizeObserver.observe(siteFooter);
        }

        resizeObserver.observe(toggle);
    }

    /* INITIALIZE */

    setCategory(currentCategory);

    markCurrentProject();

    updateTogglePosition();
})();
