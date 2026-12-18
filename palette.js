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

const hatch = document.querySelector("#hatch");
const fields = hatch.elements;
const preview = document.querySelector("#preview");
const css = document.querySelector("#css");
const colors = new Map();
const tint = getComputedStyle(document.documentElement).getPropertyValue("--color-tint-opacity");
document.querySelector("#tint").textContent = Math.round(Number(tint) * 100) + "%";

function copyOnClick(button, label, getText) {
    const original = label.textContent;
    let timer;
    button.addEventListener("click", async () => {
        const text = getText();
        try {
            await navigator.clipboard.writeText(text);
            label.textContent = "コピー済み";
            clearTimeout(timer);
            timer = setTimeout(() => label.textContent = original, 1600);
        } catch {
            window.prompt("コピーしてください", text);
        }
    });
}

const defaultInk = fields.ink.value;
fields.ink.replaceChildren();
for (const swatch of document.querySelectorAll(".ui-swatches > button")) {
    const name = swatch.textContent;
    const variable = swatch.style.getPropertyValue("--ui-fill").trim();
    const hex = hexColor(swatch);
    colors.set(name, hex);
    fields.ink.add(new Option(name, name, name === defaultInk, name === defaultInk));
    const label = document.createElement("small");
    label.setAttribute("role", "status");
    label.textContent = hex;
    swatch.append(label);
    swatch.title = variable;
    swatch.setAttribute("aria-label", variable + " をコピー（" + hex + "）");

    copyOnClick(swatch, label, () => variable);
}

function renderHatch() {
    for (const range of hatch.querySelectorAll('input[type="range"]')) {
        const progress = (range.value - range.min) / (range.max - range.min);
        range.style.setProperty("--range-progress", progress * 100 + "%");
        hatch.querySelector(`output[for="${range.id}"]`).value = range.value + (range === fields.angle ? "°" : "px");
    }

    const base = colors.get(fields.surface.value) ?? "transparent";
    const ink = colors.get(fields.ink.value);
    const width = fields.thickness.valueAsNumber;
    const pitch = width + fields.gap.valueAsNumber;
    const angle = fields.angle.valueAsNumber;
    const angles = fields.cross.checked ? [angle, angle + 90] : [angle];
    const lines = angles.map(deg => `repeating-linear-gradient(
    ${deg}deg, ${ink} 0 ${width}px,
    transparent ${width}px ${pitch}px
  )`).join(",\n  ");

    const declarations = `background-color: ${base};
background-image:
  ${lines};`;
    preview.style.cssText = declarations;
    css.textContent = declarations;
}

hatch.addEventListener("input", renderHatch);
hatch.addEventListener("reset", () => requestAnimationFrame(renderHatch));
renderHatch();

const copy = document.querySelector("#copy-css");
copyOnClick(copy, copy, () => css.textContent);
