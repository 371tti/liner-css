const showCode = document.querySelector("#show-code");
const source = document.querySelector("#source");
const desktop = matchMedia("(min-width: 48.01em)");
const template = document.querySelector("#snippet");
document.querySelector("#controls").hidden = false;

let current;
let pinned = false;

function select(example) {
    if (source.hidden || current === example) return;
    if (current) {
        current.trigger.setAttribute("aria-pressed", "false");
        current.snippet.hidden = true;
    }
    current = example;
    current.trigger.setAttribute("aria-pressed", "true");
    current.snippet.hidden = false;
    source.scrollTop = 0;
}

function buildEditor(properties, model, preview, update) {
    let selection;
    function field(title, value, change, type = "text") {
        const label = document.createElement("label");
        label.className = type === "checkbox" ? "ui-choice" : type === "color" ? "ui-inline-group" : "ui-field";
        const input = document.createElement(type === "textarea" || type === "select" ? type : "input");
        if (type === "textarea") input.rows = 4;
        if (input instanceof HTMLInputElement) input.type = type;
        if (type === "checkbox") {
            input.checked = value;
            label.append(input, title);
        } else {
            const caption = document.createElement("span");
            caption.textContent = title;
            if (["text", "textarea", "number"].includes(type)) input.placeholder = " ";
            input.value = value;
            label.append(caption, input);
        }
        input.addEventListener("input", () => {
            if (input.validity.valid) change(type === "checkbox" ? input.checked : input.value);
            if (selection && input !== selection) syncLinks();
            update(input !== selection);
        });
        properties.append(label);
        return input;
    }

    function variant(title, element, options) {
        const classes = Object.keys(options).filter(Boolean);
        const select = field(title, "", value => {
            element.classList.remove(...classes);
            if (value) element.classList.add(value);
        }, "select");
        for (const [value, text] of Object.entries(options)) select.add(new Option(text, value));
        select.value = classes.find(name => element.classList.contains(name)) ?? "";
    }

    const toggle = (title, checked, change) => field(title, checked, change, "checkbox");
    for (const item of model.querySelectorAll("[data-edit], [data-optional]")) {
        const { edit, optional } = item.dataset;
        const date = item.matches("time");
        const input = field(edit || optional, date ? item.dateTime : item.textContent, value => {
            if (date) {
                item.dateTime = value;
                item.textContent = new Date(value).toLocaleDateString("ja-JP", {
                    month: "long", day: "numeric", timeZone: "UTC"
                });
            } else {
                item.textContent = value;
            }
        }, date ? "date" : "text");
        if (date) input.required = true;
        if (optional) {
            const show = toggle("表示", true, visible => {
                item.hidden = !visible;
                input.disabled = !visible;
            });
            show.setAttribute("aria-label", optional + "を表示");
            const pair = document.createElement("div");
            pair.className = "ui-inline-group";
            pair.append(input.parentElement, show.parentElement);
            properties.append(pair);
        }
        delete item.dataset.edit;
        delete item.dataset.optional;
    }

    const links = Array.from(model.querySelectorAll(":is(.ui-tabs, .ui-nav-bar) > a"));
    function syncLinks() {
        const visible = links.filter(link => !link.hidden);
        const current = model.querySelector("[aria-current]");
        if (current.hidden) {
            current.removeAttribute("aria-current");
            visible[0].setAttribute("aria-current", "page");
        }
        selection.replaceChildren(...visible.map(link => {
            const text = (link.querySelector("span") ?? link).textContent;
            return new Option(text, links.indexOf(link), false, link.hasAttribute("aria-current"));
        }));
    }

    if (links.length) {
        function choose(index) {
            model.querySelector("[aria-current]").removeAttribute("aria-current");
            links[index].setAttribute("aria-current", "page");
            preview.querySelector("[aria-current]").removeAttribute("aria-current");
            preview.querySelectorAll("a")[selection.selectedIndex].setAttribute("aria-current", "page");
        }
        selection = field("選択中の項目", "", choose, "select");
        syncLinks();
        preview.onclick = event => {
            const link = event.target.closest("a");
            if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            selection.selectedIndex = Array.from(preview.querySelectorAll("a")).indexOf(link);
            choose(selection.value);
            update(false);
        };
    }
    const notice = model.querySelector(".ui-alert, .ui-toast");
    if (notice) variant("通知の種類", notice, {
        "ui-state--info": "情報",
        "ui-state--success": "成功",
        "ui-state--warning": "注意",
        "ui-state--danger": "エラー"
    });
    const count = model.querySelector(".ui-count");
    if (count) variant("件数の色", count, {
        "": "標準",
        "ui-state--accent": "アクセント",
        "ui-state--success": "成功",
        "ui-state--warning": "注意",
        "ui-state--danger": "エラー",
        "ui-state--info": "情報",
        "ui-state--purple": "紫"
    });
    const range = model.querySelector(".ui-range");
    if (range) variant("バーの太さ", range, {
        "": "標準",
        "ui-range--thin": "細め",
        "ui-range--thick": "太め"
    });

    const control = model.querySelector("input, select, textarea, progress");
    if (control?.type === "color") {
        field("初期色", control.value, value => control.defaultValue = value, "color");
    }
    if (control?.matches("[placeholder]")) {
        field("プレースホルダー", control.placeholder.trim(), value => {
            control.placeholder = value || " ";
            if (control.type === "search") control.setAttribute("aria-label", value || "検索");
        });
        const initial = field("初期値", control.defaultValue, value => control.defaultValue = value,
            control.matches("textarea") ? "textarea" : "text");
        if (control.hasAttribute("maxlength")) initial.maxLength = control.maxLength;
    }
    if (control?.matches("input:is([type=date], [type=time], [type=datetime-local], [type=month], [type=week])") &&
        !control.closest("fieldset[data-range]")) {
        const initial = field("初期値", control.defaultValue, value => control.defaultValue = value, control.type);
        const bounds = {};
        for (const [attribute, title] of [["min", "最小値"], ["max", "最大値"]]) {
            bounds[attribute] = field(title, control[attribute], value => {
                if (value) control[attribute] = value;
                else control.removeAttribute(attribute);
                initial[attribute] = value;
                // Time limits may cross midnight. Calendar limits must stay ordered.
                if (control.type !== "time") bounds[attribute === "min" ? "max" : "min"][attribute] = value;
            }, control.type);
        }
    }
    if (control?.matches("select")) {
        const space = control.firstChild.textContent;
        const end = control.lastChild.textContent;
        field("選択肢（1 行に 1 件）", Array.from(control.options, o => o.text).join("\n"), value => {
            const options = value.split("\n").map(line => line.trim()).filter(Boolean);
            control.replaceChildren(...options.flatMap(text => [space, new Option(text)]), end);
        }, "textarea");
    }
    if (control?.type === "checkbox") {
        toggle("初期状態でオン", control.checked, on => control.defaultChecked = on);
    }
    if (control?.type === "radio") {
        toggle("選択肢 2 を初期選択", false, on => {
            control.defaultChecked = !on;
            model.querySelectorAll("input")[1].defaultChecked = on;
        });
    }
    if (range) {
        const inputs = range.querySelectorAll("input");
        const amounts = Array.from(inputs, (slider, i) => {
            const title = inputs.length === 1 ? "初期値" : slider.ariaLabel;
            const amount = field(title, slider.value, value => slider.defaultValue = value, "number");
            amount.min = slider.min || 0;
            amount.max = slider.max || 100;
            amount.step = slider.step || 1;
            amount.required = true;
            return amount;
        });
        if (control.step) {
            const step = field("刻み幅", control.step, value => {
                inputs.forEach((slider, i) => {
                    slider.step = amounts[i].step = value;
                    amounts[i].value = slider.defaultValue = slider.value;
                });
            }, "number");
            step.required = true;
            step.min = 1;
            step.max = 100;
        }
        const output = range.querySelector("output");
        if (output) toggle("数値を表示", true, show => output.hidden = !show);
    }
    if (control?.matches("progress")) {
        const output = model.querySelector("strong");
        const amount = field("初期値（0〜100%）", control.value, value => {
            control.setAttribute("value", value);
            output.textContent = value + "%";
            control.textContent = output.textContent;
        }, "number");
        amount.min = 0;
        amount.max = 100;
        amount.required = true;
        toggle("数値を表示", true, show => output.hidden = !show);
    }
    if (control?.matches("input, select, textarea")) {
        toggle("無効にする", control.disabled, disabled => {
            for (const input of model.querySelectorAll("input, select, textarea")) input.disabled = disabled;
        });
    }
    const items = model.querySelectorAll(".ui-accordion > details");
    if (items.length) {
        const initial = field("最初に開く項目", "", value => {
            items.forEach((item, i) => item.open = String(i) === value);
        }, "select");
        initial.add(new Option("すべて閉じる", ""));
        items.forEach((item, i) => initial.add(new Option(`${i + 1} 件目`, i, item.open, item.open)));
    }
    const chart = model.querySelector(".ui-sparkline");
    if (chart) toggle("グラフを表示", true, show => chart.toggleAttribute("hidden", !show));
}

