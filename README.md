# LinguaFlow — Language Translation Tool
A modern web-based language translation tool built using **HTML, CSS, JavaScript, and Python (Flask)**.
It supports multiple languages, speech output, and a clean glassmorphism UI.

## Features
* Translate between multiple languages
* Text-to-speech output (with language support check)
* Copy translated text
* Clean glassmorphism UI
* Fast and responsive interface

## Tech Stack
    Frontend:
    * HTML
    * CSS (Glassmorphism UI)
    * JavaScript
    Backend:
    * Python (Flask)
    * LibreTranslate API
    Deployment:
    * Frontend: GitHub Pages
    * Backend: Render

## Project Structure
    ├── index.html
    ├── style.css
    ├── script.js
    ├── server.py
    ├── requirements.txt
    └── README.md

## How to Run Locally
    1. Clone the repository
    ```
    git clone https://github.com/your-username/your-repo-name.git
    cd your-repo-name
    ```
    2. Install dependencies
    ```
    pip install -r requirements.txt
    ```
    3. Start LibreTranslate (optional for local)
    ```
    libretranslate --host 0.0.0.0 --port 5000
    ```
    4. Run Flask server
    ```
    python server.py
    ```
    5. Run frontend
    ```
    python -m http.server 5500
    ```
    Open in browser:
    ```
    http://127.0.0.1:5500
    ```

## Notes
* Browser text-to-speech may not support all languages
* Public LibreTranslate API may have rate limits
* For best performance, use local LibreTranslate

## Important Note on Translation Service
This project uses public LibreTranslate instances for translation.
These servers may occasionally be unavailable due to rate limits or downtime.
To ensure a smooth user experience, fallback handling has been implemented so the application remains functional even if the translation service is temporarily unavailable.

## Future Improvements
* Searchable language dropdown
* Language flags UI
* Voice input (speech recognition)
* Better voice synthesis (external APIs)
* Mobile responsiveness improvements

## Author
       **Dishari Paul**

## Acknowledgements
* LibreTranslate API
* Flask
* Web Speech API

## License
This project is for educational and internship purposes.

