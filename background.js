// Crea la voce di menu al click destro
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "riassumi-con-gemini",
    title: "Riassumi il video con Gemini",
    contexts: ["selection", "link"]
  });
  chrome.contextMenus.create({
    id: "riassumi-link-copiato",
    title: "Riassumi link copiato con Gemini",
    contexts: ["page", "selection", "link", "editable"]
  });
});

// Se il clic destro avviene su un video o su un link, mostra UNA sola voce
// ("Riassumi il video con Gemini"); negli altri casi mostra entrambe come prima.
// (onContextMenu richiede Chrome 114+: se manca, il menu resta con entrambe le voci)
if (chrome.contextMenus.onContextMenu) {
  console.log("onContextMenu disponibile: menu dinamico ATTIVO");
  chrome.contextMenus.onContextMenu.addListener((info) => {
    const suVideoOLink = Boolean(info.linkUrl || info.srcUrl || info.mediaType);
    console.log("onContextMenu:", { linkUrl: info.linkUrl, srcUrl: info.srcUrl, mediaType: info.mediaType, nascondoCopiato: suVideoOLink });
    chrome.contextMenus
      .update("riassumi-link-copiato", { visible: !suVideoOLink })
      .catch((e) => console.error("update menu fallito:", e));
  });
} else {
  console.log("onContextMenu NON disponibile (Chrome vecchio?): menu statico con entrambe le voci");
}

const URL_REGEX = /https?:\/\/[^\s"'<>]+/i;

// Estrae l'URL (YouTube o generico) dal link cliccato o dal testo selezionato
function estraiUrl(info) {
  const candidati = [info.linkUrl, info.selectionText].filter(Boolean);
  for (const testo of candidati) {
    const match = testo.match(URL_REGEX);
    if (match) return match[0];
  }
  return null;
}

// Estrae il testo selezionato "libero" (escluso l'URL), da usare come input
// aggiuntivo per la richiesta (es. una domanda o una traccia di riassunto)
function estraiTestoSelezionato(info) {
  if (!info.selectionText) return null;
  const testo = info.selectionText
    .replace(URL_REGEX, "")
    .replace(/\s+/g, " ")
    .trim();
  return testo.length > 0 ? testo : null;
}

// Costruisce il prompt finale combinando link e testo selezionato
function costruisciPrompt(url, testoSelezionato) {
  if (testoSelezionato) {
    return (
      "Riguardo a questo video YouTube: " + url + "\n" +
      "Tieni conto di questo testo selezionato: \"" + testoSelezionato + "\"\n" +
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
async function apriGemini(url, testoSelezionato) {
  const prompt = costruisciPrompt(url, testoSelezionato);
  await chrome.storage.local.set({
    geminiPrompt: prompt,
    geminiPromptTime: Date.now()
  });
  chrome.tabs.create({ url: "https://gemini.google.com/app" });
}

// ---- Lettura degli appunti tramite documento offscreen ----
// I service worker non possono leggere gli appunti direttamente:
// si usa un documento offscreen con l'API Clipboard.

async function leggiAppunti() {
  // Creare (o riutilizzare) il documento offscreen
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
  // Chiede al documento offscreen di leggere gli appunti
  return chrome.runtime.sendMessage({ type: "leggi-appunti" });
}

// Mostra una notifica di feedback all'utente
function notifica(titolo, messaggio) {
  chrome.notifications.create({
    type: "basic",
    iconUrl: "icona.png",
    title: titolo,
    message: messaggio
  });
}

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId === "riassumi-con-gemini") {
    const url = estraiUrl(info);
    if (!url) return;
    const testo = estraiTestoSelezionato(info);
    await apriGemini(url, testo);

  } else if (info.menuItemId === "riassumi-link-copiato") {
    let testoAppunti = "";
    try {
      const risposta = await leggiAppunti();
      testoAppunti = (risposta && risposta.testo) || "";
    } catch (e) {
      console.error("Errore lettura appunti:", e);
      notifica("Riassumi con Gemini", "Impossibile leggere gli appunti: " + e.message);
      return;
    }
    const match = testoAppunti.match(URL_REGEX);
    if (!match) {
      notifica("Riassumi con Gemini", "Negli appunti non c'è nessun link.");
      return;
    }
    const url = match[0];
    // Se negli appunti c'è altro testo oltre all'URL, lo usa come input
    const resto = testoAppunti.replace(URL_REGEX, "").replace(/\s+/g, " ").trim();
    await apriGemini(url, resto || null);
  }
});
