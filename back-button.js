
/*
 * VINAY AI STUDIO
 * Universal Back Button
 * Version: 1.0
 * Free - No API - No paid service
 */

(function () {
  "use strict";

  // Dashboard fallback
  const DASHBOARD_URL = new URL(
    "./index.html",
    window.location.href
  ).href;

  function addBackButton() {
    // Prevent duplicate buttons
    if (document.getElementById("vinay-global-back")) {
      return;
    }

    const button = document.createElement("button");

    button.id = "vinay-global-back";
    button.type = "button";
    button.textContent = "← Back";

    // Button styling
    Object.assign(button.style, {
      position: "fixed",
      top: "12px",
      left: "12px",
      zIndex: "999999",
      padding: "10px 18px",
      background: "#172554",
      color: "#ffffff",
      border: "1px solid #60a5fa",
      borderRadius: "10px",
      fontSize: "15px",
      fontWeight: "600",
      cursor: "pointer",
      boxShadow: "0 3px 10px rgba(0,0,0,0.25)"
    });

    button.addEventListener("click", function () {
      let previousPageIsInternal = false;

      try {
        if (document.referrer) {
          previousPageIsInternal =
            new URL(document.referrer).origin ===
            window.location.origin;
        }
      } catch (error) {
        previousPageIsInternal = false;
      }

      if (previousPageIsInternal && window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = DASHBOARD_URL;
      }
    });

    document.body.appendChild(button);
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      addBackButton
    );
  } else {
    addBackButton();
  }
})();
