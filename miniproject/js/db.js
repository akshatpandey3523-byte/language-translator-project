function saveTranslation(fromText, toText, fromLang, toLang) {
  const history = JSON.parse(localStorage.getItem("translationHistory") || "[]");
  history.push({
    id: Date.now(),
    timestamp: new Date().toLocaleString(),
    fromText: fromText.substring(0, 200),
    toText: toText.substring(0, 200),
    fromLang,
    toLang,
  });
  localStorage.setItem("translationHistory", JSON.stringify(history.slice(-50)));
  console.log("✅ Translation saved to localStorage:", history.length, "total");
}

document.getElementById("view-history-btn")?.addEventListener("click", () => {
  const history = JSON.parse(localStorage.getItem("translationHistory") || "[]");
  const historyList = document.getElementById("history-list");
  historyList.innerHTML = "";

  if (history.length === 0) {
    historyList.innerHTML = '<p style="text-align:center; color:#999;">No translations yet.</p>';
  } else {
    history.slice().reverse().forEach((item) => {
      const div = document.createElement("div");
      div.style.cssText = "border:1px solid #ddd; padding:15px; margin:10px 0; border-radius:5px; background:#f9f9f9;";
      div.innerHTML = `
        <div style="font-size:12px; color:#666;">⏰ ${item.timestamp}</div>
        <div style="font-weight:bold; margin:5px 0; color:#2196F3;">🔄 ${item.fromLang} → ${item.toLang}</div>
        <div style="margin:8px 0;"><strong>From:</strong> ${item.fromText}</div>
        <div style="margin:8px 0;"><strong>To:</strong> ${item.toText}</div>
        <button onclick="restoreTranslation('${item.fromText.replace(/'/g, "\\'")}', '${item.toText.replace(/'/g, "\\'")}')" style="margin-top:10px; padding:5px 15px; background:#2196F3; color:white; border:none; border-radius:3px; cursor:pointer;">↩️ Restore</button>
      `;
      historyList.appendChild(div);
    });
  }

  document.getElementById("history-modal").style.display = "block";
});

document.getElementById("clear-history-btn")?.addEventListener("click", () => {
  if (confirm("⚠️ Clear all translation history?")) {
    localStorage.removeItem("translationHistory");
    alert("✅ History cleared!");
  }
});

function restoreTranslation(fromText, toText) {
  const fromTextElem = document.querySelector(".from-text");
  const toTextElem = document.querySelector(".to-text");
  if (fromTextElem) fromTextElem.value = fromText;
  if (toTextElem) toTextElem.value = toText;
  document.getElementById("history-modal").style.display = "none";
}
