
(function () {
  "use strict";

  function addBackButton() {
    if (!document.body || document.getElementById("vinay-global-back")) return;

    const button = document.createElement("button");
    button.id = "vinay-global-back";
    button.type = "button";
    button.textContent = "← Back";

    Object.assign(button.style, {
      position: "fixed",
      top: "12px",
      left: "12px",
      zIndex: "2147483647",
      padding: "10px 18px",
      background: "#172554",
      color: "#fff",
      border: "1px solid #60a5fa",
      borderRadius: "10px",
      fontSize: "15px",
      fontWeight: "600",
      cursor: "pointer"
    });

    button.onclick = function () {
      const dashboard = new URL("./index.html", location.href).href;
      let internal = false;

      try {
        internal = !!document.referrer &&
          new URL(document.referrer).origin === location.origin;
      } catch (_) {}

      if (internal && history.length > 1) {
        history.back();
      } else {
        location.href = dashboard;
      }
    };

    document.body.appendChild(button);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", addBackButton);
  } else {
    addBackButton();
  }
})();
