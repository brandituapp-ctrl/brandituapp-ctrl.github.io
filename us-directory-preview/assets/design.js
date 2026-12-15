(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }

  /* ---------- design tool (Example only) ---------- */
  var CAPS = {
    "t-photo": "This illustration stands in for a photo of your space. Photo uploads are coming soon.",
    "t-design": "Drag the slider to compare, then try a cabinet color.",
    "t-cost": "Share your project details below to start a conversation with Brand It Upp."
  };
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tabs [role="tab"]'));
  var styles = $("styles"), stage = $("stage");
  function select(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      $(t.getAttribute("aria-controls")).hidden = !on;
    });
    styles.hidden = tab.id !== "t-design";
    $("stage-cap").textContent = CAPS[tab.id] || "";
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(t); });
    t.addEventListener("keydown", function (e) {
      var j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : null;
      if (j === null) return;
      e.preventDefault(); var n = tabs[(j + tabs.length) % tabs.length]; select(n); n.focus();
    });
  });
  var range = $("compare-range"), compare = $("compare");
  function setPos() { compare.style.setProperty("--pos", range.value + "%"); range.setAttribute("aria-valuetext", range.value + "% before, " + (100 - range.value) + "% after"); }
  range.addEventListener("input", setPos); setPos();
  styles.addEventListener("click", function (e) {
    var b = e.target.closest(".sw"); if (!b) return;
    Array.prototype.forEach.call(styles.querySelectorAll(".sw"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    stage.setAttribute("data-style", b.getAttribute("data-style"));
    $("stage-cap").textContent = "Example: " + b.textContent.trim().toLowerCase() + " cabinets. Drag the slider to compare.";
  });

  // Load the existing intake only when a visitor asks to open it.
  var openIntake = $("open-intake");
  var intake = $("intake");
  openIntake.hidden = false;
  openIntake.addEventListener("click", function () {
    if (!intake.hidden) {
      intake.hidden = true;
      openIntake.setAttribute("aria-expanded", "false");
      openIntake.textContent = "Show form here";
      return;
    }
    intake.hidden = false;
    openIntake.setAttribute("aria-expanded", "true");
    openIntake.textContent = "Hide form";
    if (intake.firstElementChild) return;
    intake.appendChild($("intake-template").content.cloneNode(true));
    var helper = document.createElement("script");
    helper.src = "https://link.msgsndr.com/js/form_embed.js";
    document.head.appendChild(helper);
  });
})();
