(() => {
    "use strict";

    const topButton = document.querySelector(".footer__back-to-top");

    if (!topButton) return;

    function updateTopButton() {
        const scrollRoot = document.scrollingElement || document.documentElement;

        const scrollTop = scrollRoot.scrollTop;
        const scrollHeight = scrollRoot.scrollHeight - scrollRoot.clientHeight;

        const progress = scrollHeight > 0 ? scrollTop / scrollHeight : 0;

        topButton.classList.toggle("is-visible", progress >= 1 / 3);
    }

    window.addEventListener("scroll", updateTopButton, { passive: true });
    window.addEventListener("resize", updateTopButton);
    window.addEventListener("load", updateTopButton);
    window.addEventListener("pageshow", updateTopButton);

    new ResizeObserver(updateTopButton).observe(document.body);

    updateTopButton();
})();
