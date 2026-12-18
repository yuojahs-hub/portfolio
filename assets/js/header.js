(() => {
    "use strict";

    const header = document.querySelector(".site-header");
    const menuButton = document.querySelector(".header-toggle");
    const menu = document.querySelector(".header-menu");
    const categories = document.querySelectorAll(".header-menu__category");
    const submenus = document.querySelectorAll(".header-submenu");

    if (!header || !menuButton || !menu) return;

    let openingTimer = null;

    /* SUBMENU */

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

        if (!submenu || menu.hidden) return;

        closeSubmenus();

        category.classList.add("is-active");
        category.setAttribute("aria-expanded", "true");

        submenu.classList.add("is-active");
        submenu.inert = false;
    }

    /* MENU ANIMATION COMPLETE */

    function finishMenuAnimation() {
        clearTimeout(openingTimer);
        menu.classList.remove("is-opening");
    }

    /* MENU OPEN & CLOSE */

    function setMenu(open, restoreFocus = false) {
        clearTimeout(openingTimer);

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        menu.classList.toggle("is-opening", open && !reducedMotion);

        menuButton.setAttribute("aria-expanded", String(open));

        menu.inert = false;
        menu.hidden = !open;

        if (open && !reducedMotion) {
            openingTimer = setTimeout(finishMenuAnimation, 620);
        }

        if (!open) {
            closeSubmenus();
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

    /* MENU TOGGLE */

    menuButton.addEventListener("click", () => {
        setMenu(menu.hidden);
    });

    /* CATEGORY INTERACTION */

    categories.forEach((category) => {
        category.addEventListener("pointerenter", (event) => {
            if (event.pointerType === "mouse") {
                openSubmenu(category);
            }
        });

        category.addEventListener("focus", () => {
            openSubmenu(category);
        });

        category.addEventListener("click", () => {
            openSubmenu(category);
        });
    });

    /* CLOSE SUBMENU ON OTHER MAIN LINKS */

    menu.querySelectorAll(".header-menu__link").forEach((link) => {
        if (link.closest(".header-submenu") || link.closest(".header-menu__category")) return;

        link.addEventListener("pointerenter", closeSubmenus);
        link.addEventListener("focus", closeSubmenus);
    });

    /* PAGE NAVIGATION */

    menu.querySelectorAll("a").forEach((link) => {
        if (link.matches(".header-menu__category")) return;

        link.addEventListener("click", () => {
            setMenu(false);
        });
    });

    /* OUTSIDE CLICK */

    document.addEventListener("click", (event) => {
        if (!header.contains(event.target)) {
            setMenu(false);
        }
    });

    /* ESC KEY */

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !menu.hidden) {
            setMenu(false, true);
        }
    });

    /* HEADER SCROLL */

    function updateHeader() {
        header.classList.toggle("is-scrolled", window.scrollY > 20);
    }

    window.addEventListener("scroll", updateHeader, {
        passive: true,
    });

    updateHeader();
})();
