// Entry point: settings, tabs, world clock and the main loop.
(() => {
  const { $, el, button, formatTime, formatOffset } = UI;
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const sameZone = deviceZone === "Asia/Calcutta" ? "Asia/Kolkata" : deviceZone;
  const defaultHome = (CITIES.find(c => c.tz === sameZone) || CITIES[0]).name;

  const settings = Object.assign({ hour12: true, theme: "light", home: defaultHome, tab: "clock" },
    Store.load("clock:settings", {}));
  let cities = Store.load("clock:cities", ["London", "New York", "Tokyo"])
    .filter(name => CITIES.some(c => c.name === name));
  const THEMES = ["light", "dark", "neon", "sunset"];
  const byName = name => CITIES.find(c => c.name === name) || CITIES[0];
  const chosen = () => [settings.home, ...cities.filter(n => n !== settings.home)];

  const saveSettings = () => Store.save("clock:settings", settings);

  function applySettings() {
    document.documentElement.dataset.theme = settings.theme;
    $("theme-select").value = settings.theme;
    $("format-btn").textContent = settings.hour12 ? "12-hour" : "24-hour";
    saveSettings();
  }
  function showTab(name) {
    settings.tab = name;
    saveSettings();
    document.querySelectorAll(".panel").forEach(p => { p.hidden = p.id !== "panel-" + name; });
    document.querySelectorAll(".tab").forEach(t => {
      if (t.dataset.tab === name) t.setAttribute("aria-current", "page");
      else t.removeAttribute("aria-current");
    });
  }

  // ----- World clock -----
  function fillSelects() {
    const sorted = CITIES.map(c => c.name).sort();
    $("home-select").replaceChildren(...sorted.map(n => new Option(n, n)));
    $("home-select").value = settings.home;
    const free = sorted.filter(n => !chosen().includes(n));
    $("city-add").replaceChildren(...free.map(n => new Option(n, n)));
  }
  function buildWorld() {
    fillSelects();
    const names = chosen();
    $("city-list").replaceChildren(...names.map((name, i) => {
      const li = el("li", "city" + (i === 0 ? " home" : ""));
      li.dataset.name = name;
      const head = el("div", "city-head");
      head.append(el("strong", "", i === 0 ? `📍 ${name}` : name), el("span", "sun"));
      li.append(head, el("p", "city-time"), el("p", "muted city-meta"));
      if (i > 0) {
        const row = el("div", "row");
        const up = button("↑", "up", `Move ${name} up`);
        const down = button("↓", "down", `Move ${name} down`);
        up.disabled = i === 1;
        down.disabled = i === names.length - 1;
        row.append(up, down, button("Remove", "remove", `Remove ${name}`));
        li.append(row);
      }
      return li;
    }));
    lastMinute = "";
    paintWorld(new Date());
  }

  let lastMinute = "";
  function paintWorld(now) {
    const homeOffset = offsetMinutes(byName(settings.home).tz, now);
    const homeNow = cityTime(homeOffset, now);
    document.querySelectorAll(".city").forEach(li => {
      const offset = offsetMinutes(byName(li.dataset.name).tz, now);
      const t = cityTime(offset, now);
      const isDay = t.getUTCHours() >= 6 && t.getUTCHours() < 18;
      const diff = Math.round((Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())
        - Date.UTC(homeNow.getUTCFullYear(), homeNow.getUTCMonth(), homeNow.getUTCDate())) / 86400000);
      li.classList.toggle("is-night", !isDay);
      li.querySelector(".sun").textContent = isDay ? "☀️ Day" : "🌙 Night";
      li.querySelector(".city-time").textContent =
        formatTime(t.getUTCHours(), t.getUTCMinutes(), t.getUTCSeconds(), settings.hour12);
      li.querySelector(".city-meta").textContent =
        `${formatOffset(offset)} · ${diff === 0 ? "Today" : diff > 0 ? "Tomorrow" : "Yesterday"}`;
    });
    const minute = `${homeNow.getUTCHours()}:${homeNow.getUTCMinutes()}`;
    if (minute !== lastMinute) { lastMinute = minute; paintStrip(now, homeOffset, homeNow); }
  }
  function paintStrip(now, homeOffset, homeNow) {
    // UTC time of midnight in the home city
    const midnight = Date.UTC(homeNow.getUTCFullYear(), homeNow.getUTCMonth(), homeNow.getUTCDate())
      - homeOffset * 60000;
    $("strip").replaceChildren(...chosen().map(name => {
      const row = el("div", "strip-row");
      row.append(el("span", "strip-name", name));
      for (let h = 0; h < 24; h++) {
        const moment = new Date(midnight + h * 3600000);
        const t = cityTime(offsetMinutes(byName(name).tz, moment), moment);
        const hour = t.getUTCHours();
        const kind = hour >= 9 && hour < 17 ? "work" : hour < 6 || hour >= 20 ? "night" : "free";
        const cell = el("span", `cell ${kind}${h === homeNow.getUTCHours() ? " now" : ""}`, String(hour));
        cell.title = `${name}: ${formatTime(hour, t.getUTCMinutes(), null, settings.hour12)}`;
        row.append(cell);
      }
      return row;
    }));
  }
  const saveCities = () => { Store.save("clock:cities", cities); buildWorld(); };

  // ----- Full screen / desk mode -----
  function setDesk(on) {
    document.body.classList.toggle("desk", on);
    $("full-btn").textContent = on ? "Exit full screen" : "Full screen";
  }
  function toggleFull() {
    const on = !document.body.classList.contains("desk");
    setDesk(on);
    if (on) {
      showTab("clock");
      const request = document.documentElement.requestFullscreen;
      if (request) request.call(document.documentElement).catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen();
    }
  }

  // ----- Events -----
  $("theme-select").addEventListener("change", e => { settings.theme = e.target.value; applySettings(); });
  $("format-btn").addEventListener("click", () => {
    settings.hour12 = !settings.hour12;
    applySettings(); buildWorld(); Alarms.render();
  });
  $("full-btn").addEventListener("click", toggleFull);
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) setDesk(false); });
  document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => showTab(t.dataset.tab)));

  $("city-form").addEventListener("submit", e => {
    e.preventDefault();
    const name = $("city-add").value;
    if (name && !cities.includes(name)) { cities.push(name); saveCities(); }
  });
  $("home-select").addEventListener("change", e => {
    settings.home = e.target.value; saveSettings(); buildWorld();
  });
  $("city-list").addEventListener("click", e => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const name = btn.closest("li").dataset.name;
    const others = chosen().slice(1);
    const i = others.indexOf(name);
    if (btn.dataset.action === "remove") others.splice(i, 1);
    else {
      const j = btn.dataset.action === "up" ? i - 1 : i + 1;
      [others[i], others[j]] = [others[j], others[i]];
    }
    cities = others;
    saveCities();
  });

  document.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (Alarms.isRinging()) {
      if (key === "s") Alarms.snooze(5);
      if (key === "d") Alarms.dismiss();
      return;
    }
    if (e.target.matches("input, select")) return;
    const tabs = { 1: "clock", 2: "world", 3: "alarm" };
    if (tabs[key]) showTab(tabs[key]);
    if (key === "h") $("format-btn").click();
    if (key === "f") toggleFull();
    if (key === "t") {
      settings.theme = THEMES[(THEMES.indexOf(settings.theme) + 1) % THEMES.length];
      applySettings();
    }
  });

  // Browsers allow sound only after the user touches the page.
  function unlockSound() {
    Sound.unlock().then(() => { $("sound-hint").hidden = Sound.ready(); $("ring-unlock").hidden = Sound.ready(); });
  }
  ["pointerdown", "keydown"].forEach(type => document.addEventListener(type, unlockSound));

  // ----- Loops -----
  function frame() {                       // smooth drawing
    const now = new Date();
    UI.paintAnalog(now);
    UI.paintDigital(now, settings.hour12);
    requestAnimationFrame(frame);
  }
  function everySecond() {                 // alarms and world clock
    const now = new Date();
    Alarms.check(now);
    paintWorld(now);
    $("next-alarm").textContent = Alarms.nextText(now);
  }
  // A Web Worker timer keeps running when the tab is in the background.
  function startTicker() {
    try {
      const code = "setInterval(() => postMessage(1), 500);";
      const worker = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
      worker.onmessage = everySecond;
    } catch (e) {
      setInterval(everySecond, 500);
    }
  }

  UI.drawTicks();
  applySettings();
  showTab(settings.tab);
  Alarms.init(() => settings.hour12);
  buildWorld();
  everySecond();
  frame();
  startTicker();
  $("sound-hint").hidden = Sound.ready();
})();
