// Documento offscreen: legge gli appunti e li restituisce al service worker.

async function leggiTestoAppunti() {
  // 1) Metodo moderno (richiede focus: spesso fallisce nell'offscreen)
  try {
    return await navigator.clipboard.readText();
  } catch (e) {
    console.log("clipboard.readText fallito, uso execCommand:", e.message);
  }

  // 2) Fallback: execCommand('paste') funziona negli estensioni con il
  //    permesso "clipboardRead", anche senza focus
  try {
    const editor = document.createElement("div");
    editor.contentEditable = "true";
    editor.style.position = "fixed";
    editor.style.opacity = "0";
    document.body.appendChild(editor);
    editor.focus();
    document.execCommand("paste");
    const testo = editor.innerText || editor.textContent || "";
    editor.remove();
    return testo;
  } catch (e) {
    console.error("Lettura appunti fallita:", e);
    return "";
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "leggi-appunti") {
    leggiTestoAppunti()
      .then((testo) => sendResponse({ testo: testo }))
      .catch((e) => sendResponse({ testo: "", errore: String(e) }));
    // Risposta asincrona
    return true;
  }
});
