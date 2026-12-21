/* Progressive enhancement: never blocks the normal website or hash routing. */
(() => {
  "use strict";
  const localHost = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const secureSite = location.protocol === "https:" || (location.protocol === "http:" && localHost);
  if (!secureSite) return;

  const panel = document.getElementById("pwaInstallPanel");
  const button = document.getElementById("pwaInstallButton");
  const mobileButton = document.getElementById("pwaInstallMobile");
  const buttons = [button, mobileButton].filter(Boolean);
  const help = document.getElementById("pwaHelp");
  const steps = document.getElementById("pwaHelpSteps");
  const mobile = matchMedia("(max-width: 720px)");
  const standalone = matchMedia("(display-mode: standalone)");
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let deferredPrompt = null;
  let installedThisSession = false;

  function refresh() {
    const installed = installedThisSession || standalone.matches || navigator.standalone === true;
    if (panel) panel.hidden = installed || mobile.matches || !deferredPrompt;
    if (mobileButton) mobileButton.hidden = installed || !mobile.matches;
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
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
      : ["Chrome 또는 지원되는 모바일 브라우저에서 홈페이지를 엽니다.", "브라우저 메뉴에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 선택합니다.", "설치를 확인한 뒤 홈 화면의 FDI 아이콘으로 실행합니다."];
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
    buttons.forEach(item => { item.disabled = true; });
    try {
      await prompt.prompt();
      const result = await prompt.userChoice;
      if (result && result.outcome === "accepted") installedThisSession = true;
    } catch (error) {
      showHelp();
    } finally {
      buttons.forEach(item => { item.disabled = false; });
      refresh();
    }
  }
  buttons.forEach(item => item.addEventListener("click", install));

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
