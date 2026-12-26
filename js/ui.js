// DOM rendering functions.
const UI = (() => {
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, "0");

  function formatTime(h, m, s, hour12) {
    const suffix = hour12 ? (h < 12 ? " AM" : " PM") : "";
    const hour = hour12 ? (h % 12 || 12) : h;
    return `${pad(hour)}:${pad(m)}${s === null ? "" : ":" + pad(s)}${suffix}`;
  }
  function formatOffset(min) {
    const sign = min < 0 ? "-" : "+";
    const abs = Math.abs(min);
    return `UTC${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
  }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;   // textContent prevents XSS
    return node;
  }
  function button(text, action, label) {
    const b = el("button", "btn small", text);
    b.type = "button";
    b.dataset.action = action;
    if (label) b.setAttribute("aria-label", label);
    return b;
  }

  function drawTicks() {
    const group = $("ticks");
    for (let i = 0; i < 60; i++) {
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      const major = i % 5 === 0;
      line.setAttribute("x1", 100); line.setAttribute("x2", 100);
      line.setAttribute("y1", 8);   line.setAttribute("y2", major ? 18 : 12);
      line.setAttribute("class", major ? "tick major" : "tick");
      line.setAttribute("transform", `rotate(${i * 6} 100 100)`);
      group.appendChild(line);
    }
  }
  function paintAnalog(now) {
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;   // smooth sweep
    const min = now.getMinutes() + sec / 60;
    const hour = (now.getHours() % 12) + min / 60;
    $("hand-sec").setAttribute("transform", `rotate(${sec * 6} 100 100)`);
    $("hand-min").setAttribute("transform", `rotate(${min * 6} 100 100)`);
    $("hand-hour").setAttribute("transform", `rotate(${hour * 30} 100 100)`);
  }
  function paintDigital(now, hour12) {
    $("digital").textContent = formatTime(now.getHours(), now.getMinutes(), now.getSeconds(), hour12);
    $("date-line").textContent = now.toLocaleDateString("en-IN",
      { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }

  return { $, pad, el, button, formatTime, formatOffset, drawTicks, paintAnalog, paintDigital };
})();