const examples = Array.from(document.querySelectorAll("[data-example]"), preview => {
    const row = preview.parentElement;
    const heading = row.querySelector("h3");
    const name = heading.textContent;
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "ui-icon-button";
    trigger.setAttribute("aria-label", name + "の表示と内容を編集");
    trigger.setAttribute("aria-controls", "source");
    trigger.setAttribute("aria-pressed", "false");
    trigger.dataset.icon = "code";
    heading.append(trigger);

    const snippet = template.content.firstElementChild.cloneNode(true);
    snippet.querySelector("strong").textContent = name;
    const button = snippet.querySelector("[data-copy]");
    const reset = snippet.querySelector("[data-reset]");
    const properties = snippet.querySelector(".ui-properties");
    button.setAttribute("aria-label", name + "の HTML をコピー");
    const code = snippet.querySelector("code");
    copyOnClick(button, button, () => code.textContent);

    // Keep temporary input in the preview separate from the configured defaults.
    const original = preview.cloneNode(true);
    const indent = original.innerHTML.match(/^\s+/)[0];
    let model;
    function render(replacePreview = true) {
        const sample = model.cloneNode(true);
        for (const item of sample.querySelectorAll("[hidden]")) {
            const space = item.previousSibling;
            if (space?.nodeType === Node.TEXT_NODE && !space.data.trim()) space.remove();
            item.remove();
        }
        const component = sample.firstElementChild;
        for (const group of component.querySelectorAll(".ui-task-card > div")) {
            if (!group.childElementCount) group.remove();
        }
        if (component.matches(".ui-avatar-group")) {
            const names = Array.from(component.children, avatar => avatar.textContent.replace(/^\+(\d+)$/, "ほか$1名"));
            component.setAttribute("aria-label", names.join("、"));
        }
        const text = sample.innerHTML.trim().replaceAll(indent, "\n");
        if (replacePreview) {
            preview.replaceChildren(...sample.childNodes);
            if (component.matches("fieldset[data-range]")) bindDateRange(component);
        }
        button.disabled = !!properties.querySelector(":invalid");
        code.replaceChildren(...text.split(/(<\/?[\w-]+|"[^"]*")/g).map((part, i) => {
            if (i % 2 === 0) return part;
            const token = document.createElement("span");
            token.className = part.startsWith("<") ? "ui-code-tag" : "ui-code-string";
            token.textContent = part;
            return token;
        }));
    }
    function restore() {
        model = original.cloneNode(true);
        properties.replaceChildren();
        buildEditor(properties, model, preview, replacePreview => {
            reset.disabled = false;
            render(replacePreview);
        });
        render();
        reset.disabled = true;
    }
    restore();
    reset.addEventListener("click", restore);

    const example = { row, trigger, snippet };
    function activate() {
        pinned = true;
        select(example);
    }
    row.addEventListener("focusin", activate);
    row.addEventListener("click", activate);
    trigger.addEventListener("click", event => {
        activate();
        if (source.getBoundingClientRect().top < 0) source.scrollIntoView({ block: "nearest" });
        if (event.detail === 0) snippet.querySelector("summary").focus();
    });
    return example;
});

