// Read the rendered sRGB value, including colors derived with relative OKLCH.
const canvas = document.createElement("canvas");
canvas.width = canvas.height = 1;
const context = canvas.getContext("2d");

function hexColor(swatch) {
    context.fillStyle = getComputedStyle(swatch, "::before").backgroundColor;
    context.fillRect(0, 0, 1, 1);
    const rgb = context.getImageData(0, 0, 1, 1).data.slice(0, 3);
    return "#" + Array.from(rgb, value => value.toString(16).padStart(2, "0")).join("").toUpperCase();
}

const effects = document.querySelector("#effects");
const playEffects = document.querySelector("#play-effects");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
playEffects.checked = !reducedMotion.matches;
playEffects.addEventListener("change", () => {
    effects.style.setProperty("--ui-effect-state", playEffects.checked ? "running" : "paused");
});
reducedMotion.addEventListener("change", () => {
    playEffects.checked = !reducedMotion.matches;
    effects.style.removeProperty("--ui-effect-state");
});

const tint = getComputedStyle(document.documentElement).getPropertyValue("--color-tint-opacity");
document.querySelector("#tint").textContent = Math.round(Number(tint) * 100) + "%";

for (const swatch of document.querySelectorAll(".ui-swatches > button")) {
    const variable = swatch.style.getPropertyValue("--ui-fill").trim();
    const hex = hexColor(swatch);
    const label = document.createElement("small");
    label.setAttribute("role", "status");
    label.textContent = hex;
    swatch.append(label);
    swatch.title = variable;
    swatch.setAttribute("aria-label", variable + " をコピー（" + hex + "）");

    copyOnClick(swatch, label, () => variable);
}
