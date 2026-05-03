(function () {
"use strict";

// ── DOM ──
const html                = document.documentElement;
const themeToggle         = document.getElementById("themeToggle");
const sourceText          = document.getElementById("sourceText");
const sourceLabel         = document.getElementById("sourceLangLabel");
const targetLabel         = document.getElementById("targetLangLabel");
const translationOutput   = document.getElementById("translationOutput");
const translateBtn        = document.getElementById("translateBtn");
const clearBtn            = document.getElementById("clearBtn");
const copyBtn             = document.getElementById("copyBtn");
const speakBtn            = document.getElementById("speakBtn");
const micBtn              = document.getElementById("micBtn");
const swapBtn             = document.getElementById("swapBtn");
const charCount           = document.getElementById("charCount");
const loadingOverlay      = document.getElementById("loadingOverlay");
const confidenceContainer = document.getElementById("confidenceContainer");
const confidenceFill      = document.getElementById("confidenceFill");
const confidencePct       = document.getElementById("confidencePct");
const toast               = document.getElementById("toast");
const phraseChips         = document.querySelectorAll(".phrase-chip");
const sourceSelect        = document.getElementById("sourceLang");
const targetSelect        = document.getElementById("targetLang");

// ── State ──
let currentTranslation = "";
let toastTimer         = null;
let translateTimer     = null;
let voices             = [];

// ============================= THEME SETTINGS ==================================

function initTheme() {
    const saved     = localStorage.getItem("lingua-theme");
    const preferred = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    setTheme(saved || preferred);
}
function setTheme(theme) {
    html.setAttribute("data-theme", theme);
    localStorage.setItem("lingua-theme", theme);
}
themeToggle.addEventListener("click", () => {
    setTheme(html.getAttribute("data-theme") === "dark" ? "light" : "dark");
});

// ============================== LANGUAGE LOADING ========================================
async function loadLanguages() {
    try {
        const res   = await fetch("https://lingua-jnxf.onrender.com/languages");
        const langs = await res.json();
        sourceSelect.innerHTML = "";
        targetSelect.innerHTML = "";
        langs.forEach(lang => {
            sourceSelect.add(new Option(lang.name, lang.code));
            targetSelect.add(new Option(lang.name, lang.code));
        });
        sourceSelect.value = "en";
        targetSelect.value = "es";
        // Labels are set by looking up the option text by value
        sourceLabel.textContent = getOptionText(sourceSelect, "en");
        targetLabel.textContent = getOptionText(targetSelect, "es");
    } catch (e) {
        showToast("Could not load languages");
    }
}

// =========================== LABEL HELPERS ===============================
// Find the display text for a given value code inside a <select>
// Uses Array.from so it never relies on selectedIndex - avoiding any possibility of error in future
function getOptionText(selectEl, code) {
    const match = Array.from(selectEl.options).find(o => o.value === code);
    return match ? match.text : code; // fallback to the code itself
}
// Update labels from dropdown
sourceSelect.addEventListener("change", () => {
    sourceLabel.textContent = getOptionText(sourceSelect, sourceSelect.value);
});
targetSelect.addEventListener("change", () => {
    targetLabel.textContent = getOptionText(targetSelect, targetSelect.value);
});

// ================================= TRANSLATION VOICES =====================================
function loadVoices() { voices = speechSynthesis.getVoices(); }
loadVoices();
speechSynthesis.onvoiceschanged = loadVoices;

// ================================= SWAP ==================================
// it will read the names BEFORE mutating .value, then write them directly — never requiring to use selectedIndex
swapBtn.addEventListener("click", () => {
    const prevSourceCode = sourceSelect.value;
    const prevTargetCode = targetSelect.value;
    // Capture the human-readable names while the options still match their codes
    const prevSourceName = getOptionText(sourceSelect, prevSourceCode);
    const prevTargetName = getOptionText(targetSelect, prevTargetCode);
    // Swapping of the selected values
    sourceSelect.value = prevTargetCode;
    targetSelect.value = prevSourceCode;
    // Write labels directly — source gets the old target name and vice-versa
    sourceLabel.textContent = prevTargetName;
    targetLabel.textContent = prevSourceName;
    // If there's already a translation, swap textarea ↔ output
    if (currentTranslation) {
        const prevInput    = sourceText.value;
        sourceText.value   = currentTranslation;
        currentTranslation = prevInput;
        updateCharCount();
        showOutput(currentTranslation);
    }
});

// ============================ CHAR COUNT =====================================================
function updateCharCount() {
    const len = sourceText.value.length;
    charCount.textContent = `${len} / 5000`;
    charCount.style.color = len > 4500 ? "var(--accent)" : "";
}
sourceText.addEventListener("input", () => {
    updateCharCount();
    clearTimeout(translateTimer);
    if (sourceText.value.trim().length > 2) {
        translateTimer = setTimeout(doTranslate, 900);
    }
});

// ============================================ OUTPUT ANIMATION + RESET ================================================
function showOutput(text) {
    translationOutput.style.transition = "none";
    translationOutput.style.opacity    = "0";
    translationOutput.style.transform  = "translateY(6px)";
    translationOutput.textContent      = text;
    requestAnimationFrame(() => requestAnimationFrame(() => {
        translationOutput.style.transition =
            "opacity 0.4s ease, transform 0.4s cubic-bezier(0.22,1,0.36,1)";
        translationOutput.style.opacity    = "1";
        translationOutput.style.transform  = "translateY(0)";
    }));
}
function resetOutput() {
    currentTranslation                = "";
    translationOutput.style.opacity   = "1";
    translationOutput.style.transform = "none";
    translationOutput.innerHTML       =
        '<span class="panel__placeholder">Translation will appear here…</span>';
    confidenceContainer.style.display = "none";
    confidenceFill.style.width        = "0%";
}

// ================================== TRANSLATE ================================================
translateBtn.addEventListener("click", doTranslate);
async function doTranslate() {
    const text   = sourceText.value.trim();
    const source = sourceSelect.value;
    const target = targetSelect.value;
    if (!text)             { showToast("Enter some text first"); return; }
    if (source === target) { showToast("Source and target are the same"); return; }
    showLoading(true);
    try {
        const res  = await fetch("https://lingua-jnxf.onrender.com/translate", {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify({ text, source, target })
        });
        const data = await res.json();
        if (!res.ok || data.error) {
            const msg = (data.error || "").toLowerCase();
            showToast(msg.includes("not supported")
                ? "This language pair isn't supported by LibreTranslate"
                : `Error: ${data.error || "Translation failed"}`);
            showLoading(false);
            return;
        }
        currentTranslation = data.translatedText;
        showOutput(currentTranslation);
        showLoading(false);
        if (typeof data.confidence === "number") {
            showConfidence(Math.round(data.confidence * 100));
        }
    } catch {
        showToast("Network error — is the Flask server running on port 5001?");
        showLoading(false);
    }
}

// ======================================= LOADING / CONFIDENCE =============================================
function showLoading(on) {
    loadingOverlay.classList.toggle("visible", on);
    loadingOverlay.setAttribute("aria-hidden", String(!on));
}
function showConfidence(pct) {
    confidenceContainer.style.display = "flex";
    confidenceFill.style.width        = "0%";
    confidencePct.textContent         = pct + "%";
    requestAnimationFrame(() => {
        setTimeout(() => { confidenceFill.style.width = pct + "%"; }, 50);
    });
}

// ================================= CLEAR / COPY / SPEAK / MIC FUNCTIONALITY ========================================
clearBtn.addEventListener("click", () => {
    sourceText.value = "";
    updateCharCount();
    resetOutput();
    sourceText.focus();
});
copyBtn.addEventListener("click", async () => {
    if (!currentTranslation) { showToast("Nothing to copy yet"); return; }
    try {
        await navigator.clipboard.writeText(currentTranslation);
        showToast("Copied to clipboard!");
    } catch {
        showToast("Copy failed — please select text manually");
    }
});
speakBtn.addEventListener("click", () => {
    if (!currentTranslation) { showToast("Nothing to speak yet"); return; }
    if (!window.speechSynthesis) { showToast("TTS not supported in this browser"); return; }
    const lang  = targetSelect.value;
    const voice = voices.find(v => v.lang.toLowerCase().startsWith(lang));
    if (!voice) { showToast(`No TTS voice found for "${targetLabel.textContent}"`); return; }
    window.speechSynthesis.cancel();
    const utter  = new SpeechSynthesisUtterance(currentTranslation);
    utter.voice  = voice;
    utter.lang   = voice.lang;
    utter.rate   = 1.5;
    utter.pitch  = 1;
    speakBtn.style.color = "var(--accent)";
    utter.onend  = () => { speakBtn.style.color = ""; };
    window.speechSynthesis.speak(utter);
});
micBtn.addEventListener("click", () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { showToast("Speech recognition not supported in this browser"); return; }
    const recognition    = new SR();
    recognition.lang     = sourceSelect.value;
    recognition.onresult = e => {
        sourceText.value = e.results[0][0].transcript;
        updateCharCount();
        doTranslate();
    };
    recognition.onerror  = () => showToast("Microphone error — please try again");
    micBtn.style.color       = "var(--accent)";
    micBtn.style.borderColor = "var(--accent)";
    recognition.onend = () => {
        micBtn.style.color       = "";
        micBtn.style.borderColor = "";
    };
    recognition.start();
});

// =========================================== QUICK PHRASES ==========================================
phraseChips.forEach(chip => {
    chip.addEventListener("click", () => {
        sourceText.value = chip.dataset.text;
        updateCharCount();
        doTranslate();
    });
});

// ====================================== TOAST ===========================================
function showToast(msg) {
    clearTimeout(toastTimer);
    toast.textContent = msg;
    toast.classList.add("show");
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

// =========================================== INIT ============================================
initTheme();
updateCharCount();
loadLanguages();

})();
