const fromText = document.querySelector(".from-text");
const toText = document.querySelector(".to-text");
const translateBtn = document.getElementById("translate-text-btn");
const exchangeBtn = document.querySelector(".exchange i");
const fromSelect = document.getElementById("from-select");
const toSelect = document.getElementById("to-select");

// Helper: Highlight whole contiguous native-script blocks with [translate:...]
function highlightNativeScript(text, langCode) {
  const scriptRegexes = {
    hi: /[\u0900-\u097F]+/g,       // Hindi (Devanagari)
    ta: /[\u0B80-\u0BFF]+/g,       // Tamil
    te: /[\u0C00-\u0C7F]+/g,       // Telugu
    kn: /[\u0C80-\u0CFF]+/g,       // Kannada
    ml: /[\u0D00-\u0D7F]+/g,       // Malayalam
    bn: /[\u0980-\u09FF]+/g,       // Bengali, Assamese
    pa: /[\u0A00-\u0A7F]+/g,       // Punjabi (Gurmukhi)
    gu: /[\u0A80-\u0AFF]+/g,       // Gujarati
    or: /[\u0B00-\u0B7F]+/g,       // Odia
    as: /[\u0980-\u09FF]+/g,       // Assamese (same as Bengali)
    ne: /[\u0900-\u097F]+/g,       // Nepali (Devanagari)
    // add more as needed
  };
  const regex = scriptRegexes[langCode];
  if (!regex) return text;

  return text.replace(regex, block => `[translate:${block}]`);
}

async function translateChunkMyMemory(chunk, fromLang, toLang) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${fromLang}|${toLang}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    console.log("MyMemory full response:", data);

    if (data?.responseData?.translatedText) {
      return data.responseData.translatedText;
    }
    if (Array.isArray(data?.matches) && data.matches[0]?.translation) {
      return data.matches[0].translation;
    }
    return "";
  } catch (err) {
    console.error("MyMemory error:", err);
    return "";
  }
}

async function translateChunkGoogle(chunk, fromLang, toLang) {
  try {
    const encodedChunk = encodeURIComponent(chunk);
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${fromLang}&tl=${toLang}&dt=t&q=${encodedChunk}`
    );
    const data = await res.json();
    console.log("Google Translate response:", data);

    if (Array.isArray(data) && Array.isArray(data[0])) {
      return data[0].map((item) => (Array.isArray(item) ? item[0] : item)).join("");
    }
    return "";
  } catch (err) {
    console.error("Google Translate error:", err);
    return "";
  }
}

window.translateText = async function () {
  let text = (fromText?.value || "").trim();
  if (!text) {
    alert("Enter text to translate.");
    return;
  }

  let fromLang = fromSelect?.value === "auto" ? "en" : fromSelect?.value || "en";
  let toLang = toSelect?.value || "hi";

  // Highlight native script blocks in the input text before translation
  text = highlightNativeScript(text, fromLang);

  const CHUNK_SIZE = 500;
  const chunks = [];
  for (let i = 0; i < text.length; i += CHUNK_SIZE) {
    chunks.push(text.substring(i, i + CHUNK_SIZE));
  }

  try {
    toText.value = "Translating " + chunks.length + " chunk(s)...";
    let result = "";

    for (let i = 0; i < chunks.length; i++) {
      console.log(`Translating chunk ${i + 1}/${chunks.length}...`);

      let part = await translateChunkMyMemory(chunks[i], fromLang, toLang);

      if (!part) {
        console.log("MyMemory failed, trying Google Translate...");
        part = await translateChunkGoogle(chunks[i], fromLang, toLang);
      }

      result += (part || "") + (i < chunks.length - 1 ? " " : "");
      await new Promise((r) => setTimeout(r, 300)); // Rate limit delay
    }

    toText.value = result.trim();

    if (!result.trim()) {
      alert("Translation returned empty. Check console for API responses.");
    } else {
      console.log("Translation complete:", result.substring(0, 100) + "...");
      saveTranslation(text, result.trim(), fromLang, toLang);
    }
  } catch (err) {
    console.error("Translation error:", err);
    alert("Translation error: " + (err.message || err));
    toText.value = "";
  }
};

translateBtn?.addEventListener("click", window.translateText);

exchangeBtn?.addEventListener("click", () => {
  if (!fromSelect || !toSelect) return;
  [fromText.value, toText.value] = [toText.value, fromText.value];
  [fromSelect.value, toSelect.value] = [toSelect.value, fromSelect.value];
});

// Copy and Speech handlers
document.addEventListener("click", (e) => {
  const action = e.target.dataset?.action || "";
  if (action.includes("copy")) {
    const txt = action.includes("from") ? fromText.value : toText.value;
    navigator.clipboard.writeText(txt).then(() => alert("Copied!")).catch(() => {});
  }
  if (action.includes("volume")) {
    const txt = action.includes("from") ? fromText.value : toText.value;
    const lang = action.includes("from") ? fromSelect.value || "en" : toSelect.value || "en";
    if (!txt) return;
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = lang === "auto" ? "en" : lang;
    speechSynthesis.speak(u);
  }
});
