(function () {
  "use strict";

  var toggle = document.getElementById("nav-toggle");
  var links = document.getElementById("nav-links");

  function setMenuOpen(isOpen) {
    if (!toggle || !links) return;
    links.classList.toggle("is-open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  }

  if (toggle && links) {
    toggle.addEventListener("click", function () {
      setMenuOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    links.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenuOpen(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setMenuOpen(false);
    });
    document.addEventListener("click", function (event) {
      if (!links.contains(event.target) && !toggle.contains(event.target)) setMenuOpen(false);
    });
  }

  var revealItems = document.querySelectorAll("main > section:not(.home-hero) .container");
  revealItems.forEach(function (item) { item.classList.add("reveal"); });
  if (
    revealItems.length &&
    "IntersectionObserver" in window &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    document.documentElement.classList.add("motion-ready");
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(function (item) { revealObserver.observe(item); });
  }

  document.querySelectorAll("[data-year]").forEach(function (item) {
    item.textContent = String(new Date().getFullYear());
  });

  var topicSelect = document.getElementById("cf-topic");
  var topicFromUrl = new URLSearchParams(window.location.search).get("topic");
  if (topicSelect && topicFromUrl) {
    var matchingOption = Array.prototype.find.call(topicSelect.options, function (option) {
      return option.value === topicFromUrl;
    });
    if (matchingOption) topicSelect.value = topicFromUrl;
  }

  var form = document.getElementById("consult-form");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;

      var data = new FormData(form);
      var selectedTopic = topicSelect && topicSelect.value
        ? topicSelect.options[topicSelect.selectedIndex].text
        : "General financial priorities";
      var subject = "Consultation request: " + selectedTopic;
      var body = [
        "Hello Engr. Jun,",
        "",
        "I would like to request a private consultation.",
        "",
        "Full name: " + data.get("name"),
        "Email: " + data.get("email"),
        "Phone: " + (data.get("phone") || "Not provided"),
        "Topic of interest: " + selectedTopic,
        "Preferred contact time: " + (data.get("time") || "Not specified"),
        "",
        "Message:",
        data.get("message") || "No additional message"
      ].join("\n");
      var mailto = "mailto:junesma2020@gmail.com?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);
      var status = document.getElementById("form-status");

      if (status) {
        status.textContent = "Your email app should open with a draft. Review and send it to make your request. If it does not open, call 0998 077 0277 or email junesma2020@gmail.com.";
        status.classList.add("is-visible");
      }
      window.location.href = mailto;
    });
  }
})();
