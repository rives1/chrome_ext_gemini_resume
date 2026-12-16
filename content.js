// Content script eseguito su gemini.google.com
// All'avvio della pagina controlla se c'e' un prompt in attesa (salvato
// dal service worker in chrome.storage.local) e lo inserisce automaticamente
// nella chat, poi lo invia.

(async function () {
  // Ignora prompt troppo vecchi (es. se l'utente ha aperto Gemini a mano)
  const data = await chrome.storage.local.get(["geminiPrompt", "geminiPromptTime"]);
  const geminiPrompt = data.geminiPrompt;
  if (!geminiPrompt) return;
  if (data.geminiPromptTime && Date.now() - data.geminiPromptTime > 2 * 60 * 1000) return;

  // Rimuove il prompt per non riinviarlo al ricaricamento
  await chrome.storage.local.remove(["geminiPrompt", "geminiPromptTime"]);

  // Selezioni possibili per la casella di testo di Gemini (il DOM puo' cambiare)
  const SELETTORI = [
    'div.ql-editor[contenteditable="true"]',
    'rich-textarea div[contenteditable="true"]',
    'div[contenteditable="true"][role="textbox"]',
    'textarea[aria-label*="prompt" i]',
    'div[contenteditable="true"]'
  ];

  function trovaEditor() {
    for (const sel of SELETTORI) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  function trovaBottoneInvio() {
    return (
      document.querySelector('button[aria-label*="Send" i]') ||
      document.querySelector('button[aria-label*="Invia" i]') ||
      document.querySelector('button.send-button') ||
      document.querySelector('button[data-test-id="send-button"]') ||
      document.querySelector('mat-icon[fonticon="send"]')?.closest("button")
    );
  }

  // Inserisce il testo nell'editor (verificando che l'inserimento sia riuscito)
  function inserisciTesto(editor, testo) {
    editor.focus();

    if (editor.tagName === "TEXTAREA" || editor.tagName === "INPUT") {
      const setter = Object.getOwnPropertyDescriptor(
        editor.tagName === "TEXTAREA"
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype,
        "value"
      )?.set;
      setter?.call(editor, testo);
      editor.dispatchEvent(new Event("input", { bubbles: true }));
      return editor.value === testo;
    }

    // 1) metodo nativo (simula la digitazione)
    document.execCommand("insertText", false, testo);
    editor.dispatchEvent(new InputEvent("input", { bubbles: true }));
    if (editor.textContent.includes(testo.slice(0, 30))) return true;

    // 2) fallback: imposta direttamente il contenuto
    editor.textContent = testo;
    editor.dispatchEvent(new InputEvent("input", { bubbles: true }));
    return editor.textContent.includes(testo.slice(0, 30));
  }

  // Tenta l'invio del messaggio
  function invia(editor) {
    let tentativi = 0;
    const provaInvio = setInterval(() => {
      tentativi++;
      const bottone = trovaBottoneInvio();
      if (bottone && !bottone.disabled) {
        bottone.click();
        clearInterval(provaInvio);
      } else if (tentativi > 20) {
        // Fallback: tasto Invio sulla casella di testo
        clearInterval(provaInvio);
        editor.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Enter",
            code: "Enter",
            keyCode: 13,
            which: 13,
            bubbles: true,
            cancelable: true
          })
        );
      }
    }, 500);
  }

  function compilaEInvia() {
    const editor = trovaEditor();
    if (!editor) return false;
    if (!inserisciTesto(editor, geminiPrompt)) return false;
    //Aspetta un attimo che Gemini abiliti il bottone di invio
    setTimeout(() => invia(editor), 300);
    return true;
  }

  // Aspetta che la pagina sia pronta (l'editor puo' tardare ad apparire)
  let tentativi = 0;
  const attesa = setInterval(() => {
    tentativi++;
    if (compilaEInvia()) {
      clearInterval(attesa);
    } else if (tentativi > 60) {
      // Dopo ~30 secondi rinuncia (es. utente non loggato, pagina cambiata)
      clearInterval(attesa);
    }
  }, 500);
})();
