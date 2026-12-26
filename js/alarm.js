// Alarm engine: repeat rules, ringing, snooze and missed alarms.
const Alarms = (() => {
  const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const GRACE_MS = 60000;   // older than this = missed

  let list = Store.load("clock:alarms", []);
  let ringing = Store.load("clock:ringing", []);   // survives reload
  let snoozes = Store.load("clock:snoozes", []);
  let missed = Store.load("clock:missed", []);
  let editingId = null;
  let hour12 = () => true;

  const dayKey = d => `${d.getFullYear()}-${UI.pad(d.getMonth() + 1)}-${UI.pad(d.getDate())}`;
  const showTime = time => {
    const [h, m] = time.split(":").map(Number);
    return UI.formatTime(h, m, null, hour12());
  };

  function saveAll() {
    Store.save("clock:alarms", list);
    Store.save("clock:ringing", ringing);
    Store.save("clock:snoozes", snoozes);
    Store.save("clock:missed", missed);
  }

  // Date of this alarm's time, "shift" days away from "base".
  function at(alarm, base, shift) {
    const [h, m] = alarm.time.split(":").map(Number);
    return new Date(base.getFullYear(), base.getMonth(), base.getDate() + shift, h, m, 0, 0);
  }
  const allowed = (alarm, date) => !alarm.days.length || alarm.days.includes(date.getDay());

  function nextOccurrence(alarm, from) {
    for (let i = 0; i <= 7; i++) {
      const d = at(alarm, from, i);
      if (d > from && allowed(alarm, d)) return d;
    }
    return null;
  }
  // The newest time this alarm should have rung since it was last armed or handled.
  function dueOccurrence(alarm, now) {
    const after = new Date(Math.max(alarm.armedAt || 0, alarm.handledAt || 0));
    if (!alarm.days.length) {
      const first = nextOccurrence(alarm, after);
      return first && first <= now ? first : null;
    }
    for (let i = 0; i >= -7; i--) {
      const d = at(alarm, now, i);
      if (d <= now && d > after && allowed(alarm, d)) return d;
    }
    return null;
  }

  function fire(alarm, time) {
    ringing = ringing.filter(r => r.id !== alarm.id);
    ringing.push({ id: alarm.id, label: alarm.label, sound: alarm.sound, time });
  }

  // Compares real timestamps, so sleep, reload or a slow tab cannot skip an alarm.
  function check(now = new Date()) {
    let changed = false;
    list.forEach(a => {
      if (!a.enabled) return;
      const due = dueOccurrence(a, now);
      if (!due) return;
      a.handledAt = due.getTime();
      a.lastFired = dayKey(due);
      if (!a.days.length) a.enabled = false;
      if (now - due < GRACE_MS) fire(a, a.time);
      else missed.push({ label: a.label, when: due.getTime() });
      changed = true;
    });
    const ready = snoozes.filter(s => s.until <= now.getTime());
    if (ready.length) {
      snoozes = snoozes.filter(s => s.until > now.getTime());
      ready.forEach(s => {
        if (now.getTime() - s.until < GRACE_MS) fire(s, s.time);
        else missed.push({ label: s.label + " (snoozed)", when: s.until });
      });
      changed = true;
    }
    if (changed) { saveAll(); render(); }
    showRinging();
    showMissed();
  }

  let shown = "";
  function showRinging() {
    const overlay = UI.$("overlay");
    const current = ringing[0];
    if (!current) {
      if (shown) { overlay.hidden = true; Sound.stop(); document.title = "World Clock and Alarm"; shown = ""; }
      return;
    }
    UI.$("ring-unlock").hidden = Sound.ready();
    UI.$("ring-time").textContent = showTime(current.time);
    document.title = new Date().getSeconds() % 2 ? "⏰ ALARM!" : "⏰ " + current.label;
    const key = current.id + current.time;
    if (shown === key) return;
    shown = key;
    UI.$("ring-label").textContent = current.label;
    overlay.hidden = false;
    Sound.start(current.sound);
    UI.$("dismiss-btn").focus();
  }
  function snooze(minutes) {
    const current = ringing.shift();
    if (!current) return;
    snoozes = snoozes.filter(s => s.id !== current.id);
    snoozes.push({ ...current, until: Date.now() + minutes * 60000 });
    saveAll(); Sound.stop(); shown = ""; UI.$("overlay").hidden = true;
    render(); showRinging();
  }
  function dismiss() {
    if (!ringing.shift()) return;
    saveAll(); Sound.stop(); shown = ""; UI.$("overlay").hidden = true;
    document.title = "World Clock and Alarm";
    render(); showRinging();
  }

  let missedShown = -1;
  function showMissed() {
    if (missedShown === missed.length) return;
    missedShown = missed.length;
    UI.$("missed").hidden = !missed.length;
    UI.$("missed-list").replaceChildren(...missed.map(m => UI.el("li", "",
      `${m.label} – ${new Date(m.when).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`)));
  }

  function daysText(days) {
    if (!days.length) return "Once";
    if (days.length === 7) return "Every day";
    return days.map(d => DAY_NAMES[d]).join(", ");
  }
  function render() {
    const items = [...list].sort((a, b) => a.time.localeCompare(b.time)).map(a => {
      const li = UI.el("li", "alarm" + (a.enabled ? "" : " off"));
      li.dataset.id = a.id;
      const info = UI.el("div", "alarm-info");
      const snoozed = snoozes.find(s => s.id === a.id);
      let detail = `${a.label} · ${daysText(a.days)} · ${a.sound}`;
      if (snoozed) {
        const t = new Date(snoozed.until);
        detail += ` · snoozed until ${UI.formatTime(t.getHours(), t.getMinutes(), null, hour12())}`;
      }
      info.append(UI.el("p", "alarm-time", showTime(a.time)), UI.el("p", "muted", detail));
      const actions = UI.el("div", "row");
      actions.append(
        UI.button(a.enabled ? "On" : "Off", "toggle", `${a.enabled ? "Disable" : "Enable"} alarm ${a.label}`),
        UI.button("Edit", "edit"), UI.button("Delete", "delete"));
      li.append(info, actions);
      return li;
    });
    UI.$("alarm-list").replaceChildren(...(items.length ? items
      : [UI.el("li", "alarm muted", "No alarms yet. Add your first alarm above.")]));
  }

  function nextText(now) {
    const times = list.filter(a => a.enabled).map(a => nextOccurrence(a, now))
      .concat(snoozes.map(s => new Date(s.until))).filter(Boolean).sort((a, b) => a - b);
    if (!times.length) return "No alarm set";
    const mins = Math.ceil((times[0] - now) / 60000);
    const d = Math.floor(mins / 1440), h = Math.floor(mins / 60) % 24, m = mins % 60;
    return `Next alarm in ${d ? d + "d " : ""}${h ? h + "h " : ""}${m}m`;
  }

  function resetForm() {
    editingId = null;
    UI.$("alarm-form").reset();
    UI.$("form-title").textContent = "New alarm";
    UI.$("save-btn").textContent = "Add alarm";
    UI.$("cancel-edit").hidden = true;
  }
  function removeTimers(id) {
    snoozes = snoozes.filter(s => s.id !== id);
    ringing = ringing.filter(r => r.id !== id);
  }
  function upsert(data) {
    const id = editingId || String(Date.now()) + Math.floor(Math.random() * 1000);
    const alarm = { id, ...data, enabled: true, armedAt: Date.now() };
    list = list.filter(a => a.id !== id).concat(alarm);
    removeTimers(id);
    saveAll(); resetForm(); render();
  }

  function init(getHour12) {
    hour12 = getHour12;
    DAY_NAMES.forEach((name, i) => {
      const label = UI.el("label");
      const box = UI.el("input");
      box.type = "checkbox"; box.value = i; box.name = "day";
      label.append(box, document.createTextNode(name));
      UI.$("day-boxes").appendChild(label);
    });

    UI.$("alarm-form").addEventListener("submit", e => {
      e.preventDefault();
      const time = UI.$("alarm-time").value;
      if (!time) return;
      Sound.unlock();
      upsert({
        time,
        label: UI.$("alarm-label").value.trim() || "Alarm",
        sound: UI.$("alarm-sound").value,
        days: [...document.querySelectorAll('[name="day"]:checked')].map(b => Number(b.value))
      });
    });
    UI.$("quick-btn").addEventListener("click", () => {
      const t = new Date(Date.now() + 60000);
      UI.$("alarm-time").value = `${UI.pad(t.getHours())}:${UI.pad(t.getMinutes())}`;
    });
    UI.$("test-sound").addEventListener("click", () => Sound.preview(UI.$("alarm-sound").value));
    UI.$("cancel-edit").addEventListener("click", resetForm);

    UI.$("alarm-list").addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const alarm = list.find(a => a.id === btn.closest("li").dataset.id);
      if (!alarm) return;
      if (btn.dataset.action === "toggle") {
        alarm.enabled = !alarm.enabled;
        alarm.armedAt = Date.now();
        if (!alarm.enabled) removeTimers(alarm.id);
      } else if (btn.dataset.action === "delete") {
        list = list.filter(a => a !== alarm);
        removeTimers(alarm.id);
        if (editingId === alarm.id) resetForm();
      } else {
        editingId = alarm.id;
        UI.$("alarm-time").value = alarm.time;
        UI.$("alarm-label").value = alarm.label;
        UI.$("alarm-sound").value = alarm.sound;
        document.querySelectorAll('[name="day"]').forEach(b => { b.checked = alarm.days.includes(Number(b.value)); });
        UI.$("form-title").textContent = "Edit alarm";
        UI.$("save-btn").textContent = "Save changes";
        UI.$("cancel-edit").hidden = false;
        UI.$("alarm-time").focus();
        return;
      }
      saveAll(); render();
    });

    // Only these buttons close the overlay, so a stray click cannot.
    document.querySelectorAll("[data-snooze]").forEach(b =>
      b.addEventListener("click", () => snooze(Number(b.dataset.snooze))));
    UI.$("dismiss-btn").addEventListener("click", dismiss);
    UI.$("missed-ok").addEventListener("click", () => { missed = []; saveAll(); showMissed(); });
    render();
    check();
  }

  return { init, check, render, nextText, snooze, dismiss, isRinging: () => ringing.length > 0 };
})();
