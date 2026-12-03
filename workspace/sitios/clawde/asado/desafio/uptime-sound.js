(function () {
    "use strict";

    if (document.getElementById("uptimeSound")) return;

    const audio = new Audio(
        "/asado/desafio/audio/CausticChip16.ogg"
    );

    audio.loop = true;
    audio.preload = "none";

    let enabled = true;
    let volume = 0.25;
    let starting = false;

    try {
        enabled =
            localStorage.getItem("uptime-sound-enabled") !== "off";

        const saved =
            localStorage.getItem("uptime-sound-volume");

        if (saved !== null && Number.isFinite(Number(saved))) {
            volume = Math.max(0, Math.min(1, Number(saved)));
        }
    } catch {}

    audio.volume = volume;

    const panel = document.createElement("div");
    panel.id = "uptimeSound";

    panel.innerHTML = `
        <button type="button" id="uptimeSoundToggle">
            &#128263; Uptime Sound
        </button>

        <div class="uptime-equalizer">
            ${Array.from({length:24}, (_,i) =>
                `<i style="--delay:${i * -0.07}s"></i>`
            ).join("")}
        </div>

        <input type="range"
               id="uptimeSoundVolume"
               min="0"
               max="100"
               value="${Math.round(volume * 100)}"
               aria-label="Volumen de Uptime">

        <small id="uptimeSoundStatus">
            Presiona para activar
        </small>
    `;

    document.body.appendChild(panel);

    const toggle = document.getElementById(
        "uptimeSoundToggle"
    );

    const slider = document.getElementById(
        "uptimeSoundVolume"
    );

    const status = document.getElementById(
        "uptimeSoundStatus"
    );

    function save() {
        try {
            localStorage.setItem(
                "uptime-sound-enabled",
                enabled ? "on" : "off"
            );

            localStorage.setItem(
                "uptime-sound-volume",
                String(audio.volume)
            );
        } catch {}
    }

    function render() {
        const playing = !audio.paused;

        panel.classList.toggle("playing", playing);

        toggle.innerHTML = playing
            ? "&#128266; Uptime Sound"
            : "&#128263; Uptime Sound";

        toggle.setAttribute(
            "aria-pressed", String(playing)
        );

        status.textContent = audio.error
            ? "Audio no disponible"
            : playing
                ? "Music ON - " +
                    Math.round(audio.volume * 100) + "%"
                : enabled
                    ? "Presiona para activar"
                    : "Music OFF";
    }

    async function start() {
        if (!enabled || document.hidden ||
            starting || !audio.paused) return;

        starting = true;

        try {
            await audio.play();

            if (!enabled || document.hidden) {
                audio.pause();
            }
        } catch {
            // El navegador puede exigir una interaccion.
        } finally {
            starting = false;
            render();
        }
    }

    toggle.addEventListener("click", async function () {
        if (!audio.paused || starting) {
            enabled = false;
            audio.pause();
        } else {
            enabled = true;
            await start();
        }

        save();
        render();
    });

    slider.addEventListener("input", function () {
        audio.volume = Number(slider.value) / 100;
        save();
        render();
    });

    document.addEventListener("click", function (event) {
        if (enabled && !panel.contains(event.target)) {
            start();
        }
    });

    document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
            audio.pause();
        } else {
            start();
        }
    });

    window.addEventListener("pagehide", function () {
        audio.pause();
    });

    window.addEventListener("pageshow", start);

    audio.addEventListener("play", render);
    audio.addEventListener("pause", render);
    audio.addEventListener("error", render);

    render();
    start();

})();