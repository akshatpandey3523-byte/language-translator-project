const pdfUpload = document.getElementById("pdf-upload");
const translatePdfBtn = document.getElementById("translate-pdf");
const downloadBtn = document.getElementById("download-translation");

let extractedText = "";

// Set pdf.js worker source
if (window.pdfjsLib && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.14.305/pdf.worker.min.js";
}

// OCR fallback for scanned PDFs using Tesseract.js
async function ocrPage(page, lang = "eng") {
  const viewport = page.getViewport({ scale: 2 });
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const ctx = canvas.getContext("2d");
  await page.render({ canvasContext: ctx, viewport }).promise;

  if (window.Tesseract) {
    try {
      const res = await Tesseract.recognize(canvas, lang);
      return res && res.data && res.data.text ? res.data.text : "";
    } catch (err) {
      console.warn("Tesseract OCR error:", err);
      return "";
    }
  } else {
    console.warn("Tesseract not loaded.");
    return "";
  }
}

pdfUpload?.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  extractedText = "";
  const reader = new FileReader();
  reader.onload = async (event) => {
    try {
      const pdf = await pdfjsLib.getDocument(event.target.result).promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .map((it) => it.str)
          .join(" ")
          .trim();
        if (pageText) {
          extractedText += pageText + " ";
        } else {
          // fallback OCR for pages without selectable text
          const ocrText = await ocrPage(page, "eng"); // change 'eng' as needed
          if (ocrText) extractedText += ocrText + " ";
        }
      }

      console.log("Extracted length:", extractedText.length);
      console.log("Extracted preview:", extractedText.substring(0, 300));

      const fromTextElem = document.querySelector(".from-text");
      if (fromTextElem) fromTextElem.value = extractedText;

      if (!extractedText.trim()) {
        alert(
          "PDF extracted but no selectable text found. OCR attempted (may be slow)."
        );
      } else {
        alert("PDF text extracted successfully! Click 'Translate PDF Text'");
      }
    } catch (err) {
      console.error("PDF extraction error:", err);
      alert("Error extracting PDF: " + (err.message || err));
    }
  };
  reader.readAsArrayBuffer(file);
});

translatePdfBtn?.addEventListener("click", () => {
  const fromTextElem = document.querySelector(".from-text");
  if (!fromTextElem || !fromTextElem.value.trim()) {
    alert("Please upload and extract PDF first (or PDF has no selectable text).");
    return;
  }
  window.translateText();
});

downloadBtn?.addEventListener("click", () => {
  const toTextElem = document.querySelector(".to-text");
  const text = toTextElem ? toTextElem.value.trim() : "";
  if (!text) {
    alert("No translation to download. Translate first.");
    return;
  }
  const a = document.createElement("a");
  a.href = "data:text/plain;charset=utf-8," + encodeURIComponent(text);
  a.download = "translation.txt";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  alert("Downloaded translation.");
});
