/* Brand It Upp business page: reveal-on-scroll cards, AI score count-up, "On this page" tab highlight.
   No network requests. Text is set with textContent only. Content works without this file. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasIO = "IntersectionObserver" in window;

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    // 1. reveal cards (and their points bars) as they scroll into view
    var cards = document.querySelectorAll(".reveal");
    if (!hasIO || reduce) {
      for (var i = 0; i < cards.length; i++) cards[i].classList.add("seen");
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("seen"); io.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
      for (var j = 0; j < cards.length; j++) io.observe(cards[j]);
    }

    // 2. count the AI score up from 0, in step with the ring fill (CSS)
    var ring = document.querySelector(".bp-hero .ring");
    var b = ring && ring.querySelector("b");
    var target = ring ? parseInt(ring.getAttribute("data-v"), 10) : NaN;
    if (b && !reduce && isFinite(target) && target > 0 && window.requestAnimationFrame) {
      var final = b.textContent, t0 = null, dur = 1300, delay = 200;
      b.textContent = "0";
      var step = function (ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min(1, Math.max(0, (ts - t0 - delay) / dur));
        var eased = 1 - Math.pow(1 - p, 3);
        b.textContent = p >= 1 ? final : String(Math.round(target * eased));
        if (p < 1) window.requestAnimationFrame(step);
      };
      window.requestAnimationFrame(step);
    }

    // 3. highlight the current section in the sticky "On this page" tabs
    var links = document.querySelectorAll(".bp-tabs a[href^='#']");
    if (!links.length) return;
    var map = {}, secs = [];
    for (var k = 0; k < links.length; k++) {
      var id = links[k].getAttribute("href").slice(1);
      var sec = document.getElementById(id);
      if (sec) { map[id] = links[k]; secs.push(sec); }
    }
    var current = null;
    function setCurrent(id) {
      if (id === current) return;
      current = id;
      for (var key in map) {
        if (key === id) map[key].setAttribute("aria-current", "true");
        else map[key].removeAttribute("aria-current");
      }
      var a = map[id];
      if (a && a.parentNode && a.parentNode.scrollWidth > a.parentNode.clientWidth) {
        var box = a.parentNode;
        box.scrollLeft = a.offsetLeft - (box.clientWidth - a.offsetWidth) / 2;
      }
    }
    // The current section is the one whose top most recently passed the line under the sticky bars.
    // Measured by position, not document order, because "More pros" sits in the side column on desktop.
    var LINE = 140, queued = false, pinned = 0;
    function measure() {
      queued = false;
      if (Date.now() < pinned) return;
      var best = null, bestTop = -Infinity;
      secs.forEach(function (s) {
        var top = s.getBoundingClientRect().top;
        if (top <= LINE && top > bestTop) { bestTop = top; best = s.id; }
      });
      setCurrent(best);
    }
    window.addEventListener("scroll", function () {
      if (!queued) { queued = true; window.requestAnimationFrame(measure); }
    }, { passive: true });
    for (var c = 0; c < links.length; c++) {
      links[c].addEventListener("click", function () {
        setCurrent(this.getAttribute("href").slice(1));
        pinned = Date.now() + 900; // keep the clicked tab while the page scrolls there
      });
    }
    measure();
  });
})();