function followScroll() {
    if (source.hidden) return;
    if (pinned && current) {
        const bounds = current.row.getBoundingClientRect();
        if (bounds.bottom > 0 && bounds.top < innerHeight) return;
        pinned = false;
    }
    const target = Math.min(innerHeight * .2, 110);
    const next = examples.find(({ row }) => row.getBoundingClientRect().bottom > target);
    select(next ?? examples.at(-1));
}

function updateLayout() {
    source.hidden = !desktop.matches || !showCode.checked;
    for (const example of examples) {
        const { row, trigger, snippet } = example;
        trigger.hidden = source.hidden;
        snippet.querySelector("details").open = desktop.matches;
        snippet.hidden = !showCode.checked || (desktop.matches && example !== current);
        (desktop.matches ? source : row).append(snippet);
    }
    pinned = false;
    followScroll();
}

updateLayout();
document.querySelector("main > nav").addEventListener("click", event => {
    const section = event.target.hash?.slice(1);
    const first = examples.find(({ row }) => row.parentElement.getAttribute("aria-labelledby") === section);
    if (first) {
        pinned = true;
        select(first);
    }
});
source.addEventListener("focusin", () => pinned = true);
showCode.addEventListener("change", updateLayout);
desktop.addEventListener("change", updateLayout);
window.addEventListener("scroll", followScroll, { passive: true });
