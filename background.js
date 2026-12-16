// Crea un'unica voce di menu: il comportamento dipende da cosa clicchi.
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "riassumi-con-gemini",
    title: "Riassumi il video con Gemini",
    contexts: ["selection", "link", "page", "video", "audio", "editable"]
  });
});

const URL_REGEX = /https?:\/\/[^\s"'<>]+/i;

// Estrae il primo URL da un testo
function primoUrl(testo) {
  if (!testo) return null;
  const match = testo.match(URL_REGEX);
  return match ? match[0] : null;
}

// Estrae il testo "libero" (escluso l'URL) da una selezione
function testoLibero(testo) {
  if (!testo) return null;
  const pulito = testo.replace(URL_REGEX, "").replace(/\s+/g, " ").trim();
  return pulito.length > 0 ? pulito : null;
}

// Costruisce il prompt finale combinando link e testo di supporto
function costruisciPrompt(url, testoDiSupporto) {
  if (testoDiSupporto) {
    return (
      "Riguardo a questo video YouTube: " + url + "\n" +
      "Tieni conto di questo testo: \"" + testoDiSupporto + "\"\n" +
      "Chiedi a Gemini di riassumere il contenuto del video in italiano, " +
      "soffermandosi anche sul testo indicato."
    );
  }
  return (
    "Riassumi il contenuto di questo video YouTube in italiano, " +
    "indicando i punti principali: " + url
  );
}

// Apre Gemini con il prompt salvato
async function apriGemini(url, testoDiSupporto) {
  const prompt = costruisciPrompt(url, testoDiSupporto);
  await chrome.storage.local.set({
    geminiPrompt: prompt,
    geminiPromptTime: Date.now()
  });
  chrome.tabs.create({ url: "https://gemini.google.com/app" });
}

// ---- Lettura degli appunti tramite documento offscreen ----

async function leggiAppunti() {
  try {
    await chrome.offscreen.createDocument({
      url: "offscreen.html",
      reasons: ["CLIPBOARD"],
      justification: "Lettura del link copiato dagli appunti"
    });
  } catch (e) {
    // "Only a single offscreen document may be created" = gia presente, ok
    if (!String(e.message).includes("single offscreen")) throw e;
  }
  return chrome.runtime.sendMessage({ type: "leggi-appunti" });
}

// Notifica di feedback all'utente
function notifica(titolo, messaggio) {
  chrome.notifications.create({
    type: "basic",
    iconUrl: "icona.png",
    title: titolo,
    message: messaggio
  });
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "riassumi-con-gemini") return;

  let url = null;
  let testoDiSupporto = null;

  // 1) Clic destro su un link
  if (info.linkUrl) {
    url = info.linkUrl;
    testoDiSupporto = testoLibero(info.selectionText);
  }

  // 2) Clic destro su un video/audio incorporato
  if (!url && info.srcUrl) {
    if (info.srcUrl.startsWith("blob:")) {
      // YouTube: il sorgente e' un blob non Utilizzabile, usa la pagina
      if (tab && tab.url && tab.url.includes("youtube.com/watch")) {
        url = tab.url;
      }
    } else {
      url = info.srcUrl;
    }
  }

  // 3) Clic destro su testo selezionato
  if (!url && info.selectionText) {
    url = primoUrl(info.selectionText);
    testoDiSupporto = testoLibero(info.selectionText);
  }

  // 4) Nessun link: prova a leggere dagli appunti
  if (!url) {
    let testoAppunti = "";
    try {
      const risposta = await leggiAppunti();
      testoAppunti = (risposta && risposta.testo) || "";
    } catch (e) {
      console.error("Errore lettura appunti:", e);
      notifica("Riassumi con Gemini", "Impossibile leggere gli appunti: " + e.message);
      return;
    }
    url = primoUrl(testoAppunti);
    if (!url) {
      notifica("Riassumi con Gemini", "Nessun link trovato: seleziona un link, cliccali col destro, oppure copialo prima.");
      return;
    }
    testoDiSupporto = testoLibero(testoAppunti);
  }

  await apriGemini(url, testoDiSupporto);
});
