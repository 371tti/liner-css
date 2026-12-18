const items = [...document.querySelectorAll(".ui-product")];
const inputs = [...document.querySelectorAll("#cart input")];
const review = document.querySelector("[data-review]");
const yen = amount => "¥" + amount.toLocaleString("ja-JP");

function calculate() {
    let count = 0, total = 0;
    const summary = [];
    inputs.forEach((input, i) => {
        const qty = Math.min(99, Math.max(0, Math.floor(Number(input.value))));
        if (input.value) input.value = qty;
        count += qty;
        total += qty * Number(items[i].dataset.price);
        if (qty) summary.push(items[i].querySelector("h2").textContent + " × " + qty);
    });
    document.querySelector("[data-count]").textContent = count;
    document.querySelector("[data-total]").textContent = yen(total);
    document.querySelector("[data-shipping]").textContent = total >= 10000 ?
        "送料無料" : "あと " + yen(10000 - total) + " で送料無料";
    document.querySelector("dialog p").textContent = summary.join("\n") + "\n小計　" + yen(total);
    review.disabled = count === 0;
}
for (const item of items) {
    const button = item.querySelector("button");
    button.onclick = () => {
        const input = inputs[button.dataset.add];
        input.stepUp();
        calculate();
        button.textContent = "追加済み × " + input.value;
        setTimeout(() => button.textContent = "カートに追加", 1200);
    };
}
const filters = document.querySelectorAll("[data-filter]");
filters.forEach(button => button.onclick = () => {
    filters.forEach(f => f.setAttribute("aria-pressed", f === button));
    items.forEach(item => item.hidden = !!button.dataset.filter && item.dataset.kind !== button.dataset.filter);
});
document.querySelector("select").onchange = event => {
    const order = [0, 1, -1][event.target.selectedIndex];
    const sorted = [...items].sort((a,b) => order * (a.dataset.price - b.dataset.price));
    items[0].parentElement.append(...sorted);
};
inputs.forEach(input => input.oninput = calculate);
review.onclick = () => document.querySelector("dialog").showModal();
calculate();
