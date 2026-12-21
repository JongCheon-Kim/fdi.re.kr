/* Progressive enhancement: never blocks the normal website or hash routing. */
(() => {
  "use strict";
  const localHost = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const secureSite = location.protocol === "https:" || (location.protocol === "http:" && localHost);
  if (!secureSite) return;

  const button = document.getElementById("pwaInstallButton");
  const help = document.getElementById("pwaHelp");
  const steps = document.getElementById("pwaHelpSteps");
  const mobile = matchMedia("(max-width: 720px)");
  const standalone = matchMedia("(display-mode: standalone)");
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(navigator.userAgent);
  let deferredPrompt = null;
  let desktopEligible = false;
  let installedThisSession = false;

  function refresh() {
    const installed = installedThisSession || standalone.matches || navigator.standalone === true;
    if (button) button.hidden = installed || !(mobile.matches || ios || android || desktopEligible);
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    desktopEligible = true;
    refresh();
  });

  window.addEventListener("appinstalled", () => {
    installedThisSession = true;
    deferredPrompt = null;
    refresh();
  });

  for (const query of [mobile, standalone]) {
    if (query.addEventListener) query.addEventListener("change", refresh);
    else if (query.addListener) query.addListener(refresh);
  }

  function showHelp() {
    if (!help || !steps || typeof help.showModal !== "function") return;
    const lines = ios
      ? ["Safari에서 연구원 홈페이지를 엽니다.", "공유 버튼을 누른 뒤 ‘홈 화면에 추가’를 선택합니다.", "‘웹 앱으로 열기’ 옵션이 표시되면 켜고 ‘추가’를 누릅니다."]
      : android
        ? ["Chrome 또는 지원되는 모바일 브라우저에서 홈페이지를 엽니다.", "브라우저 메뉴에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 선택합니다.", "설치를 확인한 뒤 홈 화면의 FDI 아이콘으로 실행합니다."]
        : ["PC에서 Chrome 또는 Microsoft Edge로 연구원 홈페이지를 엽니다.", "Chrome: 주소창의 설치 아이콘 또는 메뉴에서 페이지를 앱으로 설치하는 항목을 선택합니다.", "Edge: 주소창의 설치 아이콘 또는 메뉴의 앱 설치 기능을 이용합니다.", "설치 안내에 따라 완료하고 FDI 앱을 실행합니다. 메뉴 이름은 브라우저 버전에 따라 달라질 수 있습니다."];
    steps.replaceChildren(...lines.map(line => {
      const li = document.createElement("li");
      li.textContent = line;
      return li;
    }));
    if (!help.open) help.showModal();
  }

  async function install() {
    if (!deferredPrompt) {
      showHelp();
      return;
    }
    const prompt = deferredPrompt;
    deferredPrompt = null;
    if (button) button.disabled = true;
    try {
      await prompt.prompt();
      const result = await prompt.userChoice;
      if (result && result.outcome === "accepted") installedThisSession = true;
    } catch (error) {
      showHelp();
    } finally {
      if (button) button.disabled = false;
      refresh();
    }
  }
  if (button) button.addEventListener("click", install);

  for (const id of ["pwaHelpClose", "pwaHelpDone"]) {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", () => { if (help && help.open) help.close(); });
  }

  refresh();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { scope: "./", updateViaCache: "none" })
        .catch(error => console.warn("FDI: service worker unavailable", error));
    }, { once: true });
  }
})();
