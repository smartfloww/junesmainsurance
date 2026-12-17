(function () {
  "use strict";

  var toggle = document.getElementById("nav-toggle");
  var links = document.getElementById("nav-links");

  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var isOpen = links.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    });
    links.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        links.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open menu");
      }
    });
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
      var selectedTopic = topicSelect && topicSelect.selectedIndex > 0
        ? topicSelect.options[topicSelect.selectedIndex].text
        : "General advice";
      var subject = "Consultation request: " + selectedTopic;
      var body = [
        "Hello Engr. Jun,",
        "",
        "I'd like to request a consultation.",
        "",
        "Name: " + data.get("name"),
        "Email: " + data.get("email"),
        "Phone: " + (data.get("phone") || "Not provided"),
        "Topic: " + selectedTopic,
        "Preferred contact time: " + (data.get("time") || "Not specified"),
        "",
        "Message:",
        data.get("message") || "No additional message"
      ].join("\n");
      var mailto = "mailto:junesma2020@gmail.com?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);

      window.location.href = mailto;
      var confirmation = document.getElementById("form-success");
      if (confirmation) {
        confirmation.innerHTML = "Your email app should open with the request ready to send. If it doesn't, email <a href=\"mailto:junesma2020@gmail.com\">junesma2020@gmail.com</a> or call <a href=\"tel:+639980770277\">0998 077 0277</a>.";
        confirmation.classList.add("is-shown");
      }
    });
  }
})();
