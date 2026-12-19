(() => {
    const clamp = (n, max) => Math.max(0, Math.min(max, n));
    const hex = rgb => "#" + rgb.map(n => Math.round(n).toString(16).padStart(2, "0")).join("").toUpperCase();

    const historyKey = "liner-css.recent-colors";
    const historyLimit = 8;
    const committed = new WeakMap();

    function validColor(entry) {
        if (typeof entry?.format !== "string" || !Object.hasOwn(formats, entry.format)) return false;
        const { channels, rgb } = formats[entry.format];
        const { coords } = entry;
        return Array.isArray(coords) && coords.length === 3 && coords.every((n, i) => {
            const [, min = -Infinity, max = Infinity] = channels[i];
            return Number.isFinite(n) && n >= min && n <= max && (channels !== bytes || Number.isInteger(n));
        }) && rgb(coords).every(Number.isFinite);
    }

    function recentColors() {
        try {
            const saved = JSON.parse(localStorage.getItem(historyKey));
            return Array.isArray(saved) ? saved.slice(0, historyLimit).filter(validColor) : [];
        } catch (error) {
            console.warn("色の履歴を読み込めませんでした。", error);
            return [];
        }
    }

    function rememberColor(format, coords) {
        const code = colorCode(format, coords);
        const colors = recentColors().filter(entry => colorCode(entry.format, entry.coords) !== code);
        colors.unshift({ format, coords });
        try {
            localStorage.setItem(historyKey, JSON.stringify(colors.slice(0, historyLimit)));
        } catch (error) {
            console.warn("色の履歴を保存できませんでした。", error);
        }
    }

    function colorCode(name, coords) {
        if (name === "HEX") return hex(coords);
        const [a, b, c] = coords;
        if (name === "HSL" || name === "HSV") return name.toLowerCase() + `(${a} ${b}% ${c}%)`;
        return name.toLowerCase() + `(${a} ${b} ${c})`;
    }

    function fromHex(value) {
        let digits = value.replace(/^#/, "");
        if (digits.length === 3) digits = digits.replace(/./g, "$&$&");
        return digits.match(/../g).map(pair => parseInt(pair, 16));
    }

    // Keep the last hue when moving through gray, and saturation through black.
    function toHSV([r, g, b], [h, s]) {
        const v = Math.max(r, g, b);
        const d = v - Math.min(r, g, b);
        if (d > 1e-7) {
            const sector = v === r ? (g - b) / d : v === g ? 2 + (b - r) / d : 4 + (r - g) / d;
            h = (sector * 60 + 360) % 360;
        }
        return [h, v ? d / v * 100 : s, v / 255 * 100];
    }
    function fromHSV([h, s, v]) {
        return [5, 3, 1].map(offset => {
            const k = (offset + h / 60) % 6;
            return 255 * (v / 100) * (1 - s / 100 * clamp(Math.min(k, 4 - k), 1));
        });
    }
    function toHSL([h, s, v]) {
        const l = v * (1 - s / 200);
        return [h, l && l < 100 ? clamp((v - l) / Math.min(l, 100 - l) * 100, 100) : 0, l];
    }
    function hslToHSV([h, s, l]) {
        const v = l + s / 100 * Math.min(l, 100 - l);
        return [h, v ? 200 * (1 - l / v) : 0, v];
    }

    // Björn Ottosson's Oklab matrices. Keep unrounded sRGB channels until commit.
    // https://bottosson.github.io/posts/oklab/
    function toLab(rgb) {
        const [r, g, b] = rgb.map(n => {
            const x = n / 255;
            return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
        });
        const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
        const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
        const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
        return [
            .2104542553 * l + .793617785 * m - .0040720468 * s,
            1.9779984951 * l - 2.428592205 * m + .4505937099 * s,
            .0259040371 * l + .7827717662 * m - .808675766 * s
        ];
    }
    function fromLab([L, a, b]) {
        const l = (L + .3963377774 * a + .2158037573 * b) ** 3;
        const m = (L - .1055613458 * a - .0638541728 * b) ** 3;
        const s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
        return [
            4.0767416621 * l - 3.3077115913 * m + .2309699292 * s,
            -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
            -.0041960863 * l - .7034186147 * m + 1.707614701 * s
        ].map(x => 255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055));
    }

    // JPEG / JFIF full-range YCbCr with BT.601 coefficients.
    function toYCbCr([r, g, b]) {
        const y = .299 * r + .587 * g + .114 * b;
        return [y, 128 + (b - y) / 1.772, 128 + (r - y) / 1.402].map(n => clamp(n, 255));
    }
    function fromYCbCr([y, cb, cr]) {
        const r = y + 1.402 * (cr - 128);
        const b = y + 1.772 * (cb - 128);
        return [r, (y - .299 * r - .114 * b) / .587, b];
    }

    function fromLch([L, c, h]) {
        const angle = h * Math.PI / 180;
        return fromLab([L, c * Math.cos(angle), c * Math.sin(angle)]);
    }

    // Each rail varies one coordinate, keeping the other two in the selected space.
    const bytes = [["R", 0, 255], ["G", 0, 255], ["B", 0, 255]];
    const formats = {
        HSV: { channels: [["H", 0, 360, "°"], ["S", 0, 100, "%"], ["V", 0, 100, "%"]], rgb: fromHSV },
        HSL: { channels: [["H", 0, 360, "°"], ["S", 0, 100, "%"], ["L", 0, 100, "%"]], rgb: ns => fromHSV(hslToHSV(ns)) },
        RGB: { channels: bytes, rgb: ns => ns },
        HEX: { channels: bytes, rgb: ns => ns },
        OKLCH: { channels: [["L", 0, 1], ["C", 0], ["H", 0, 360, "°"]], rgb: fromLch },
        OKLab: { channels: [["L", 0, 1], ["a"], ["b"]], rgb: fromLab },
        YCbCr: { channels: [["Y", 0, 255], ["Cb", 0, 255], ["Cr", 0, 255]], rgb: fromYCbCr }
    };
    let format = "HSV";

    function fineChannel(index) {
        return format === "OKLab" || (format === "OKLCH" && index < 2);
    }

    function gradient(coords, index, min, max) {
        const { channels, rgb } = formats[format];
        const segments = channels === bytes ? 1 : 120;
        const stops = [];
        for (let i = 0; i <= segments; i++) {
            const value = min + (max - min) * i / segments;
            stops.push(hex(rgb(coords.with(index, value)).map(n => clamp(n, 255))));
        }
        // The native thumb stops half a handle inside each end of the rail.
        stops[0] += " var(--handle)";
        stops[segments] += " calc(100% - var(--handle))";
        return "linear-gradient(to right in srgb, " + stops.join(",") + ")";
    }

    function openPicker(input) {
        const original = input.value;
        const saved = committed.get(input);
        const initial = saved?.value === original ? saved : null;
        const dialog = document.createElement("dialog");
        dialog.className = "color-picker";
        dialog.closedBy = "any";
        dialog.ariaLabel = "色を選択";
        dialog.innerHTML = `
            <div class="color-head">
                <strong>色を選択</strong>
                <span class="color-hex"></span>
                <span class="color-preview" aria-hidden="true"></span>
            </div>
            <div class="color-plane" aria-hidden="true"></div>
            <div class="color-format">
                <select aria-label="色の形式" autofocus></select>
                <button type="button" class="color-copy">コピー</button>
            </div>
            <div class="color-sliders"></div>
            <div class="color-fields"></div>
            <div class="color-swatches" role="group" aria-label="最近使った色"></div>
            <small role="status"></small>
            <div class="color-actions">
                <button type="button" class="color-reset">元に戻す</button>
                <button type="button" class="color-cancel">キャンセル</button>
                <button type="button" class="color-ok">OK</button>
            </div>`;
        const find = selector => dialog.querySelector(selector);
        const plane = find(".color-plane");
        const swatches = find(".color-swatches");
        const select = find("select");
        const rails = find(".color-sliders");
        const fields = find(".color-fields");
        const status = find("small");
        const copy = find(".color-copy");
        const ok = find(".color-ok");
        const current = find(".color-hex");
        const set = (name, value) => dialog.style.setProperty(name, value);
        set("--original", original);
        find(".color-preview").title = "左は元の色 " + original.toUpperCase() + "、右は選択中の色";
        let rgb = fromHex(original);
        let hsv = toHSV(rgb, [0, 0]);
        let channels, sliders, coords;
        let clipped = false;

        function values() {
            switch (format) {
                case "HEX":
                case "RGB": return rgb.map(Math.round);
                case "HSL": return toHSL(hsv);
                case "HSV": return hsv;
                case "OKLab": return toLab(rgb);
                case "OKLCH": {
                    const [L, a, b] = toLab(rgb);
                    const c = Math.hypot(a, b);
                    return [L, c, c < 1e-7 ? 0 : (Math.atan2(b, a) * 180 / Math.PI + 360) % 360];
                }
                case "YCbCr": return toYCbCr(rgb);
            }
        }
        function message(error = "") {
            ok.disabled = copy.disabled = !!error;
            status.textContent = error || (clipped ? "sRGB 色域外です。表示は補正し、履歴には元の値を残します。" : "");
        }

        function channelText(n, i) {
            return String(+n.toFixed(fineChannel(i) ? 5 : 2));
        }

        function paint(source) {
            const [h, s, v] = hsv;
            const color = hex(rgb);
            current.textContent = color;
            set("--current", color);
            set("--hue", h);
            set("--saturation", s + "%");
            set("--value", v + "%");
            if (!source) coords = values();
            if (source !== fields) {
                channels.forEach((field, i) => {
                    if (format === "HEX") field.value = color;
                    else field.value = source === swatches ? coords[i] : channelText(coords[i], i);
                });
            }
            sliders.forEach((slider, i) => {
                const value = coords[i];
                const text = channelText(value, i) + (formats[format].channels[i][3] ?? "");
                slider.nextElementSibling.textContent = text;
                if (value < +slider.min) slider.min = value;
                if (value > +slider.max) slider.max = value;
                slider.ariaValueText = text;
                if (source !== slider) {
                    slider.value = value;
                    slider.style.setProperty("--rail", gradient(coords, i, +slider.min, +slider.max));
                }
            });
            const code = colorCode(format, coords);
            for (const button of swatches.children) button.ariaPressed = String(button.value === code);
            message();
        }
        function changeHSV(next, source) {
            hsv = next;
            rgb = fromHSV(hsv);
            clipped = false;
            paint(source);
        }
        function changeRGB(next, source) {
            if (!next.every(Number.isFinite)) return message("変換できる範囲を超えています。");
            clipped = next.some(n => n < -.05 || n > 255.05);
            rgb = next.map(n => clamp(n, 255));
            hsv = toHSV(rgb, hsv);
            paint(source);
        }
        function edit(next, source) {
            // Keep the requested coordinates even when the sRGB preview is clipped.
            coords = next;
            if (format === "HSV") changeHSV(coords, source);
            else if (format === "HSL") changeHSV(hslToHSV(coords), source);
            else changeRGB(formats[format].rgb(coords), source);
        }

        for (const { format: name, coords: savedCoords } of recentColors()) {
            const button = document.createElement("button");
            button.type = "button";
            button.value = button.title = button.ariaLabel = colorCode(name, savedCoords);
            const preview = formats[name].rgb(savedCoords).map(n => clamp(n, 255));
            button.style.setProperty("--swatch", hex(preview));
            button.onclick = () => showFormat(name, savedCoords);
            swatches.append(button);
        }
        function point(event) {
            const box = plane.getBoundingClientRect();
            const s = clamp((event.clientX - box.left) / box.width, 1);
            const v = clamp((box.bottom - event.clientY) / box.height, 1);
            changeHSV([hsv[0], s * 100, v * 100]);
        }
        plane.onpointerdown = event => {
            if (!event.isPrimary || event.button !== 0) return;
            plane.setPointerCapture(event.pointerId);
            point(event);
        };
        plane.onpointermove = event => {
            if (plane.hasPointerCapture(event.pointerId)) point(event);
        };
        for (const name of Object.keys(formats)) select.add(new Option(name === "YCbCr" ? "YCbCr (JPEG)" : name, name));
        function showFormat(name, savedCoords) {
            format = select.value = name;
            clipped = false;
            const model = formats[name];
            const step = model.channels === bytes ? 1 : "any";
            // OKLab a/b and OKLCH chroma can extend beyond the initial slider limits.
            rails.innerHTML = model.channels.map(([label, min, max]) => `
                <label class="color-channel">${label}
                    <input type="range" min="${min ?? -.4}" max="${max ?? .4}" step="${step}">
                    <span aria-hidden="true"></span>
                </label>`).join("");
            fields.innerHTML = name === "HEX"
                ? '<label><span>HEX</span><input type="text" spellcheck="false" autocomplete="off" required pattern="#?([a-fA-F0-9]{3}|[a-fA-F0-9]{6})"></label>'
                : model.channels.map(([label, min, max, unit]) => `<label><span>${unit ? label + " (" + unit + ")" : label}</span>
                    <input type="number" inputmode="decimal" required step="${step}"
                        min="${min ?? ""}" max="${max ?? ""}"></label>`).join("");
            sliders = [...rails.querySelectorAll("input")];
            channels = [...fields.querySelectorAll("input")];
            if (savedCoords) edit(savedCoords, swatches);
            else paint();
        }
        select.onchange = () => showFormat(select.value);
        showFormat(initial?.format ?? format, initial?.coords);
        rails.oninput = event => {
            const slider = event.target;
            edit(coords.with(sliders.indexOf(slider), slider.valueAsNumber), slider);
        };
        fields.oninput = () => {
            const invalid = fields.querySelector(":invalid");
            if (invalid) return message(format === "HEX" ? "HEX は 3 桁または 6 桁で入力してください。" : invalid.validationMessage);
            const next = format === "HEX" ? fromHex(channels[0].value) : channels.map((input, i) =>
                input.value === channelText(coords[i], i) ? coords[i] : input.valueAsNumber);
            edit(next, fields);
        };
        // Accept complete codes from the copy button in any of the channel fields.
        dialog.onpaste = event => {
            const text = event.clipboardData.getData("text").trim();
            const match = text.match(/^([a-z]+)\(([^()]+)\)$/i);
            const name = match && Object.keys(formats).find(key => key.toLowerCase() === match[1].toLowerCase());
            if (/^#([\da-f]{3}|[\da-f]{6})$/i.test(text)) {
                event.preventDefault();
                showFormat("HEX");
                changeRGB(fromHex(text));
                channels[0].focus();
                return;
            }
            if (!name || name === "HEX") return;
            const parts = match[2].trim().split(/\s*,\s*|\s+/);
            if (parts.length !== 3) return;
            event.preventDefault();
            showFormat(name);
            parts.forEach((part, i) => {
                if (formats[name].channels[i][3] === "%") part = part.replace(/%$/, "");
                if (name.startsWith("OK") && i === 0 && part.endsWith("%")) part = Number(part.slice(0, -1)) / 100;
                channels[i].value = part;
            });
            fields.oninput();
            channels[0].focus();
        };
        dialog.onkeydown = event => {
            const field = event.target;
            if (event.isComposing || !(field instanceof HTMLInputElement)) return;
            if (event.key === "Enter") {
                event.preventDefault();
                ok.click();
                return;
            }
            if (field.type === "text") return;
            const isRange = field.type === "range";
            const direction = { ArrowUp: 1, ArrowDown: -1, ArrowLeft: -1, ArrowRight: 1 }[event.key];
            if (!direction || (!isRange && ["ArrowLeft", "ArrowRight"].includes(event.key))) return;
            const i = isRange ? sliders.indexOf(field) : channels.indexOf(field);
            const slider = sliders[i];
            const step = (fineChannel(i) ? .001 : 1) * (event.shiftKey ? 10 : 1);
            const next = coords[i] + direction * step;
            event.preventDefault();
            const value = +Math.max(+slider.min, Math.min(+slider.max, next)).toFixed(5);
            edit(coords.with(i, value), slider);
            slider.value = value;
        };

        let timer;
        copy.onclick = async () => {
            const code = colorCode(format, format === "HEX" ? coords : channels.map(field => field.valueAsNumber));
            try {
                await navigator.clipboard.writeText(code);
                copy.textContent = "コピー済み";
                clearTimeout(timer);
                timer = setTimeout(() => copy.textContent = "コピー", 1400);
            } catch {
                window.prompt("コピーしてください", code);
            }
        };
        find(".color-reset").onclick = () => {
            hsv = [0, 0, 0];
            if (initial) return showFormat(initial.format, initial.coords);
            changeRGB(fromHex(original));
        };
        find(".color-cancel").onclick = () => dialog.close();
        ok.onclick = () => {
            const value = hex(rgb).toLowerCase();
            committed.set(input, { value, format, coords });
            rememberColor(format, coords);
            dialog.close();
            if (input.value === value) return;
            input.value = value;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.dispatchEvent(new Event("change", { bubbles: true }));
        };
        dialog.onclose = async () => {
            clearTimeout(timer);
            await Promise.allSettled(dialog.getAnimations().map(animation => animation.finished));
            dialog.remove();
        };
        document.body.append(dialog);
        dialog.showModal();
    }

    // Keep wider-gamut and transparent inputs in the browser's native picker.
    document.addEventListener("click", event => {
        const input = event.target;
        if (event.defaultPrevented || !input.matches('input[type=color]:enabled:not([alpha], [colorspace="display-p3" i])')) return;
        event.preventDefault();
        input.focus();
        openPicker(input);
    });
})();
