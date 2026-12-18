const form = document.querySelector("#preferences");
const status = form.querySelector("output");
form.oninput = () => status.textContent = "未保存の変更があります";
form.onreset = () => status.textContent = "変更を破棄しました";
form.onsubmit = event => {
    event.preventDefault();
    for (const field of form.querySelectorAll("input")) {
        if (field.type === "checkbox") field.defaultChecked = field.checked;
        else field.defaultValue = field.value;
    }
    for (const option of form.querySelectorAll("option")) option.defaultSelected = option.selected;
    status.textContent = "この画面に反映しました";
};
