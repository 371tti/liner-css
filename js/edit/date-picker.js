(() => {
    const fields = {
        date: ["日付", "YYYY-MM-DD", "今日"],
        "datetime-local": ["日時", "YYYY-MM-DD HH:mm", "今日"],
        time: ["時刻", "HH:mm", "現在"],
        month: ["月", "YYYY-MM", "今月"],
        week: ["週", "YYYY-Www", "今週"]
    };
    // Use UTC fields for wall-clock arithmetic. No time zone conversion on form values.
    const day = 86400000;
    const minute = 60000;
    const hour = 60 * minute;
    const pad = n => String(n).padStart(2, "0");
    const date = (y, m, d) => new Date(new Date(0).setUTCFullYear(y, m, d));
    const midnight = d => Math.floor(+d / day) * day;
    const monday = d => new Date(midnight(d) - (d.getUTCDay() + 6) % 7 * day);
    const weekdays = [..."日月火水木金土"];
    const caption = d => `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${weekdays[d.getUTCDay()]}）`;
    const monthIndex = d => (d.getUTCFullYear() - 1970) * 12 + d.getUTCMonth();

    function openPicker(input) {
        const type = input.type;
        const [name, pattern, todayLabel] = fields[type];
        const time = type === "time";
        const combined = type === "datetime-local";
        const months = type === "month";
        const weeks = type === "week";
        const now = new Date();
        const today = date(now.getFullYear(), now.getMonth(), now.getDate());
        const currentTime = now.getHours() * hour + now.getMinutes() * minute;
        const probe = input.cloneNode();

        // The native control owns parsing, ISO week numbering, and final validation.
        function read(value) {
            probe.value = value;
            if (!probe.value) return null;
            return combined ? new Date(probe.valueAsNumber) : probe.valueAsDate;
        }
        function write(value) {
            if (!value) return "";
            if (combined) probe.valueAsNumber = +value;
            else probe.valueAsDate = value;
            return probe.value;
        }
        const min = read(input.min) ?? (time ? new Date(0) : date(1, 0, 1));
        const max = read(input.max) ?? new Date((time ? day : +date(10000, 0, 1)) - 1);
        const clamp = value => new Date(Math.min(+max, Math.max(+min, +value)));
        const secondsPerStep = Number(input.step);
        const step = input.step === "any" ? 1 : Math.max(1, Math.round((secondsPerStep > 0 ? secondsPerStep : 60) * 1000));
        const base = +(read(input.min) ?? read(input.defaultValue) ?? 0);

        // Find the nearest allowed time within a day, hour, minute or second.
        function allowedTime(start, span, preferred) {
            const ranges = min > max && time ? [[0, +max], [+min, day - 1]] : [[+min, +max]];
            let best = null;
            for (const [low, high] of ranges) {
                const first = Math.ceil((Math.max(start, low) - base) / step);
                const last = Math.floor((Math.min(start + span - 1, high) - base) / step);
                if (first > last) continue;
                const value = base + step * Math.max(first, Math.min(last, Math.round((preferred - base) / step)));
                if (!best || Math.abs(value - preferred) < Math.abs(+best - preferred)) best = new Date(value);
            }
            return best;
        }

        function candidate(d) {
            if (combined) return allowedTime(midnight(d), day, midnight(d) + clockTime);
            if (weeks) d = monday(d);
            if (months) d = date(d.getUTCFullYear(), d.getUTCMonth(), 1);
            return write(d) && probe.validity.valid ? d : null;
        }

        const initial = read(input.value);
        let clockTime = initial ? +initial - midnight(initial) : currentTime;
        let cursor = time ? new Date(0) : clamp(initial ?? today);
        let selected = time ? allowedTime(0, day, clockTime) : candidate(cursor);
        let mode = time ? "clock" : "days";
        let unit = hour;
        const showSeconds = clockTime % minute || base % minute || (input.step !== "any" && step % minute);
        const units = showSeconds ? [hour, minute, 1000] : [hour, minute];
        const format = (time || combined) && showSeconds ? pattern + ":ss" : pattern;
        const mask = (time || combined) && (clockTime % 1000 || base % 1000 || step % 1000)
            ? pattern + ":ss.fff" : format;
        const labels = ["時", "分", "秒"];
        const dialog = document.createElement("dialog");
        dialog.className = "date-picker";
        dialog.dataset.type = type;
        dialog.closedBy = "any";
        dialog.ariaLabel = name + "を選択";
        dialog.innerHTML = `
            <div class="date-head">
                <small>${name}を選択</small>
                <button type="button" class="date-edit"></button>
                <strong aria-live="polite"></strong>
            </div>
            <div class="date-calendar">
                <div class="date-nav">
                    <div class="date-period" aria-live="polite">
                        <button type="button" class="date-year"></button>
                        <button type="button" class="date-month"></button>
                    </div>
                    <button type="button" class="date-prev"></button>
                    <button type="button" class="date-next"></button>
                </div>
                <div class="date-week" aria-hidden="true"></div>
                <div class="date-grid" role="group"></div>
            </div>
            <div class="time-picker" hidden>
                <div class="time-fields">${units.map((_, i) => `<button type="button" aria-label="${labels[i]}"></button>`).join("<span>:</span>")}</div>
                <div class="time-face" role="slider" tabindex="0" aria-valuemin="0">
                    <div class="time-hand"></div>
                    <div class="time-marks" aria-hidden="true"></div>
                    <div class="time-marks" aria-hidden="true"></div>
                </div>
            </div>
            <label hidden><span>${name}</span><input type="text" inputmode="numeric" placeholder="${format}" autocomplete="off">
                <small aria-live="polite"></small></label>
            <div class="date-actions">
                <button type="button" class="date-today"></button>
                <button type="button" class="date-cancel">キャンセル</button>
                <button type="button" class="date-ok"></button>
            </div>`;
        const find = selector => dialog.querySelector(selector);
        const calendar = find(".date-calendar");
        const grid = find(".date-grid");
        const yearButton = find(".date-year");
        const monthButton = find(".date-month");
        monthButton.hidden = months;
        const previous = find(".date-prev");
        const next = find(".date-next");
        const edit = find(".date-edit");
        const text = find("input");
        const ok = find(".date-ok");
        const quick = find(".date-today");
        const headline = find("strong");
        const face = find(".time-face");
        const faces = dialog.querySelectorAll(".time-marks");
        const digits = dialog.querySelectorAll(".time-fields button");
        const week = find(".date-week");
        week.classList.toggle("date-weeks", weeks);
        for (const title of weeks ? [..."週月火水木金土日"] : weekdays) {
            const span = document.createElement("span");
            span.textContent = title;
            week.append(span);
        }

        function choose(value, clear = false) {
            selected = value;
            if (value) clockTime = +value - midnight(value);
            const string = write(value);
            ok.disabled = !clear && (!value || !probe.validity.valid);
            headline.hidden = mode === "clock" && time;
            if (!value) headline.textContent = "未選択";
            else if (time) headline.textContent = string;
            else if (months) headline.textContent = `${value.getUTCFullYear()}年${value.getUTCMonth() + 1}月`;
            else if (weeks) {
                const end = new Date(+value + 6 * day);
                headline.textContent = `${string.slice(0, 4)}年 第${string.slice(-2)}週`;
                headline.append(document.createElement("br"), `${value.getUTCMonth() + 1}/${value.getUTCDate()} – ${end.getUTCMonth() + 1}/${end.getUTCDate()}`);
            } else headline.textContent = value.getUTCFullYear() + "年" + caption(value) +
                (combined && mode !== "clock" ? " " + string.slice(11, 16) : "");
        }

        function draw(focus = true) {
            const years = mode === "years";
            const monthGrid = mode === "months" || months;
            const year = cursor.getUTCFullYear();
            const month = cursor.getUTCMonth();
            const first = date(year, monthGrid ? 0 : month, 1);
            const last = monthGrid ? date(year + 1, 0, 0) : date(year, month + 1, 0);
            yearButton.textContent = year + "年";
            monthButton.textContent = month + 1 + "月";
            yearButton.setAttribute("aria-expanded", years);
            monthButton.setAttribute("aria-expanded", mode === "months");
            previous.hidden = next.hidden = years;
            edit.textContent = years && selected ? "年を入力" : "数字入力";
            const interval = monthGrid ? "年" : "月";
            previous.ariaLabel = "前の" + interval;
            next.ariaLabel = "次の" + interval;
            previous.disabled = first <= min;
            next.disabled = +last + day > max;
            week.hidden = years || monthGrid;
            grid.classList.toggle("date-periods", years || monthGrid);
            grid.classList.toggle("date-years", years);
            grid.classList.toggle("date-weeks", weeks && !week.hidden);
            grid.ariaLabel = years ? "年を選択" : monthGrid ? year + "年の月を選択" : year + "年" + (month + 1) + "月";
            grid.onscroll = null;
            grid.onkeydown = navigate;
            grid.replaceChildren();
            let active;
            function cell(label, value, current, pressed, present, action) {
                const button = document.createElement("button");
                button.type = "button";
                button.tabIndex = -1;
                button.textContent = label;
                button.disabled = !value;
                button.setAttribute("aria-pressed", pressed);
                if (present) button.setAttribute("aria-current", "date");
                if (value && (current || !active)) active = { button, value };
                button.onclick = action;
                grid.append(button);
                return button;
            }
            function pick(value) {
                // A week can begin in the previous month. Keep the visible month in place.
                cursor = weeks && value < first ? first : value;
                choose(value);
                draw();
            }
            if (years) {
                // Keep the full scroll range, mounting only the rows around the viewport.
                const low = min.getUTCFullYear();
                const high = max.getUTCFullYear();
                const row = y => Math.floor((y - low) / 3);
                const cells = new Map();
                let focused = year;
                grid.style.setProperty("--year-rows", row(high) + 1);
                const rowHeight = () => grid.scrollHeight / (row(high) + 1);
                function renderYears() {
                    const top = Math.floor(grid.scrollTop / rowHeight());
                    const start = Math.max(low, low + (top - 5) * 3);
                    const end = Math.min(high, low + (top + 11) * 3 - 1);
                    for (const [y, button] of cells) {
                        if ((y < start || y > end) && y !== focused) {
                            button.remove();
                            cells.delete(y);
                        }
                    }
                    for (let y = start; y <= end; y++) {
                        if (cells.has(y)) continue;
                        const button = cell(y + "年", y, y === year, y === year, y === today.getUTCFullYear(),
                            () => selectPeriod((y - year) * 12));
                        button.style.gridArea = `${row(y) + 1} / ${(y - low) % 3 + 1}`;
                        cells.set(y, button);
                    }
                }
                grid.scrollTop = (row(year) - 2) * rowHeight();
                renderYears();
                grid.onscroll = renderYears;
                grid.onkeydown = event => {
                    const target = {
                        ArrowLeft: focused - 1, ArrowRight: focused + 1, ArrowUp: focused - 3, ArrowDown: focused + 3,
                        PageUp: focused - 15, PageDown: focused + 15, Home: low, End: high
                    }[event.key];
                    if (target === undefined) return;
                    event.preventDefault();
                    cells.get(focused).tabIndex = -1;
                    focused = Math.max(low, Math.min(high, target));
                    if (!cells.has(focused)) {
                        grid.scrollTop = (row(focused) - 2) * rowHeight();
                        renderYears();
                    }
                    const button = cells.get(focused);
                    button.tabIndex = 0;
                    button.focus();
                };
            } else if (monthGrid) {
                for (let m = 0; m < 12; m++) {
                    const d = date(year, m, 1);
                    const valid = months ? candidate(d) : d <= max && date(year, m + 1, 1) > min;
                    cell(m + 1 + "月", valid && d, m === month, months ? +d === selected?.getTime() : m === month,
                        monthIndex(d) === monthIndex(today), () => months ? pick(d) : selectPeriod(m - month));
                }
            } else if (weeks) {
                for (let d = monday(first); d <= last; d = new Date(+d + 7 * day)) {
                    const number = write(d).slice(-2);
                    const row = cell("", candidate(d), +d === +monday(cursor), +d === selected?.getTime(),
                        +d === +monday(today), () => pick(d));
                    row.dataset.start = +d;
                    row.ariaLabel = `${write(d).slice(0, 4)}年第${number}週、${caption(d)}から`;
                    const index = document.createElement("small");
                    index.textContent = number;
                    row.append(index);
                    for (let i = 0; i < 7; i++) {
                        const current = new Date(+d + i * day);
                        const span = document.createElement("span");
                        span.textContent = current.getUTCDate();
                        if (current.getUTCMonth() !== month) span.className = "outside-month";
                        row.append(span);
                    }
                }
            } else {
                for (let i = 1; i <= last.getUTCDate(); i++) {
                    const d = date(year, month, i);
                    const value = candidate(d);
                    const button = cell(i, value, i === cursor.getUTCDate(), !!selected && +d === midnight(selected),
                        +d === +today, () => pick(value));
                    button.ariaLabel = year + "年" + caption(d);
                    if (i === 1) button.style.gridColumnStart = first.getUTCDay() + 1;
                }
            }
            if (active) {
                active.button.tabIndex = 0;
                if (!years && !weeks && mode !== "months") cursor = active.value;
            }
            if (focus || document.activeElement === document.body) (active?.button ?? yearButton).focus();
        }

        function shiftMonth(delta) {
            const y = cursor.getUTCFullYear();
            const m = cursor.getUTCMonth() + delta;
            cursor = clamp(date(y, m, Math.min(cursor.getUTCDate(), date(y, m + 1, 0).getUTCDate())));
        }
        function move(delta, view = mode, focus = true) {
            shiftMonth(delta);
            mode = view;
            draw(focus);
        }
        function selectPeriod(delta) {
            shiftMonth(delta);
            mode = "days";
            choose(candidate(cursor));
            draw();
        }
        let lastWheel;
        function wheelStep(event, target) {
            const { deltaMode, deltaX, deltaY, timeStamp } = event;
            if (event.ctrlKey || event.shiftKey || Math.abs(deltaY) <= Math.abs(deltaX)) return;
            event.preventDefault();

            const direction = Math.sign(deltaY);
            if (lastWheel?.target === target && lastWheel.direction === direction) {
                const gap = timeStamp - lastWheel.time;
                lastWheel.time = timeStamp;
                lastWheel.distance += Math.abs(deltaY);
                // Separate wheel ticks respond immediately. Pace dense bursts and trackpad motion.
                if (gap < 35 && timeStamp - lastWheel.stepTime < 80) return;
                if (gap < 80 && deltaMode === WheelEvent.DOM_DELTA_PIXEL && lastWheel.distance < 32) return;
            }
            lastWheel = { target, direction, time: timeStamp, stepTime: timeStamp, distance: 0 };
            return direction;
        }

        const pageSize = () => mode === "months" || months ? 12 : 1;
        yearButton.onclick = () => move(0, mode === "years" ? "days" : "years");
        monthButton.onclick = () => move(0, mode === "months" ? "days" : "months");
        previous.onclick = () => move(-pageSize(), mode, false);
        next.onclick = () => move(pageSize(), mode, false);
        calendar.onwheel = event => {
            if (mode === "years") return; // The year list scrolls natively.
            const direction = wheelStep(event, mode);
            if (direction) (direction < 0 ? previous : next).click();
        };
        function navigate(event) {
            const monthGrid = mode === "months" || months;
            const row = monthGrid ? 3 : weeks ? 1 : 7;
            const column = monthGrid ? cursor.getUTCMonth() % 3 : cursor.getUTCDay();
            const offset = {
                ArrowLeft: -1, ArrowRight: 1, ArrowUp: -row, ArrowDown: row,
                Home: -column, End: row - 1 - column
            }[event.key];
            if (event.key === "PageUp" || event.key === "PageDown") {
                event.preventDefault();
                move((event.shiftKey ? 12 : pageSize()) * (event.key === "PageUp" ? -1 : 1));
            } else if (offset !== undefined) {
                event.preventDefault();
                if (mode === "months") return move(offset);
                if (weeks && ["Home", "End"].includes(event.key)) {
                    const cells = grid.querySelectorAll("button:enabled");
                    cells[event.key === "Home" ? 0 : cells.length - 1].focus();
                    return;
                }
                const current = weeks ? new Date(Number(event.target.dataset.start)) : cursor;
                const nextDate = months ? date(current.getUTCFullYear(), current.getUTCMonth() + offset, 1)
                    : new Date(midnight(current) + offset * day * (weeks ? 7 : 1));
                if (nextDate < midnight(min) || nextDate > max) return;
                if (!candidate(nextDate)) {
                    write(nextDate);
                    if (!probe.validity.stepMismatch) return;
                    if (offset > 0) probe.stepUp();
                    else probe.stepDown();
                    cursor = read(probe.value);
                } else cursor = nextDate;
                draw();
            }
        }

        function clockValue(n) {
            const baseTime = combined ? midnight(cursor) : 0;
            const start = baseTime + Math.floor(clockTime / (unit * 60)) * unit * 60 + n * unit;
            return allowedTime(start, unit, start + clockTime % unit);
        }
        let handAngle = 0;
        function rotateHand(angle) {
            // Take the short path when the hand crosses 12 o'clock.
            handAngle = angle + 360 * Math.round((handAngle - angle) / 360);
            face.style.setProperty("--angle", handAngle + "deg");
        }
        function drawClock() {
            const hours = unit === hour;
            const count = hours ? 24 : 60;
            const current = Math.floor(clockTime / unit) % count;
            const index = units.indexOf(unit);
            units.forEach((size, i) => {
                const button = digits[i];
                button.textContent = pad(Math.floor(clockTime / size) % (i ? 60 : 24));
                button.setAttribute("aria-pressed", i === index);
                button.ariaLabel = button.textContent + labels[i];
            });
            face.ariaLabel = labels[index];
            face.setAttribute("aria-valuemax", count - 1);
            face.setAttribute("aria-valuenow", current);
            face.setAttribute("aria-valuetext", current + labels[index]);
            rotateHand(current * (hours ? 30 : 6));
            face.classList.toggle("time-inner", hours && (current === 0 || current > 12));
            const marks = faces[hours ? 0 : 1];
            if (!marks.classList.contains("active")) {
                for (const layer of faces) layer.classList.toggle("active", layer === marks);
                marks.replaceChildren();
                for (let n = 0; n < count; n += hours ? 1 : 5) {
                    const mark = document.createElement("span");
                    mark.textContent = n === 0 ? "00" : n;
                    mark.style.setProperty("--position", n * (hours ? 30 : 6) + "deg");
                    if (hours && (n === 0 || n > 12)) mark.className = "time-inner";
                    if (!clockValue(n)) mark.classList.add("time-unavailable");
                    marks.append(mark);
                }
            }
            for (const mark of marks.children) {
                const distance = Math.abs(+mark.textContent - current);
                mark.classList.toggle("time-active", !distance || (!hours && (distance === 1 || distance === 59)));
            }
        }
        let advance;
        function setUnit(size) {
            for (const layer of faces) layer.classList.remove("active");
            unit = size;
        }
        function focusUnit(size) {
            advance = null;
            lastWheel = null;
            setUnit(size);
            drawClock();
            face.focus();
        }

        function point(event, dragging = false) {
            const box = face.getBoundingClientRect();
            const x = (event.clientX - box.left) / box.width - .5;
            const y = (event.clientY - box.top) / box.height - .5;
            const r = Math.hypot(x, y);
            const turn = Math.atan2(x, -y) / (2 * Math.PI) + 1;
            let n = Math.round(turn * 60) % 60;
            if (unit === hour) {
                const position = Math.round(turn * 12) % 12 || 12;
                n = r < .32 ? (position + 12) % 24 : position;
            }
            const value = r >= .1 && clockValue(n);
            const changed = value && +value !== selected?.getTime();
            if (changed) choose(value);
            if (changed || !dragging) drawClock();
            if (dragging && r >= .1) rotateHand(turn * 360);
            return !!value;
        }
        let origin;
        face.onpointerdown = event => {
            if (event.button !== 0 || !event.isPrimary) return;
            advance = null;
            face.setPointerCapture(event.pointerId);
            face.focus();
            origin = event;
        };
        face.onpointermove = event => {
            if (!face.hasPointerCapture(event.pointerId)) return;
            if (Math.hypot(event.clientX - origin.clientX, event.clientY - origin.clientY) > 6) {
                face.classList.add("dragging");
            }
            if (face.classList.contains("dragging")) point(event, true);
        };
        face.onpointerup = async event => {
            if (!face.hasPointerCapture(event.pointerId)) return;
            face.classList.remove("dragging");
            if (!point(event) || unit !== hour) return;
            advance = event;
            const motion = find(".time-hand").getAnimations({ subtree: true });
            await Promise.allSettled(motion.map(animation => animation.finished));
            if (advance === event && dialog.open) focusUnit(minute);
        };
        face.onlostpointercapture = () => {
            if (face.classList.contains("dragging")) {
                face.classList.remove("dragging");
                drawClock();
            }
        };
        function stepClock(direction, size = unit) {
            advance = null;
            if (unit !== size) setUnit(size);
            const count = unit === hour ? 24 : 60;
            const current = Math.floor(clockTime / unit) % count;
            for (let i = 1; i < count; i++) {
                const value = clockValue((current + i * direction + count) % count);
                if (!value) continue;
                choose(value);
                break;
            }
            drawClock();
        }
        function wheelClock(event, size = unit) {
            const direction = wheelStep(event, size);
            if (direction && !face.classList.contains("dragging")) stepClock(-direction, size);
        }
        digits.forEach((button, i) => {
            const size = units[i];
            button.onclick = () => focusUnit(size);
            button.onwheel = event => wheelClock(event, size);
            button.onkeydown = event => {
                if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                event.preventDefault();
                stepClock(event.key === "ArrowUp" ? 1 : -1, size);
            };
        });
        face.onwheel = wheelClock;
        face.onkeydown = event => {
            const direction = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 1, ArrowDown: -1 }[event.key];
            if (direction) {
                event.preventDefault();
                stepClock(direction);
            } else if (event.key === "Enter" || event.key === " ") {
                advance = null;
                event.preventDefault();
                const nextUnit = units[units.indexOf(unit) + 1];
                if (nextUnit) focusUnit(nextUnit);
                else ok.focus();
            }
        };

        let previousMode;
        function show(view) {
            advance = null;
            mode = view;
            const typing = mode === "text";
            const clock = mode === "clock";
            calendar.hidden = typing || clock;
            find(".time-picker").hidden = !clock;
            text.parentElement.hidden = !typing;
            edit.textContent = typing ? (previousMode === "clock" ? "時計" : "カレンダー") : "数字入力";
            edit.classList.toggle("date-return", typing);
            edit.classList.toggle("time-return", typing && previousMode === "clock");
            const back = combined && clock;
            quick.textContent = back ? "日付に戻る" : todayLabel;
            quick.disabled = !back && !time && !candidate(today);
            ok.textContent = combined && !clock && !typing ? "時刻へ" : "OK";
            choose(selected);
            if (typing) {
                text.value = write(selected).replace("T", " ");
                text.removeAttribute("aria-invalid");
                find("label small").textContent = format;
                text.select();
            } else if (clock) {
                focusUnit(hour);
            } else draw();
        }

        edit.onclick = () => {
            if (mode === "text") return show(previousMode);
            const editYear = mode === "years" && selected;
            previousMode = mode === "clock" ? "clock" : "days";
            show("text");
            if (editYear) text.setSelectionRange(0, 4);
        };
        // Count digits rather than separators so edits keep the caret in the same field.
        const strip = s => s.normalize("NFKC").replace(/[TtWw./ :-]/g, "");
        const slot = /[YMDHmswf]/;
        const capacity = [...mask].filter(token => slot.test(token)).length;
        function formatted(digits) {
            let result = "";
            let i = 0;
            for (const token of mask) {
                if (slot.test(token)) {
                    if (i === digits.length) break;
                    result += digits[i++];
                } else if (i < digits.length || result.length < pattern.length) result += token;
            }
            return result;
        }
        let before;
        text.onbeforeinput = event => {
            if (!event.isComposing) before = { value: text.value, start: text.selectionStart, end: text.selectionEnd };
        };
        text.addEventListener("compositionstart", text.onbeforeinput);
        text.oninput = event => {
            if (event.isComposing) return;
            let digits = strip(text.value);
            let caret = strip(text.value.slice(0, text.selectionStart)).length;
            if (/\D/.test(digits) || digits.length > capacity) {
                text.value = before.value;
                text.setSelectionRange(before.start, before.end);
                return;
            }
            if (event.inputType?.startsWith("delete") && digits === strip(before.value)) {
                // Removing a separator also removes the adjacent digit in the editing direction.
                if (event.inputType.endsWith("Backward")) caret--;
                digits = digits.slice(0, caret) + digits.slice(caret + 1);
            }
            const raw = formatted(digits);
            const pos = formatted(digits.slice(0, caret)).length;
            text.value = raw;
            text.setSelectionRange(pos, pos);
            const value = read(raw);
            const clear = !input.required && !raw;
            const allowed = clear || (value && probe.validity.valid);
            const incomplete = raw.length < pattern.length;
            let error = "";
            if (!allowed && !incomplete) {
                if (!value) error = format + " 形式で正しい" + name + "を入力してください";
                else if (probe.validity.rangeUnderflow) error = input.min + " 以降を指定してください";
                else if (probe.validity.rangeOverflow) error = input.max + " 以前を指定してください";
                else error = "選択できない" + name + "です";
            }
            text.setAttribute("aria-invalid", !!error);
            find("label small").textContent = error || format;
            if (value && allowed) cursor = value;
            choose(allowed ? value : null, clear);
        };
        text.addEventListener("compositionend", text.oninput);
        text.onkeydown = event => {
            if (event.key === "Enter" && !event.isComposing) {
                event.preventDefault();
                ok.click();
            }
        };
        quick.onclick = () => {
            if (combined && mode === "clock") return show("days");
            const value = time ? allowedTime(0, day, currentTime) : candidate(today);
            cursor = value;
            choose(value);
            show(time ? "clock" : "days");
        };
        find(".date-cancel").onclick = () => dialog.close();
        ok.onclick = () => {
            if (combined && mode !== "clock" && mode !== "text") {
                cursor = selected;
                return show("clock");
            }
            const value = write(selected);
            dialog.close();
            if (input.value === value) return;
            input.value = value;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.dispatchEvent(new Event("change", { bubbles: true }));
        };
        dialog.onclose = async () => {
            advance = null;
            await Promise.allSettled(dialog.getAnimations().map(animation => animation.finished));
            dialog.remove();
        };
        document.body.append(dialog);
        dialog.showModal();
        show(mode);
    }

    document.querySelectorAll("fieldset[data-range]").forEach(bindDateRange);

    // Delegation also covers inputs created by the component editor.
    document.documentElement.classList.add("has-date-picker");
    function activate(event) {
        const input = event.target;
        if (event.defaultPrevented || !(input instanceof HTMLInputElement) ||
            !Object.hasOwn(fields, input.type) || input.matches(":disabled, [readonly]")) return;
        event.preventDefault();
        input.focus();
        openPicker(input);
    }
    document.addEventListener("click", activate);
    document.addEventListener("keydown", event => {
        if (event.key === " " || event.key === "Enter" || (event.altKey && event.key === "ArrowDown")) activate(event);
    });
})();

// A range uses two native controls. Preserve the original limits on clear and reset.
function bindDateRange(group) {
    const [start, end] = group.querySelectorAll("input");
    const min = end.min;
    const max = start.max;
    const inRange = value => value && (!min || value >= min) && (!max || value <= max);
    function sync(event) {
        const key = event?.type === "reset" ? "defaultValue" : "value";
        end.min = inRange(start[key]) ? start[key] : min;
        start.max = inRange(end[key]) ? end[key] : max;
    }
    group.addEventListener("input", sync);
    group.form?.addEventListener("reset", sync);
    sync();
}
