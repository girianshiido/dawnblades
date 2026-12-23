const install = document.querySelector("#install"),
  update = document.querySelector("#update");
const standalone = matchMedia("(display-mode: standalone)");
let promptEvent,
  registered,
  applying = false,
  checking = false,
  found = false;
function refreshInstall() {
  install.hidden = standalone.matches || navigator.standalone === true || found;
}
refreshInstall();
standalone.addEventListener?.("change", refreshInstall);
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  promptEvent = e;
  found = false;
  refreshInstall();
});
window.addEventListener("appinstalled", () => {
  promptEvent = null;
  found = true;
  refreshInstall();
});
export function setupPWA({ show, notice, save }) {
  install.onclick = async () => {
    if (promptEvent) {
      const event = promptEvent;
      promptEvent = null;
      try {
        await event.prompt();
        await event.userChoice;
        return;
      } catch {}
    }
    const apple =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    show(
      "install",
      "Install Dawnblades",
      apple
        ? "<h3>On iPhone or iPad</h3><p>Open this page in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if offered, then tap Add.</p>"
        : "<h3>From your browser</h3><p>Open the browser menu and select Install app or Add to Home screen. In Safari on Mac, choose File → Add to Dock.</p><p>If your browser has no install option, you can still play here.</p>",
    );
  };
  const ready = () => {
    const waiting =
      !!registered?.waiting && !!navigator.serviceWorker.controller;
    update.classList.toggle("ready", waiting);
    update.setAttribute(
      "aria-label",
      waiting ? "Update ready. Tap to install." : "Update",
    );
    update.title = waiting ? "New version ready" : "Check for updates";
    return waiting;
  };
  const watch = (worker) => {
    if (!worker) return;
    worker.addEventListener("statechange", () => {
      if (worker.state === "installed")
        setTimeout(() => {
          if (ready()) notice("New version ready · Tap Update");
        }, 0);
      if (worker.state === "redundant" || worker.state === "activated") ready();
    });
  };
  const check = async (manual = false) => {
    if (ready() || checking) return;
    if (!registered) {
      if (manual) notice("Update unavailable. Try again online.");
      return;
    }
    checking = true;
    try {
      if (!navigator.onLine) throw Error();
      await registered.update();
      if (manual && !ready())
        notice(
          registered.installing
            ? "Downloading game files…"
            : "Dawnblades is up to date",
        );
    } catch {
      if (manual) notice("Unable to check for updates. Try again online.");
    } finally {
      checking = false;
    }
  };
  update.onclick = () => {
    if (!ready()) return check(true);
    if (applying) return;
    save();
    applying = true;
    registered.waiting.postMessage({ type: "ACTIVATE" });
    setTimeout(() => {
      if (applying) {
        applying = false;
        notice("Update pending. Close other game windows and retry.");
      }
    }, 9000);
  };
  if (!("serviceWorker" in navigator)) return;
  let controlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (controlled || applying) {
      applying = false;
      save();
      location.reload();
    }
    controlled = true;
  });
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .then((reg) => {
      registered = reg;
      watch(reg.installing);
      reg.addEventListener("updatefound", () => watch(reg.installing));
      ready();
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) check();
      });
      window.addEventListener("online", () => check());
      setInterval(() => {
        if (!document.hidden) check();
      }, 300000);
    })
    .catch(() => {
      update.title = "Updates need a secure connection";
    });
}
