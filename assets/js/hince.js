(() => {
    "use strict";

    function initHince() {
        const page = document.querySelector(".hince-page");

        if (!page) return;

        const slider = page.querySelector(".hince-swiper");

        let swiper = null;

        /* Swiper */

        if (slider && typeof window.Swiper === "function") {
            if (slider.swiper && !slider.swiper.destroyed) {
                slider.swiper.destroy(true, true);
            }

            swiper = new window.Swiper(slider, {
                effect: "flip",

                slidesPerView: 1,

                speed: 650,

                loop: false,

                grabCursor: true,

                allowTouchMove: true,

                simulateTouch: true,

                flipEffect: {
                    slideShadows: false,
                    limitRotation: true,
                },

                navigation: {
                    prevEl: page.querySelector(".hince-swiper__prev"),
                    nextEl: page.querySelector(".hince-swiper__next"),
                },

                pagination: {
                    el: page.querySelector(".hince-swiper__fraction"),

                    type: "fraction",

                    formatFractionCurrent: (number) => String(number).padStart(2, "0"),

                    formatFractionTotal: (number) => String(number).padStart(2, "0"),
                },

                keyboard: {
                    enabled: true,
                    onlyInViewport: true,
                },

                observer: true,

                observeParents: true,

                a11y: {
                    enabled: true,
                    prevSlideMessage: "이전 이미지",
                    nextSlideMessage: "다음 이미지",
                },
            });
        } else {
            console.error(
                "Hince Swiper 초기화 실패: Swiper 라이브러리 또는 HTML 구조를 확인하세요.",
            );
        }

        /* Full View */

        const dialog = page.querySelector(".detail-gallery");

        const openButton = page.querySelector("[data-gallery-open]");

        const closeButton = dialog?.querySelector("[data-gallery-close]");

        if (!dialog || !openButton || !closeButton) return;

        let previousFocus = null;

        function openGallery() {
            if (dialog.open) return;

            previousFocus = document.activeElement;

            dialog.showModal();

            dialog.scrollTop = 0;

            document.documentElement.classList.add("hince-gallery-open");

            swiper?.keyboard?.disable();

            closeButton.focus();
        }

        function closeGallery() {
            if (dialog.open) {
                dialog.close();
            }
        }

        openButton.addEventListener("click", openGallery);

        closeButton.addEventListener("click", closeGallery);

        dialog.addEventListener("click", (event) => {
            if (event.target === dialog) {
                closeGallery();
            }
        });

        dialog.addEventListener("close", () => {
            document.documentElement.classList.remove("hince-gallery-open");

            swiper?.keyboard?.enable();

            if (previousFocus instanceof HTMLElement) {
                previousFocus.focus();
            }
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initHince, {
            once: true,
        });
    } else {
        initHince();
    }
})();
