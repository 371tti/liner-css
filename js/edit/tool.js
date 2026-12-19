const hatch = document.querySelector("#hatch");
const fields = hatch.elements;
const preview = document.querySelector("#preview");
const html = document.querySelector("#html");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const motionNote = document.querySelector("#motion-note");
const theme = getComputedStyle(document.documentElement);
const defaultDuration = theme.getPropertyValue("--ui-hatch-duration").trim();
fields.opacity.defaultValue = Number(theme.getPropertyValue("--ui-hatch-opacity")) * 100;
fields.angle.defaultValue = parseFloat(theme.getPropertyValue("--ui-hatch-angle"));
fields.thickness.defaultValue = parseFloat(theme.getPropertyValue("--ui-hatch-width"));
fields.gap.defaultValue = parseFloat(theme.getPropertyValue("--ui-hatch-gap"));

const defaultInk = fields.ink.value;
fields.ink.replaceChildren();
const colors = Array.from(theme).filter(name => /^--color-[a-z]+-[0-2]$/.test(name)).sort();
for (const variable of colors) {
    const name = variable.slice("--color-".length);
    fields.ink.add(new Option(name, name, name === defaultInk, name === defaultInk));
}

for (const option of hatch.querySelectorAll(".ui-color-field option")) {
    const color = option.value === "transparent" ? "transparent" : `var(--color-${option.value})`;
    option.style.setProperty("--ui-fill", color);
}

function renderHatch() {
    const motion = fields.motion.value;
    fields.duration.disabled = !motion;
    motionNote.hidden = !motion || !reducedMotion.matches;
    preview.classList.toggle("ui-hatch--animated", Boolean(motion));
    preview.classList.toggle("ui-hatch--cross", fields.cross.checked);

    const ink = fields.ink.selectedOptions[0].style.getPropertyValue("--ui-fill");
    const surface = fields.surface.selectedOptions[0].style.getPropertyValue("--ui-fill");
    fields.ink.labels[0].style.setProperty("--ui-fill", ink);
    fields.surface.labels[0].style.setProperty("--ui-fill", surface);

    const styles = [];
    if (fields.ink.value !== defaultInk) styles.push(`--ui-hatch-color: ${ink}`);
    if (fields.surface.value !== "bg-1") styles.push(`--ui-fill: ${surface}`);
    for (const range of hatch.querySelectorAll('input[type="range"]')) {
        const label = range.value + range.dataset.unit;
        hatch.querySelector(`output[for="${range.id}"]`).value = label;
        range.setAttribute("aria-valuetext", label);

        if (range.value === range.defaultValue) continue;
        const property = range === fields.thickness ? "width" : range.name;
        const value = range === fields.opacity ? range.valueAsNumber / 100
            : range.value + (range === fields.angle ? "deg" : "px");
        styles.push(`--ui-hatch-${property}: ${value}`);
    }
    if (motion === "reverse") styles.push("--ui-hatch-direction: reverse");
    if (motion && fields.duration.value + "s" !== defaultDuration) {
        styles.push(`--ui-hatch-duration: ${fields.duration.value}s`);
    }
    preview.style.cssText = styles.join("; ");
    const style = styles.length ? `\n  style="${styles.join(";\n         ")}"` : "";
    html.textContent = `<div class="${preview.className}"${style}></div>`;
}

hatch.addEventListener("input", renderHatch);
reducedMotion.addEventListener("change", renderHatch);
hatch.addEventListener("reset", () => requestAnimationFrame(renderHatch));
renderHatch();

const copyHTML = document.querySelector("#copy-html");
copyOnClick(copyHTML, copyHTML, () => html.textContent);
