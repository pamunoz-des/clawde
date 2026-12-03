(function () {
    "use strict";

    if (document.getElementById("infraSound")) return;

    const audio = new Audio("/asado/audio/game.mp3");
    audio.loop = true;
    audio.preload = "none";

    let enabled = true;
    let volume = 0.20;

    try {
        enabled = localStorage.getItem("infra-sound") !== "off";

        const saved = localStorage.getItem("infra-volume");

        if (saved !== null && Number.isFinite(Number(saved))) {
            volume = Math.max(0, Math.min(1, Number(saved)));
        }
    } catch {}

    audio.volume = volume;

    const panel = document.createElement("div");
    panel.id = "infraSound";

    panel.innerHTML = `
        <button id="infraSoundToggle"
                type="button"
                aria-label="Activar musica">
            &#128266; Infra Sound
        </button>
        <input id="infraSoundVolume"
               type="range"
               min="0"
               max="100"
               value="${Math.round(volume * 100)}"
               aria-label="Volumen de musica">
        <small id="infraSoundStatus">
            Presiona para activar
        </small>
    `;

    document.body.appendChild(panel);

    const toggle = document.getElementById("infraSoundToggle");
    const slider = document.getElementById("infraSoundVolume");
    const status = document.getElementById("infraSoundStatus");

    function render() {
        const playing = !audio.paused;

        toggle.innerHTML = playing
            ? "&#128266; Infra Sound"
            : "&#128263; Infra Sound";

        toggle.setAttribute("aria-pressed", String(playing));

        status.textContent = playing
            ? "Music ON"
            : enabled ? "Presiona para activar" : "Music OFF";

        panel.classList.toggle("playing", playing);
    }

    function save() {
        try {
            localStorage.setItem(
                "infra-sound", enabled ? "on" : "off"
            );
            localStorage.setItem(
                "infra-volume", String(audio.volume)
            );
        } catch {}
    }

    async function start() {
        if (!enabled) return;

        try {
            await audio.play();
        } catch {
            status.textContent = "Presiona para activar";
        }

        render();
    }

    toggle.addEventListener("click", async function () {
        if (audio.paused) {
            enabled = true;
            await start();
        } else {
            enabled = false;
            audio.pause();
        }

        save();
        render();
    });

    slider.addEventListener("input", function () {
        audio.volume = Number(slider.value) / 100;
        save();
    });

    document.addEventListener("click", function (event) {
        if (!panel.contains(event.target) && enabled) {
            start();
        }
    });

    document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
            audio.pause();
        } else if (enabled) {
            start();
        }
    });

    audio.addEventListener("play", render);
    audio.addEventListener("pause", render);

    audio.addEventListener("error", function () {
        status.textContent = "Audio no disponible";
    });

    render();

    if (enabled) start();

})();