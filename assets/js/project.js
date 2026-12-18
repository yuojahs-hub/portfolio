(() => {
    "use strict";

    const page = document.querySelector(".project-page");
    const ring = document.getElementById("project-orbit-ring");

    if (!page || !ring) return;

    /* Project Data */
    const PROJECTS = [
        {
            id: "fwee",
            name: "FWEE",
            category: "video",

            images: [
                "../img/thumbnail/fwee.webp",
                "../img/thumbnail/fwee2.webp",
                "../img/thumbnail/fwee3.webp",
            ],

            background: "#f4bed7",
            ink: "#121212",
            fit: "cover",

            href: "fwee.html",
        },
        {
            id: "audition",
            name: "AUDITION",
            category: "video",

            images: [
                "../img/thumbnail/audition.webp",
                "../img/thumbnail/audition2.webp",
                "../img/thumbnail/audition3.webp",
            ],

            background: "#1d2a3b",
            ink: "#ffffff",
            fit: "cover",

            href: "audition.html",
        },
        {
            id: "cell-fusion-c",
            name: "Cell Fusion C",
            category: "video",

            images: [
                "../img/thumbnail/cellFusionC.webp",
                "../img/thumbnail/cellFusionC2.webp",
                "../img/thumbnail/cellFusionC3.webp",
            ],

            background: "#e8eef1",
            ink: "#121212",
            fit: "cover",

            href: "cellFusionC.html",
        },
        {
            id: "hince",
            name: "hince",
            category: "design",

            images: [
                "../img/thumbnail/hince3.webp",
                "../img/thumbnail/hince2.webp",
                "../img/thumbnail/hince1.webp",
            ],

            background: "#d3c9be",
            ink: "#121212",
            fit: "cover",

            href: "hince.html",
        },
        {
            id: "dasique",
            name: "dasique",
            category: "design",

            images: [
                "../img/thumbnail/dasique.webp",
                "../img/thumbnail/dasique2.webp",
                "../img/thumbnail/dasique3.webp",
            ],

            background: "#f5e4ea",
            ink: "#121212",
            fit: "cover",

            href: "dasique.html",
        },
        {
            id: "bighit",
            name: "BIGHIT",
            category: "web",

            images: ["../img/thumbnail/bighit.png"],

            background: "#ffffff",
            ink: "#121212",
            fit: "cover",

            href: "bighit.html",
        },
    ];

    /* Settings */
    const PANEL_COUNT = 12;

    const ORBIT_TILTS = [
        { x: -26, z: -14 },
        { x: -20, z: 12 },
        { x: -31, z: 8 },
        { x: -18, z: -9 },
        { x: -29, z: 16 },
        { x: -23, z: -5 },
    ];

    const byId = new Map(PROJECTS.map((project) => [project.id, project]));

    const rows = [...page.querySelectorAll(".project-row")];

    const status = document.getElementById("project-status");

    const orbit = page.querySelector(".project-orbit");
    const list = page.querySelector(".project-list");

    if (!orbit) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const imageCache = new Map();

    let selectedId = null;
    let renderToken = 0;
    let pointerInList = false;
    let autoTimer = null;
    let previousTilt = -1;

    /* Create 3D Ring */
    const faceRecords = [];

    for (let index = 0; index < PANEL_COUNT; index++) {
        const card = document.createElement("div");

        card.className = "project-orbit__card";

        card.style.setProperty("--card-angle", `${(index * 360) / PANEL_COUNT}deg`);

        ["front", "back"].forEach((side) => {
            const face = document.createElement("div");

            face.className = `project-orbit__face project-orbit__face--${side}`;

            const fallback = document.createElement("span");

            fallback.className = "project-orbit__fallback";

            face.append(fallback);

            const layers = [0, 1].map(() => {
                const image = document.createElement("img");

                image.className = "project-orbit__image";
                image.alt = "";
                image.draggable = false;

                face.append(image);

                return image;
            });

            faceRecords.push({
                face,
                fallback,
                layers,
                active: 0,
                index,
            });

            card.append(face);
        });

        ring.append(card);
    }

    /* Image Preload */
    function preload(src) {
        if (!imageCache.has(src)) {
            imageCache.set(
                src,
                new Promise((resolve) => {
                    const image = new Image();

                    image.onload = () => resolve(src);

                    image.onerror = () => {
                        console.warn("PROJECT image not found:", src);

                        resolve(null);
                    };

                    image.src = src;
                }),
            );
        }

        return imageCache.get(src);
    }

    /* Image Render */
    async function renderProject(project) {
        const token = ++renderToken;

        const loaded = (await Promise.all(project.images.map(preload))).filter(Boolean);

        if (token !== renderToken) return;

        orbit.style.setProperty("--card-bg", project.background);
        orbit.style.setProperty("--card-ink", project.ink);
        orbit.style.setProperty("--orbit-fit", project.fit || "cover");

        faceRecords.forEach((record) => {
            const { fallback, layers, index } = record;

            fallback.textContent = project.name;

            if (!loaded.length) {
                layers.forEach((layer) => {
                    layer.classList.remove("is-visible");
                });

                return;
            }

            const source = loaded[index % loaded.length];
            const nextIndex = 1 - record.active;

            const previous = layers[record.active];
            const next = layers[nextIndex];

            next.src = source;

            next.classList.add("is-visible");
            previous.classList.remove("is-visible");

            record.active = nextIndex;
        });
    }

    /* Orbit Tilt */
    function changeOrbitTilt() {
        if (motion.matches) return;

        let index;

        do {
            index = Math.floor(Math.random() * ORBIT_TILTS.length);
        } while (index === previousTilt);

        previousTilt = index;

        const tilt = ORBIT_TILTS[index];

        orbit.style.setProperty("--orbit-tilt-x", `${tilt.x}deg`);

        orbit.style.setProperty("--orbit-tilt-z", `${tilt.z}deg`);
    }

    /* Project Highlight */
    function setHighlight(id) {
        rows.forEach((row) => {
            row.classList.toggle("is-highlighted", row.dataset.project === id);
        });
    }

    /* Project Preview */
    function previewProject(id, highlight = true) {
        const project = byId.get(id);

        if (!project) return;

        setHighlight(highlight ? id : null);

        if (selectedId !== id) {
            selectedId = id;

            page.dataset.activeProject = id;

            changeOrbitTilt();
            renderProject(project);

            if (status) {
                status.textContent = project.name;
            }
        }
    }

    /* Open Detail Page */
    function openProject(id) {
        const project = byId.get(id);

        if (!project || !project.href) return;

        window.location.href = project.href;
    }

    /* Project Hover & Click */
    rows.forEach((row) => {
        const id = row.dataset.project;

        row.addEventListener("pointerenter", (event) => {
            if (event.pointerType !== "mouse") return;

            pointerInList = true;

            previewProject(id);
        });

        row.addEventListener("pointerleave", (event) => {
            if (event.pointerType !== "mouse") return;

            pointerInList = false;

            if (!row.querySelector(":focus-visible")) {
                setHighlight(null);
            }
        });

        row.addEventListener("click", () => {
            openProject(id);
        });
    });

    page.querySelectorAll("[data-project-select]").forEach((button) => {
        const id = button.dataset.projectSelect;

        button.addEventListener("focus", () => {
            previewProject(id);
        });

        button.addEventListener("blur", () => {
            if (!pointerInList) {
                setHighlight(null);
            }
        });
    });

    /* Auto Preview */
    function startAutoPreview() {
        clearInterval(autoTimer);

        const interval = Number(page.dataset.autoInterval) || 0;

        if (interval <= 0 || motion.matches) return;

        autoTimer = setInterval(() => {
            const focusInList = list?.contains(document.activeElement);

            if (document.hidden || pointerInList || focusInList) {
                return;
            }

            const current = PROJECTS.findIndex((project) => project.id === selectedId);

            const next = PROJECTS[(current + 1) % PROJECTS.length];

            previewProject(next.id, false);
        }, interval);
    }

    motion.addEventListener?.("change", startAutoPreview);

    /* Hash Navigation */
    function readHash() {
        try {
            return decodeURIComponent(window.location.hash.slice(1));
        } catch {
            return "";
        }
    }

    window.addEventListener("hashchange", () => {
        const id = readHash();

        if (byId.has(id)) {
            previewProject(id);

            window.scrollTo({
                top: 0,
                behavior: motion.matches ? "instant" : "smooth",
            });
        }
    });

    /* Initialize */
    const idFromHash = readHash();

    const initial = byId.has(idFromHash)
        ? idFromHash
        : byId.has(page.dataset.initialProject)
          ? page.dataset.initialProject
          : PROJECTS[0].id;

    PROJECTS.forEach((project) => {
        project.images.forEach(preload);
    });

    previewProject(initial, Boolean(idFromHash && byId.has(idFromHash)));

    startAutoPreview();
})();
