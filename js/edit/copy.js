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
