(() => {
    "use strict";

    const header = document.querySelector(".site-header");
    const menuButton = header?.querySelector(".header-toggle");
    const menu = header?.querySelector(".header-menu");

    if (!header || !menuButton || !menu) return;

    const categories = [...menu.querySelectorAll(".header-menu__category")];
    const submenus = [...menu.querySelectorAll(".header-submenu")];

    const root = document.documentElement;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let isOpen = false;
    let motionTimer = 0;
    let textTimer = 0;

    const lockedElements = new Set();

    menu.setAttribute("data-lenis-prevent", "");

    /* Submenu */
    function closeSubmenus() {
        categories.forEach((category) => {
            category.classList.remove("is-active");

            category.setAttribute("aria-expanded", "false");
        });

        submenus.forEach((submenu) => {
            submenu.classList.remove("is-active");

            submenu.inert = true;
        });
    }

    function openSubmenu(category) {
        const submenu = document.getElementById(category.getAttribute("aria-controls"));

        if (!submenu || !menu.contains(submenu) || !isOpen) return;

        closeSubmenus();

        category.classList.add("is-active");

        category.setAttribute("aria-expanded", "true");

        submenu.classList.add("is-active");

        submenu.inert = false;
    }

    /* Background Lock */
    function lockBackground() {
        root.classList.add("header-menu-open");

        header.classList.add("is-menu-open");

        document.querySelectorAll("#main, #footer, .header-logo").forEach((element) => {
            if (!element.inert) {
                element.inert = true;

                lockedElements.add(element);
            }
        });
    }

    function unlockBackground() {
        root.classList.remove("header-menu-open");

        header.classList.remove("is-menu-open");

        lockedElements.forEach((element) => {
            element.inert = false;
        });

        lockedElements.clear();
    }

    /* Menu Animation */
    function finishMenuMotion() {
        clearTimeout(motionTimer);
        clearTimeout(textTimer);

        menu.classList.remove("is-opening");

        if (isOpen) return;

        menu.hidden = true;
        menu.inert = true;

        menu.classList.remove("is-visible", "is-text-closing");

        closeSubmenus();

        unlockBackground();
    }

    function beginCloseMotion() {
        if (isOpen) return;

        menu.classList.remove("is-visible");

        if (reducedMotion.matches) {
            finishMenuMotion();
        } else {
            motionTimer = setTimeout(finishMenuMotion, 650);
        }
    }

    /* Menu Open & Close */
    function setMenu(open, restoreFocus = false) {
        if (isOpen === open) return;

        isOpen = open;

        clearTimeout(motionTimer);
        clearTimeout(textTimer);

        menuButton.setAttribute("aria-expanded", String(open));

        if (open) {
            const wasHidden = menu.hidden;

            lockBackground();

            menu.hidden = false;
            menu.inert = false;

            menu.classList.remove("is-text-closing");

            if (wasHidden) {
                menu.scrollTop = 0;

                menu.classList.remove("is-visible");

                menu.classList.toggle("is-opening", !reducedMotion.matches);

                void menu.offsetWidth;
            }

            menu.classList.add("is-visible");

            if (reducedMotion.matches) {
                finishMenuMotion();
            } else {
                motionTimer = setTimeout(finishMenuMotion, 650);
            }

            return;
        }

        if (restoreFocus || menu.contains(document.activeElement)) {
            menuButton.focus({
                preventScroll: true,
            });
        }

        menu.inert = true;

        if (reducedMotion.matches || menu.classList.contains("is-opening")) {
            beginCloseMotion();
            return;
        }

        // 글씨를 먼저 순차적으로 숨긴 뒤 창을 닫음
        menu.classList.remove("is-opening");

        menu.classList.add("is-text-closing");

        textTimer = setTimeout(beginCloseMotion, 390);
    }

    menu.addEventListener("transitionend", (event) => {
        if (event.target !== menu || event.propertyName !== "clip-path") {
            return;
        }

        // 글씨 퇴장 중에는 이전 펼침 모션의 종료 이벤트 무시
        if (!isOpen && menu.classList.contains("is-visible")) {
            return;
        }

        finishMenuMotion();
    });

    reducedMotion.addEventListener?.("change", () => {
        if (!reducedMotion.matches) return;

        if (isOpen) {
            finishMenuMotion();
        } else {
            beginCloseMotion();
        }
    });

    /* Menu Toggle */
    menuButton.addEventListener("click", () => {
        setMenu(!isOpen);
    });

    /* Category Interaction */
    const desktopHover = window.matchMedia(
        "(min-width: 901px) and (hover: hover) and (pointer: fine)",
    );

    categories.forEach((category) => {
        category.addEventListener("pointerenter", (event) => {
            if (desktopHover.matches && event.pointerType === "mouse") {
                openSubmenu(category);
            }
        });

        // 카테고리별 첫 번째 프로젝트로 이동
        category.addEventListener("click", () => {
            const submenu = document.getElementById(category.getAttribute("aria-controls"));

            if (!submenu || !menu.contains(submenu)) return;

            const firstLink = submenu.querySelector("a[href]");

            if (firstLink) {
                window.location.href = firstLink.href;
            }
        });

        // 키보드로 서브메뉴 접근
        category.addEventListener("keydown", (event) => {
            if (event.key !== "ArrowDown") return;

            event.preventDefault();

            openSubmenu(category);

            const submenu = document.getElementById(category.getAttribute("aria-controls"));

            submenu?.querySelector("a[href]")?.focus();
        });
    });

    /* Main Link Hover */
    menu.querySelectorAll(".header-menu__link").forEach((link) => {
        link.addEventListener("pointerenter", (event) => {
            if (desktopHover.matches && event.pointerType === "mouse") {
                closeSubmenus();
            }
        });
    });

    /* Page Navigation */
    menu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            setMenu(false);
        });
    });

    /* Outside Click */
    document.addEventListener("click", (event) => {
        if (!header.contains(event.target) && isOpen) {
            setMenu(false);
        }
    });

    /* ESC Key */
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && isOpen) {
            setMenu(false, true);
        }
    });

    /* Header Scroll */
    function updateHeader() {
        header.classList.toggle("is-scrolled", window.scrollY > 20);
    }

    window.addEventListener("scroll", updateHeader, {
        passive: true,
    });

    closeSubmenus();

    menu.hidden = true;
    menu.inert = true;

    menu.classList.remove("is-visible", "is-opening", "is-text-closing");

    menuButton.setAttribute("aria-expanded", "false");

    updateHeader();
})();
