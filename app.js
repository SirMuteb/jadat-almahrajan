(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* شريط التقدم + خلفية شريط التنقل + parallax */
  var bar = document.getElementById("progressBar");
  var nav = document.getElementById("topNav");
  var heroImg = document.querySelector(".hero-media img");
  var parallaxEls = Array.prototype.slice.call(document.querySelectorAll(".parallax"));
  var ticking = false;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    nav.classList.toggle("scrolled", y > 40);
    if (!reduced) {
      if (heroImg && y < window.innerHeight * 1.2) {
        heroImg.style.transform = "translateY(" + y * 0.28 + "px) scale(" + (1 + y * 0.00012) + ")";
      }
      parallaxEls.forEach(function (el) {
        var r = el.parentElement.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight) {
          var p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
          el.style.transform = "translateY(" + p * -26 + "px) scale(1.12)";
        }
      });
    }
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ظهور تدريجي */
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e, i) {
      if (e.isIntersecting) {
        e.target.style.transitionDelay = reduced ? "0ms" : Math.min(i * 70, 280) + "ms";
        e.target.classList.add("in");
        revealIO.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(".reveal").forEach(function (el) { revealIO.observe(el); });

  /* عدّادات الأرقام */
  function animateCount(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (reduced) { el.textContent = target.toLocaleString("en-US"); return; }
    var start = null, dur = 1600;
    function frame(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString("en-US");
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  var countIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { animateCount(e.target); countIO.unobserve(e.target); }
    });
  }, { threshold: 0.5 });
  document.querySelectorAll(".count").forEach(function (el) { countIO.observe(el); });

  /* المخطط الطولي التفاعلي */
  var zones = {
    gate: {
      title: "البوابة الرئيسية وساحة الجمهور",
      img: "assets/main-gate.webp",
      alt: "البوابة الرئيسية لجادة المهرجان",
      text: "نهاية الجادة وقلبها النابض: ترتبط مباشرة بالبوابة الرئيسية للمهرجان، وتنتهي عندها المسيرات في ساحة الاستعراض والجمهور الرئيسية بمدرجاتها المؤقتة.",
      list: ["مدخل رئيسي بهوية نجدية، منشأة مؤقتة قابلة للفك والتركيب", "مدرجات تستوعب أعداداً كبيرة لمتابعة المسيرات والفعاليات", "منصة مستقلة للبعد الإعلامي والزوار والسياح الأجانب", "بوابة خروج مخصصة تمنع تعارض حركة المنقيات"]
    },
    invest: {
      title: "الجادة الاستثمارية — 500 متر",
      img: "assets/investment-close.webp",
      alt: "الجادة الاستثمارية بمحلاتها ومقاهيها",
      text: "النصف الثاني من الجادة، الأقرب إلى ساحة الجمهور: يحتضن المواقع التجارية والخدمية على جانبي المسار لخدمة زوار المهرجان، خلف ممرات المشاة.",
      list: ["أكشاك ومقاهٍ ومطاعم ومحلات بتصاميم مؤقتة متناسقة", "ممرات مشاة آمنة يفصلها سياج قصير عن مسار الإبل", "مسارات مركبات ترابية خارجية معالجة للحد من الغبار", "وجهة حيوية تعمل طوال ساعات المهرجان"]
    },
    celeb: {
      title: "الجادة الاحتفالية — 500 متر",
      img: "assets/celebratory.webp",
      alt: "الجادة الاحتفالية تصطف على جانبيها الأعلام",
      text: "النصف الأول من الجادة: مسرح خالص للمسيرة والمشهد الاحتفالي، يخلو تماماً من أي أنشطة تجارية، ليبقى التركيز كله على الإبل والموروث.",
      list: ["مسار مركزي حصري للمنقيات ومرافقيها أثناء العرض", "لا أكشاك ولا محلات ولا أنشطة استثمارية", "ممرات مشاة على الجانبين للمشاهدة الآمنة", "يتصل بالجادة الاستثمارية دون انقطاع لمسار الإبل"]
    }
  };
  var panel = document.getElementById("zonePanel");
  var zImg = document.getElementById("zoneImg");
  var zTitle = document.getElementById("zoneTitle");
  var zText = document.getElementById("zoneText");
  var zList = document.getElementById("zoneList");
  var zoneBtns = Array.prototype.slice.call(document.querySelectorAll(".zone"));

  function showZone(key) {
    var z = zones[key];
    if (!z) return;
    zoneBtns.forEach(function (b) {
      var active = b.getAttribute("data-zone") === key;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    zImg.src = z.img; zImg.alt = z.alt;
    zTitle.textContent = z.title;
    zText.textContent = z.text;
    zList.innerHTML = z.list.map(function (li) { return "<li>" + li + "</li>"; }).join("");
    panel.classList.remove("swap"); void panel.offsetWidth; panel.classList.add("swap");
  }
  zoneBtns.forEach(function (b) {
    b.addEventListener("click", function () { showZone(b.getAttribute("data-zone")); });
  });
  showZone("gate");

  /* تبويبات تعدد الاستخدامات */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) {
        var active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
        var p = document.getElementById("tab-" + t.getAttribute("data-tab"));
        if (p) { p.hidden = !active; p.classList.toggle("active", active); }
      });
    });
  });
})();
