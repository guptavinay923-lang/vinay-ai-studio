
(function () {
  "use strict";

  function addBackButton() {
    if (!document.body || document.getElementById("vinay-global-back")) return;

    const button = document.createElement("button");
    button.id = "vinay-global-back";
    button.type = "button";
    button.textContent = "← Back";

    Object.assign(button.style, {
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
      marginRight: "10px",
      flexShrink: "0"
    });

    button.onclick = function () {
      const activePage = document.querySelector(".page.active");
      const currentPage = activePage ? activePage.id : "home";

      if (currentPage === "home") return;

      if (
        history.state &&
        history.state.vinayPage
      ) {
        history.back();
        return;
      }

      if (
        typeof vinayPageHistory !== "undefined" &&
        vinayPageHistory.length > 0 &&
        typeof showPage === "function"
      ) {
        const previous = vinayPageHistory.pop();

        vinayHandlingPopState = true;
        showPage(previous);
        vinayHandlingPopState = false;

        history.replaceState(
          { vinayPage: previous },
          "",
          "#" + previous
        );
        return;
      }

      if (typeof showPage === "function") {
        showPage("home");
      } else {
        location.href = "./index.html";
      }
    };

    const topbar = document.querySelector(".topbar");
    const topLeft = topbar && topbar.querySelector(".top-left");

    if (topLeft) {
      topLeft.insertBefore(button, topLeft.firstChild);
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
    document.addEventListener("DOMContentLoaded", addBackButton, {
      once: true
    });
  } else {
    addBackButton();
  }
})();
