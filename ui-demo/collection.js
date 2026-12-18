// All edits stay in this demo until the page is reloaded.
const list = document.querySelector("tbody");
const reader = document.querySelector(".layout-reader");
const query = document.querySelector("[data-search]");
const filters = document.querySelectorAll("[data-filter]");
const output = document.querySelector("[data-result]");
let filter = "";

function refresh() {
    const term = query.value.trim().toLowerCase();
    let count = 0;
    for (const item of document.querySelectorAll("[data-kind]")) {
        item.hidden = Boolean(filter && item.dataset.kind !== filter) ||
            !item.textContent.toLowerCase().includes(term);
        if (!item.hidden) count++;
    }
    for (const button of filters) button.setAttribute("aria-pressed", button.dataset.filter === filter);
    output.textContent = count ? count + " 件" : "該当する項目はありません。";
}

query.addEventListener("input", refresh);
for (const button of filters) {
    button.onclick = () => {
        filter = button.dataset.filter;
        refresh();
    };
}
refresh();

if (reader) {
    const letters = reader.querySelectorAll("[data-letter]");
    const threads = reader.querySelectorAll(".ui-thread");
    const back = reader.querySelector("[data-back]");
    for (const letter of letters) {
        letter.onclick = () => {
            letters.forEach(item => item.setAttribute("aria-pressed", item === letter));
            threads.forEach((thread, i) => thread.hidden = i !== Number(letter.dataset.letter));
            reader.dataset.open = "";
            reader.parentElement.scrollTop = 0;
            back.focus();
        };
    }
    back.onclick = () => {
        delete reader.dataset.open;
        reader.querySelector('[aria-pressed=true][data-letter]').focus();
    };
    for (const thread of threads) {
        thread.querySelector("form").onsubmit = event => {
            event.preventDefault();
            const text = thread.querySelector("textarea");
            if (!text.value.trim()) return;
            const reply = document.createElement("p");
            reply.textContent = "山田 花子　" + text.value.trim();
            thread.querySelector(".ui-replies").append(reply);
            text.value = "";
        };
    }
}

function addRow(kind, values) {
    const row = list.insertRow(0);
    row.dataset.kind = kind;
    for (const value of values) row.insertCell().textContent = value;
    filter = query.value = "";
    refresh();
}

for (const trigger of document.querySelectorAll("[data-open]")) {
    const dialog = document.getElementById(trigger.dataset.open);
    trigger.onclick = () => {
        dialog.returnValue = "";
        dialog.showModal();
    };
    dialog.onclose = () => {
        if (dialog.returnValue !== "ok") return;
        const form = dialog.querySelector("form");
        const data = new FormData(form);
        if (data.has("folder")) {
            addRow("フォルダー", [data.get("folder"), "フォルダー", "今", "—"]);
        } else {
            addRow("計画中", [data.get("project") + " · " + data.get("team"), "計画中", "0%", data.get("date")]);
        }
        form.reset();
    };
}

document.querySelector('input[type=file]')?.addEventListener("change", event => {
    for (const file of event.target.files) {
        const kind = file.type.startsWith("image/") ? "画像" : "ドキュメント";
        addRow(kind, [file.name, kind, "今", Math.ceil(file.size / 1024) + " KB"]);
    }
    event.target.value = "";
});

document.querySelector("[data-export]")?.addEventListener("click", () => {
    const rows = Array.from(list.closest("table").rows).filter(row => !row.hidden);
    const csv = rows.map(row => Array.from(row.cells, cell => {
        const value = cell.innerText.trim().replace(/^[=+@-]/, "'$&").replaceAll('"', '""');
        return '"' + value + '"';
    }).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv" }));
    a.download = "projects.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
