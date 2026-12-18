const form = document.querySelector("#search");
const [route, date, people] = form.elements;
const review = document.querySelector("[data-review]");
function updateTrip() {
    const selection = document.querySelector("input:checked");
    const ticket = selection.closest("label");
    const cost = Number(selection.value) * (people.selectedIndex + 1);
    const summary = {
        route: route.value,
        date: date.value.replaceAll("-", "/") + " · " + people.value,
        time: ticket.querySelector("strong").textContent,
        seat: ticket.querySelector("b").textContent + " · " + ticket.querySelector("small").textContent.split(" · ")[0],
        cost: "¥" + cost.toLocaleString("ja-JP")
    };
    for (const [key, value] of Object.entries(summary)) {
        document.querySelector("#summary [data-" + key + "]").textContent = value;
    }
    document.querySelector("dialog p").textContent = Object.values(summary).join("\n");
    review.disabled = !date.validity.valid;
}
document.addEventListener("input", updateTrip);
form.onsubmit = event => event.preventDefault();
review.onclick = () => document.querySelector("dialog").showModal();
updateTrip();
