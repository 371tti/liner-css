const editor = document.querySelector("#editor textarea");
const preview = document.querySelector("#preview iframe");
const tabs = document.querySelectorAll("[data-file]");
const initial = [
    `<section>
  <small>01 / WEB STUDIO</small>
  <h1>Build something clear.</h1>
  <p>余白から、画面を整える。</p>
</section>`,
    `body {
  margin: 0;
  background: #e5e8ee;
  color: #212633;
  font: 16px/1.8 monospace;
}

section {
  padding: 12%;
  border-top: 8px solid #8c99bc;
}

h1 {
  font-size: 2.5rem;
  line-height: 1.2;
}`,
    "# web-studio\n\nindex.html と tokens.css を編集し、\nプレビューを更新してください。\n\n変更はリロードまで保持されます。"
];
const files = [...initial];
let current = 0;
function render() {
    preview.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><style>${files[1]}</style>${files[0]}`;
    document.querySelector("output").textContent = "プレビュー更新済み · UTF-8";
}
function openFile(index) {
    current = index;
    editor.value = files[index];
    tabs.forEach((tab,i) => tab.setAttribute("aria-pressed", i === index));
    document.querySelector("#page-title").textContent = tabs[index].textContent.trim();
}
tabs.forEach((tab,i) => tab.onclick = () => openFile(i));
editor.oninput = () => {
    files[current] = editor.value;
    document.querySelector("output").textContent = "編集中 · UTF-8";
};
document.querySelector("[data-reset]").onclick = () => {
    files[current] = initial[current];
    openFile(current);
    render();
};
document.querySelector("[data-run]").onclick = () => {
    render();
    preview.scrollIntoView({block: "nearest"});
};
openFile(0);
render();
