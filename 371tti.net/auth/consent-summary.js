(() => {
  const form = document.querySelector("form.auth-consent-main");
  const summary = document.querySelector("[data-consent-summary]");
  if (!form || !summary) return;

  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  const claimRows = (group) =>
    Array.from(group.querySelectorAll('input[type="checkbox"][data-consent-item-toggle][name="consent_claims"]:checked'));

  const claimToggles = (group) =>
    Array.from(group.querySelectorAll('input[type="checkbox"][data-consent-item-toggle][name="consent_claims"]'));

  const parentEnableClaimToggles = (group) => {
    const claims = claimToggles(group);
    return group.dataset.consentScope === "profile"
      ? claims.filter((toggle) => toggle.hasAttribute("data-consent-parent-item-toggle"))
      : claims;
  };

  const categoryState = (group) => {
    const parent = group.querySelector("[data-consent-parent]");
    const claims = claimToggles(group);
    if (!parent) return;
    parent.checked = claims.some((toggle) => toggle.checked);
    parent.indeterminate = false;
    parent.setAttribute("aria-checked", String(parent.checked));
  };

  const syncDisclosure = (details) => {
    const visible = details.querySelector(":scope > summary [data-consent-state-toggle]");
    const hidden = details.querySelector(":scope > input[type=hidden][data-consent-hidden]");
    const summaryRow = details.querySelector(":scope > summary");
    let overrideBadge = details.querySelector(":scope > summary [data-consent-override-badge]");
    if (!overrideBadge && summaryRow) {
      overrideBadge = element("span", "ui-badge ui-state--neutral", "Override");
      overrideBadge.dataset.consentOverrideBadge = "";
      overrideBadge.hidden = true;
      const switchLabel = summaryRow.querySelector(":scope > label");
      summaryRow.insertBefore(overrideBadge, switchLabel || null);
    }
    const inherit = details.querySelector(":scope > input[data-consent-profile-inherit]");
    if (overrideBadge) overrideBadge.hidden = !details.open;
    if (inherit) inherit.disabled = details.open;
    details.querySelectorAll("[data-consent-profile-input]").forEach((input) => {
      input.disabled = !details.open;
    });
    if (!visible || !hidden) return;

    if (details.open) {
      visible.checked = true;
      visible.disabled = true;
      hidden.disabled = false;
    } else {
      visible.disabled = false;
      hidden.disabled = true;
    }
  };

  const render = () => {
    const content = document.createDocumentFragment();
    const groups = element("ul", "layout-stack gap-half");
    const existingImages = new Map(
      Array.from(summary.querySelectorAll("img.auth-consent-picture-preview"))
        .map((image) => [image.dataset.previewSource, image]),
    );

    form.querySelectorAll("[data-consent-scope]").forEach((group) => {
      const title = group.querySelector(":scope > details > summary .auth-consent-copy strong")?.textContent.trim()
        || group.querySelector(":scope > .auth-consent-claim strong")?.textContent.trim();
      if (!title) return;
      const selected = claimRows(group);
      const selectedScope = group.querySelector('input[name="scopes"]:checked');
      if (!selected.length && !selectedScope) return;

      const item = element("li");
      const body = element("div");
      body.append(element("strong", "", title));
      if (selected.length) {
        const list = element("ul", "auth-consent-summary-values");
        selected.forEach((toggle) => {
          const claim = toggle.value;
          const details = toggle.closest("details.auth-consent-claim-item");
          const row = toggle.closest(".auth-consent-claim");
          const label = row?.querySelector("strong")?.textContent.trim()
            || details?.querySelector(":scope > summary strong")?.textContent.trim();
          if (!label) return;

          const item = element("li");
          item.append(element("strong", "", label));
          if (claim === "picture") {
            const imageUrl = details?.open
              ? details.dataset.consentPictureAppUrl
              : details?.dataset.consentPictureAccountUrl;
            if (!imageUrl) return;
            const image = existingImages.get(imageUrl) || document.createElement("img");
            existingImages.delete(imageUrl);
            image.className = "auth-consent-picture-preview";
            if (image.dataset.previewSource !== imageUrl) {
              image.src = imageUrl;
              image.dataset.previewSource = imageUrl;
            }
            image.alt = label;
            image.loading = "lazy";
            item.append(image);
            list.append(item);
            return;
          }

          if (claim === "address") {
            const fields = Array.from(details?.querySelectorAll('[data-consent-profile-field^="address."]') || [])
              .map((input) => ({
                label: input.closest("label")?.querySelector("span")?.textContent.trim(),
                value: details.open ? input.value : input.dataset.consentAccountValue,
              }))
              .filter((field) => field.label && field.value?.trim());
            if (!fields.length) return;
            const values = element("dl", "auth-consent-summary-address");
            fields.forEach((field) => {
              values.append(element("dt", "", field.label));
              values.append(element("dd", "", field.value.trim()));
            });
            item.append(values);
            list.append(item);
            return;
          }

          const editor = details?.querySelector(`[data-consent-profile-field="${CSS.escape(claim)}"]`);
          const value = details
            ? (details.open ? editor?.value : editor?.dataset.consentAccountValue)
            : row?.dataset.consentAccountValue;
          if (value === undefined || value === null || !String(value).trim()) return;
          const displayValue = String(value).trim();
          if (["email_verified", "phone_number_verified"].includes(claim)
            && /^(true|false)$/i.test(displayValue)) {
            const verified = displayValue.toLowerCase() === "true";
            item.append(element(
              "span",
              `ui-badge ${verified ? "ui-state--success" : "ui-state--warning"}`,
              verified ? "Verified" : "Not verified",
            ));
            list.append(item);
            return;
          }
          if (claim === "updated_at" && /^\d{9,13}$/.test(displayValue)) {
            const timestamp = Number(displayValue);
            const date = new Date(timestamp < 1e12 ? timestamp * 1000 : timestamp);
            if (!Number.isNaN(date.valueOf())) {
              const formatted = new Intl.DateTimeFormat(document.documentElement.lang || undefined, {
                dateStyle: "medium",
              }).format(date);
              const time = element("time", "", formatted);
              time.dateTime = date.toISOString();
              item.append(time);
              list.append(item);
              return;
            }
          }
          item.append(element("span", "", displayValue));
          list.append(item);
        });
        if (list.childElementCount) body.append(list);
        else body.append(element("p", "", "No values are set for the selected details."));
      } else if (claimToggles(group).length) {
        body.append(element("p", "", "None"));
      } else {
        body.append(element("p", "", "Access enabled"));
      }
      item.append(body);
      groups.append(item);
    });

    if (!groups.childElementCount) groups.append(element("li", "", "Sign-in only"));
    content.append(groups);

    summary.replaceChildren(content);
  };

  form.querySelectorAll("details.auth-consent-claim-item[data-consent-disclosure]").forEach((details) => {
    const visible = details.querySelector(":scope > summary [data-consent-state-toggle]");
    visible?.addEventListener("click", (event) => event.stopPropagation());
    visible?.closest("label")?.addEventListener("click", (event) => event.stopPropagation());
    details.addEventListener("toggle", () => {
      syncDisclosure(details);
      categoryState(details.closest("[data-consent-scope]"));
      render();
    });
    syncDisclosure(details);
  });

  form.querySelectorAll("[data-consent-scope]").forEach((group) => {
    const parent = group.querySelector("[data-consent-parent]");
    if (!parent) return;
    const claims = claimToggles(group);
    const enableClaims = parentEnableClaimToggles(group);
    parent.addEventListener("click", (event) => event.stopPropagation());
    parent.addEventListener("change", () => {
      if (parent.checked) {
        enableClaims.forEach((toggle) => {
          toggle.checked = true;
        });
      } else {
        claims.forEach((toggle) => {
          const details = toggle.closest("details.auth-consent-claim-item");
          if (details) {
            details.open = false;
            syncDisclosure(details);
          }
          toggle.checked = false;
        });
      }
      categoryState(group);
      render();
    });
    parent.closest("label")?.addEventListener("click", (event) => event.stopPropagation());
    claims.forEach((toggle) => toggle.addEventListener("change", () => {
      categoryState(group);
      render();
    }));
    categoryState(group);
  });

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  render();
})();
