(function () {
  "use strict";

  document.querySelectorAll("[data-avatar-cropper]").forEach(function (root) {
    const input = root.querySelector("[data-avatar-input]");
    const crop = root.querySelector("[data-avatar-crop]");
    const viewport = root.querySelector("[data-avatar-viewport]");
    const preview = root.querySelector("[data-avatar-image]");
    const zoomInput = root.querySelector("[data-avatar-zoom]");
    const applyButton = root.querySelector("[data-avatar-apply]");
    const status = root.querySelector("[data-avatar-status]");
    if (!input || !crop || !viewport || !preview || !zoomInput || !applyButton) return;

    const form = input.form;
    const submitButton = Array.from(document.querySelectorAll("[data-avatar-submit]"))
      .find(function (button) { return button.form === form; });
    const state = {
      sourceFile: null,
      sourceUrl: null,
      sourceImage: null,
      width: 0,
      height: 0,
      scale: 1,
      zoom: 1,
      x: 0,
      y: 0,
      pointer: null,
      prepared: false
    };

    function setStatus(message) {
      if (status) status.textContent = message;
    }

    function syncZoomProgress() {
      const minimum = Number(zoomInput.min);
      const maximum = Number(zoomInput.max);
      const value = Number(zoomInput.value);
      const progress = maximum > minimum
        ? Math.max(0, Math.min(100, ((value - minimum) / (maximum - minimum)) * 100))
        : 0;
      zoomInput.style.setProperty("--range-progress", progress + "%");
    }

    syncZoomProgress();

    function clampPosition(box) {
      const renderedWidth = state.width * state.scale;
      const renderedHeight = state.height * state.scale;
      state.x = Math.max(box - renderedWidth, Math.min(0, state.x));
      state.y = Math.max(box - renderedHeight, Math.min(0, state.y));
    }

    function sourceCrop(box) {
      const side = box / state.scale;
      return {
        x: Math.max(0, Math.min(state.width - side, -state.x / state.scale)),
        y: Math.max(0, Math.min(state.height - side, -state.y / state.scale)),
        side: side
      };
    }

    function drawPreview() {
      const box = viewport.clientWidth;
      if (!box || !state.sourceImage || !state.width || !state.height) return false;
      const context = preview.getContext("2d");
      if (!context) return false;
      const source = sourceCrop(box);
      preview.width = box;
      preview.height = box;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(state.sourceImage, source.x, source.y, source.side, source.side, 0, 0, box, box);
      return true;
    }

    function renderImage(preserveCenter) {
      const box = viewport.clientWidth;
      if (!box || !state.width || !state.height) return;
      const centerX = (box / 2 - state.x) / state.scale;
      const centerY = (box / 2 - state.y) / state.scale;
      state.scale = Math.max(box / state.width, box / state.height) * state.zoom;
      if (preserveCenter) {
        state.x = box / 2 - centerX * state.scale;
        state.y = box / 2 - centerY * state.scale;
      } else {
        state.x = (box - state.width * state.scale) / 2;
        state.y = (box - state.height * state.scale) / 2;
      }
      clampPosition(box);
      drawPreview();
    }

    function requireApply() {
      state.prepared = false;
      if (submitButton) submitButton.disabled = true;
      setStatus("Apply the crop before uploading.");
    }

    input.addEventListener("change", function () {
      const file = input.files && input.files[0];
      state.sourceFile = file || null;
      state.sourceImage = null;
      state.width = 0;
      state.height = 0;
      state.x = 0;
      state.y = 0;
      state.prepared = false;
      if (submitButton) submitButton.disabled = !file;
      crop.hidden = !file;
      if (!file) return;

      if (file.type && !["image/jpeg", "image/png"].includes(file.type)) {
        setStatus("Choose a PNG or JPEG image.");
        return;
      }
      if (state.sourceUrl) URL.revokeObjectURL(state.sourceUrl);
      state.sourceUrl = URL.createObjectURL(file);
      state.zoom = 1;
      zoomInput.value = "1";
      syncZoomProgress();
      setStatus("Drag to position the image, adjust zoom, then apply the crop.");
      const sourceImage = new Image();
      state.sourceImage = sourceImage;
      sourceImage.onload = function () {
        state.width = sourceImage.naturalWidth;
        state.height = sourceImage.naturalHeight;
        if (!state.width || !state.height || state.width > 4096 || state.height > 4096) {
          setStatus("Choose an image no larger than 4096 by 4096 pixels.");
          return;
        }
        state.zoom = 1;
        renderImage(false);
      };
      sourceImage.onerror = function () {
        setStatus("This image could not be opened. Choose another PNG or JPEG.");
      };
      sourceImage.src = state.sourceUrl;
    });

    if (form) {
      form.addEventListener("submit", function (event) {
        if (input.files && input.files.length && !state.prepared) {
          event.preventDefault();
          setStatus("Apply the crop before uploading.");
          applyButton.focus();
        }
      });
    }

    zoomInput.addEventListener("input", function () {
      syncZoomProgress();
      state.zoom = Number(zoomInput.value) || 1;
      renderImage(true);
      requireApply();
    });

    viewport.addEventListener("pointerdown", function (event) {
      if (!state.width) return;
      event.preventDefault();
      state.pointer = { x: event.clientX, y: event.clientY };
      viewport.setPointerCapture(event.pointerId);
    });

    viewport.addEventListener("pointermove", function (event) {
      if (!state.pointer) return;
      const deltaX = event.clientX - state.pointer.x;
      const deltaY = event.clientY - state.pointer.y;
      state.pointer = { x: event.clientX, y: event.clientY };
      state.x += deltaX;
      state.y += deltaY;
      clampPosition(viewport.clientWidth);
      drawPreview();
      if (deltaX || deltaY) requireApply();
    });

    function stopDragging() {
      state.pointer = null;
    }
    viewport.addEventListener("pointerup", stopDragging);
    viewport.addEventListener("pointercancel", stopDragging);
    viewport.addEventListener("lostpointercapture", stopDragging);

    viewport.addEventListener("keydown", function (event) {
      const step = event.shiftKey ? 30 : 10;
      if (event.key === "ArrowLeft") state.x -= step;
      else if (event.key === "ArrowRight") state.x += step;
      else if (event.key === "ArrowUp") state.y -= step;
      else if (event.key === "ArrowDown") state.y += step;
      else return;
      event.preventDefault();
      clampPosition(viewport.clientWidth);
      drawPreview();
      requireApply();
    });

    window.addEventListener("resize", function () {
      if (state.width && !crop.hidden) renderImage(true);
    });

    applyButton.addEventListener("click", function () {
      if (!state.sourceFile || !state.width || !window.DataTransfer || !window.File) {
        state.prepared = true;
        setStatus("This browser cannot crop images. The original picture will be uploaded.");
        if (submitButton) submitButton.disabled = false;
        return;
      }
      applyButton.disabled = true;
      const sourceFile = state.sourceFile;
      const sourceImage = state.sourceImage;
      const box = viewport.clientWidth;
      const source = sourceCrop(box);
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const context = canvas.getContext("2d");
      if (!context) {
        applyButton.disabled = false;
        setStatus("The crop could not be created in this browser.");
        return;
      }
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(sourceImage, source.x, source.y, source.side, source.side, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(function (blob) {
        applyButton.disabled = false;
        if (state.sourceFile !== sourceFile) return;
        if (!blob) {
          setStatus("The crop could not be created. Try another image.");
          return;
        }
        try {
          const baseName = sourceFile.name.replace(/\.[^.]+$/, "") || "profile-picture";
          const croppedFile = new File([blob], baseName + ".jpg", {
            type: "image/jpeg",
            lastModified: Date.now()
          });
          const transfer = new DataTransfer();
          transfer.items.add(croppedFile);
          input.files = transfer.files;
          state.prepared = true;
          if (submitButton) submitButton.disabled = false;
          setStatus("Crop applied. Upload to save this picture.");
        } catch (_) {
          setStatus("The crop could not be attached to the upload. Try another browser.");
        }
      }, "image/jpeg", 0.9);
    });
  });
})();
