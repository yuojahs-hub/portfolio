(() => {
    "use strict";

    function initDasique() {
        const page = document.querySelector(".dasique-page");

        if (!page) return;

        const dialog = page.querySelector(".detail-gallery");

        const openButton = page.querySelector("[data-gallery-open]");

        const closeButton = dialog?.querySelector("[data-gallery-close]");

        if (!dialog || !openButton || !closeButton) return;

        let previousFocus = null;

        /* Open Gallery */

        function openGallery() {
            if (dialog.open) return;

            previousFocus = document.activeElement;

            dialog.showModal();

            dialog.scrollTop = 0;

            document.documentElement.classList.add("dasique-gallery-open");

            closeButton.focus();
        }

        /* Close Gallery */

        function closeGallery() {
            if (dialog.open) {
                dialog.close();
            }
        }

        /* Events */

        openButton.addEventListener("click", openGallery);

        closeButton.addEventListener("click", closeGallery);

        dialog.addEventListener("click", (event) => {
            if (event.target === dialog) {
                closeGallery();
            }
        });

        dialog.addEventListener("close", () => {
            document.documentElement.classList.remove("dasique-gallery-open");

            if (previousFocus instanceof HTMLElement) {
                previousFocus.focus();
            }
        });
    }

    /* Initialize */

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initDasique, { once: true });
    } else {
        initDasique();
    }
})();
