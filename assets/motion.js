/* 轻量滚动入场动效：只在支持 IntersectionObserver 且未开启“减少动态效果”时启用 */
(function () {
  "use strict";

  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var selectors = [
    ".quick-card",
    ".test-entry",
    ".chapter",
    ".chapter-card",
    ".practice-chapter",
    ".history-item",
    ".wrong-card",
    ".point-row",
    ".result-stats > div"
  ];

  var items = [];
  selectors.forEach(function (selector) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), function (element) {
      if (items.indexOf(element) === -1) items.push(element);
    });
  });

  if (!items.length) return;

  items.forEach(function (element) {
    element.classList.add("motion-reveal");
  });

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var visible = entry.isIntersecting && entry.intersectionRatio >= 0.08;
      entry.target.classList.toggle("is-revealed", visible);
    });
  }, {
    threshold: [0, 0.08, 0.2],
    rootMargin: "0px 0px -8% 0px"
  });

  items.forEach(function (element, index) {
    element.style.setProperty("--reveal-delay", Math.min(index % 4, 3) * 40 + "ms");
    observer.observe(element);
    var rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      window.requestAnimationFrame(function () {
        element.classList.add("is-revealed");
      });
    }
  });
})();
