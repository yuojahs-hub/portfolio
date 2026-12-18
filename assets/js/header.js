(() => {
    "use strict";

    const header = document.querySelector(".site-header");
    const menuButton = header?.querySelector(".header-toggle");
    const menu = header?.querySelector(".header-menu");

    if (!header || !menuButton || !menu) return;

    const categories = [...menu.querySelectorAll(".header-menu__category")];
    const submenus = [...menu.querySelectorAll(".header-submenu")];

    let openingTimer = null;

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

        if (!submenu || !menu.contains(submenu) || menu.hidden) return;

        closeSubmenus();

        category.classList.add("is-active");

        category.setAttribute("aria-expanded", "true");

        submenu.classList.add("is-active");

        submenu.inert = false;
    }

    /* Menu Animation */
    function finishMenuAnimation() {
        clearTimeout(openingTimer);

        menu.classList.remove("is-opening");
    }

    /* Menu Open & Close */
    function setMenu(open, restoreFocus = false) {
        clearTimeout(openingTimer);

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        menu.classList.toggle("is-opening", open && !reducedMotion);

        menuButton.setAttribute("aria-expanded", String(open));

        menu.inert = !open;
        menu.hidden = !open;

        if (open && !reducedMotion) {
            openingTimer = setTimeout(finishMenuAnimation, 450);
        }

        if (!open) {
            closeSubmenus();
        } else {
            menu.scrollTop = 0;
        }

        if (restoreFocus) {
            menuButton.focus();
        }
    }

    menu.addEventListener("animationend", (event) => {
        if (event.target === menu && event.animationName === "header-box-open") {
            finishMenuAnimation();
        }
    });

    /* Menu Toggle */
    menuButton.addEventListener("click", () => {
        setMenu(menu.hidden);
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

        category.addEventListener("click", (event) => {
            // PC 마우스 클릭
            if (
                desktopHover.matches &&
                (event.pointerType === "mouse" || (!event.pointerType && event.detail > 0))
            ) {
                if (category.getAttribute("aria-expanded") !== "true") {
                    openSubmenu(category);
                }

                return;
            }

            // 모바일 클릭 및 키보드 조작
            if (category.getAttribute("aria-expanded") === "true") {
                closeSubmenus();
            } else {
                openSubmenu(category);
            }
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
        if (!header.contains(event.target) && !menu.hidden) {
            setMenu(false);
        }
    });

    /* ESC Key */
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !menu.hidden) {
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

    menu.inert = menu.hidden;

    updateHeader();
})();
