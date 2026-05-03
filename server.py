import os
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

# Load .env (for my local development)
load_dotenv()
app = Flask(__name__, static_folder=".", static_url_path="")
CORS(app)

# ── LibreTranslate config ──────────────────────────────────────────
# Local (via .env): http://127.0.0.1:5000
# Production fallback: public API
LT_URL = os.getenv(
    "LIBRETRANSLATE_URL",
    "https://libretranslate.de"
)
LT_APIKEY = os.getenv("LIBRETRANSLATE_APIKEY", "") 

def lt_post(endpoint, payload):
    """Helper — POST to LibreTranslate and return parsed JSON."""
    if LT_APIKEY:
        payload["api_key"] = LT_APIKEY
    response = requests.post(
        f"{LT_URL}{endpoint}",
        json=payload,
        timeout=10,
    )
    response.raise_for_status()
    return response.json()

# ── Routes ────────────────────────────────────────────────────────
@app.route("/")
def index():
    return app.send_static_file("index.html")

@app.route("/translate", methods=["POST"])
def translate_text():
    data = request.get_json()
    text = data.get("text", "").strip()
    source_lang = data.get("source", "auto")
    target_lang = data.get("target", "es")
    if not text:
        return jsonify({"error": "No text provided"}), 400
    if len(text) > 5000:
        return jsonify({"error": "Text exceeds 5000 character limit"}), 400
    try:
        result = lt_post("/translate", {
            "q": text,
            "source": source_lang,
            "target": target_lang,
            "format": "text",
        })
        return jsonify({
            "translatedText": result.get("translatedText", ""),
            "detectedSourceLang": result.get("detectedLanguage", {}).get("language"),
            "confidence": result.get("detectedLanguage", {}).get("confidence", 1.0),
            "input": text,
        })
    except Exception as e:
        print("Translation failed:", e)

        # user-friendly fallback response
        return jsonify({
            "translatedText": "⚠️ Translation service unavailable. Try again later.",
            "detectedSourceLang": None,
            "confidence": 0,
            "input": text
        })

@app.route("/detect", methods=["POST"])
def detect_language():
    data = request.get_json()
    text = data.get("text", "").strip()
    if not text:
        return jsonify({"error": "No text provided"}), 400
    try:
        results = lt_post("/detect", {"q": text})
        top = results[0] if results else {}
        return jsonify({
            "language": top.get("language"),
            "confidence": top.get("confidence"),
        })
    except Exception as e:
        print("Detection failed:", e)
        # Fallback, so app doesn't crash
        return jsonify({
            "language": None,
            "confidence": 0
        })


@app.route("/languages", methods=["GET"])
def list_languages():
    """Proxy LibreTranslate's /languages endpoint to frontend."""
    try:
        resp = requests.get(f"{LT_URL}/languages", timeout=5)
        resp.raise_for_status()
        data = resp.json()
        # If valid response from API
        if isinstance(data, list) and len(data) > 0:
            return jsonify(data)
        # If response is weird → trigger fallback
        raise Exception("Invalid API response")
    except Exception as e:
        print("Languages API failed:", e)  # helpful for logs
        # FALLBACK (always works)
        return jsonify([
            {"code": "en", "name": "English"},
            {"code": "es", "name": "Spanish"},
            {"code": "fr", "name": "French"},
            {"code": "de", "name": "German"},
            {"code": "hi", "name": "Hindi"},
            {"code": "ar", "name": "Arabic"},
            {"code": "zh", "name": "Chinese"},
            {"code": "ja", "name": "Japanese"},
            {"code": "ru", "name": "Russian"},
            {"code": "pt", "name": "Portuguese"}
        ])


# ── Run Server ────────────────────────────────────────────────────
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    app.run(host="0.0.0.0", port=port)

