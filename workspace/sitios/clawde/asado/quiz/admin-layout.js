(function () {
    "use strict";

    const params = new URLSearchParams(location.search);

    if (params.get("admin") !== "1") return;

    function reorder() {

        const game = document.getElementById("game");

        if (!game) return false;

        const heading = Array.from(
            document.querySelectorAll("h1,h2,h3,h4")
        ).find(el =>
            el.textContent.trim().toLowerCase()
                .includes("editor de preguntas")
        );

        if (!heading) return false;

        const editor = heading.closest("section,article,details");

        if (!editor || editor.contains(game) ||
            game.contains(editor)) {
            return false;
        }

        if (game.nextElementSibling !== editor) {
            editor.parentNode.insertBefore(game, editor);
        }

        console.info(
            "[Infra Quiz] Panel del juego antes del editor"
        );

        return true;
    }

    if (!reorder()) {

        const observer = new MutationObserver(function () {
            if (reorder()) observer.disconnect();
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        setTimeout(function () {
            observer.disconnect();
        }, 30000);
    }

})();