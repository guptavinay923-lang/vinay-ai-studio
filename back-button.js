(function () {
  "use strict";

  function addBackButton() {
    if (!document.body || document.getElementById("vinay-global-back")) return;

    const button = document.createElement("button");
    button.id = "vinay-global-back";
    button.type = "button";
    button.textContent = "← Back";

    Object.assign(button.style, {
      position: "static",
      flex: "0 0 auto",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      whiteSpace: "nowrap",
      padding: "8px 12px",
      background: "#172554",
      color: "#fff",
      border: "1px solid #60a5fa",
      borderRadius: "9px",
      fontSize: "14px",
      fontWeight: "600",
      cursor: "pointer",
      lineHeight: "1.2",
      margin: "0"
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

    const topbar = document.querySelector(".topbar");
    const topLeft = topbar && topbar.querySelector(".top-left");
    const topActions = topbar && topbar.querySelector(".top-actions");

    if (topbar && topLeft && topActions) {
      topbar.insertBefore(button, topActions);
      topbar.style.gap = "12px";
    } else {
      Object.assign(button.style, {
        position: "fixed",
        top: "12px",
        left: "12px",
        zIndex: "2147483647"
      });
      document.body.appendChild(button);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", addBackButton, { once: true });
  } else {
    addBackButton();
  }
})();
