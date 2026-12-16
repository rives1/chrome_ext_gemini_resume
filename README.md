# Riassumi YouTube con Gemini

Addon per Google Chrome: seleziona con il tasto destro un link di un video
YouTube (o un link qualsiasi), scegli **"Riassumi il video con Gemini"** dal
menu contestuale: si apre una tab su `gemini.google.com`, il link viene
incollato automaticamente nella chat insieme alla richiesta
*"Riassumi il contenuto di questo video YouTube..."* e il messaggio viene
inviato. Gemini usa l'account Google con cui sei già loggato in Chrome.

Se nella selezione c'è anche del **testo oltre al link** (una domanda, un
tema, una traccia), quel testo viene passato a Gemini insieme al link.

## Installazione

1. Apri Chrome e vai su `chrome://extensions`
2. Attiva il **Modalità sviluppatore** (in alto a destra)
3. Clicca **"Carica prodotto non pacchettizzato"**
4. Seleziona questa cartella (`qwen_addoon_chrome`)

## Uso

1. Assicurati di essere loggato con il tuo account Google su gemini.google.com
2. Seleziona il testo contenente il link del video YouTube (o clic destro sul link)
3. Tasto destro → **Riassumi il video con Gemini**
4. Si apre una nuova tab: la richiesta viene inserita e inviata automaticamente

### Testo selezionato come input aggiuntivo

Se selezioni del testo insieme al link (o del testo da qualche parte, con il
link nel cliccato), quel testo viene incluso nella richiesta: Gemini riassumerà
il video soffermandosi anche sul testo indicato.

Esempio: seleziona `https://youtu.be/abc123 quali sono i punti chiave della tesi?`
→ Gemini riceverà il link + la domanda.

### Menu contestuale intelligente

- Se fai clic destro **su un video o su un link** appare una sola voce:
  **"Riassumi il video con Gemini"**
- Se fai clic destro **altrove** (testo generico, pagina) appaiono entrambe le voci

### Riassumi link copiato con Gemini

Se hai **copiato un link** (es. da WhatsApp, un'email, un documento) puoi:

1. Fare clic destro in una pagina qualsiasi
2. Scegliere **"Riassumi link copiato con Gemini"**

L'addon legge il link dagli appunti e apre Gemini con la richiesta di riassunto.
Se negli appunti c'è anche altro testo oltre al link, viene usato come input
aggiuntivo. Al primo utilizzo Chrome può chiedere il permesso di lettura
appunti: conferma.

## Note

- Se l'automazione dell'invio non funziona (Gemini cambia spesso interfaccia),
  il testo della richiesta resta comunque incollato nella casella: basta premere Invio.
- Se non sei loggato, Gemini mostra la pagina di accesso: dopo il login il
  prompt va reinserito (riprovando dal menu contestuale).
