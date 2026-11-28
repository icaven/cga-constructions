// Shared behaviour of the explainer pages (index.html, r202.html): full
// screen for the demo figures, and KaTeX for .m and .md elements. Loaded at
// the end of the body.
  // Full screen for a demo: the browser's fullscreen on its frame, or an
  // overlay filling the window where fullscreen is refused. Escape or Close
  // ends the overlay.
  (() => {
    const closeOverlay = frame => {
      frame.classList.remove("expanded");
      frame.querySelector("button.close").hidden = true;
      document.body.style.overflow = "";
    };
    const openOverlay = frame => {
      frame.classList.add("expanded");
      frame.querySelector("button.close").hidden = false;
      document.body.style.overflow = "hidden";
    };
    document.querySelectorAll("figure.demo").forEach(fig => {
      const frame = fig.querySelector(".frame");
      fig.querySelector("button.expand").addEventListener("click", () => {
        const request = frame.requestFullscreen ? frame.requestFullscreen() : null;
        if (request && request.catch) request.catch(() => openOverlay(frame));
        else if (request === null) openOverlay(frame);
      });
      frame.querySelector("button.close").addEventListener("click", () => closeOverlay(frame));
    });
    document.addEventListener("keydown", e => {
      if (e.key !== "Escape") return;
      document.querySelectorAll(".frame.expanded").forEach(closeOverlay);
    });
  })();

  // Typeset .m (inline) and .md (display) LaTeX with KaTeX; without it, the
  // LaTeX source stays visible.
  (() => {
    if (!window.katex) return;
    document.querySelectorAll(".m, .md").forEach(el => {
      try {
        window.katex.render(el.textContent, el, { displayMode: el.classList.contains("md"), throwOnError: false });
      } catch (e) { /* keep the source text */ }
    });
  })();
