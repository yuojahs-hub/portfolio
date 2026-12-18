(() => {
    "use strict";

    const page = document.querySelector(".detail-page");

    if (!page) return;

    const dialog = page.querySelector(".detail-video");

    const video = dialog?.querySelector("video");

    const openButton = page.querySelector("[data-video-open]");

    const closeButton = dialog?.querySelector("[data-video-close]");

    if (!dialog || !video || !openButton || !closeButton) return;

    let previousFocus = null;

    function openVideo() {
        if (dialog.open) return;

        previousFocus = document.activeElement;

        dialog.showModal();

        document.documentElement.classList.add("detail-video-open");

        closeButton.focus();

        video.play().catch(() => {});
    }

    function closeVideo() {
        if (dialog.open) {
            dialog.close();
        }
    }

    openButton.addEventListener("click", openVideo);

    closeButton.addEventListener("click", closeVideo);

    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) {
            closeVideo();
        }
    });

    dialog.addEventListener("close", () => {
        video.pause();

        if (video.readyState > 0) {
            video.currentTime = 0;
        }

        document.documentElement.classList.remove("detail-video-open");

        if (previousFocus instanceof HTMLElement) {
            previousFocus.focus();
        }
    });
})();
