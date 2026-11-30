# Ruko — pause before you pay

**A voice-first "pause line" for people who are being pressured to send money or share codes.**
Someone is on the phone saying you will be arrested, or your bank account is frozen, and you must pay *now*.
Ruko asks you three short questions in your own language (Hindi, Telugu, Tamil or English), reads your answer back,
and tells you to **STOP** or to **WAIT** — with one tap to alert your family and the number to report fraud (1930).

Built for the Scaler × Wispr *India Runs on Voice* hackathon · Theme: **Everyday access for all** · Team **The Outliers**.

## Run it (one command, no keys needed)

```bash
docker compose up
```

Open **http://localhost:8000** in **Chrome** (voice input uses Chrome's speech recognition; microphone works on `localhost`).
The main screen works with **no `.env` file and no API keys**.

No Docker? `pip install -r app/requirements.txt && uvicorn app.main:app --port 8000`

### Optional key (Sarvam AI voice fallbacks)
Copy `.env.example` to `.env` to enable two optional fallbacks. Without a key the UI shows **"key not set"** and everything else still works. Never commit a real key.
- **Text-to-speech** (`/api/tts`): if the device has no Telugu/Tamil/Hindi voice installed, Ruko asks Sarvam to speak the question and verdict instead of staying silent.
- **Speech-to-text** (`/api/stt`): for browsers with no built-in speech recognition.

**Telugu/Tamil silent on your computer?** Browsers speak with voices installed on the device. On Windows add them in *Settings > Time & language > Speech > Add voices*, or use an Android phone with Chrome (Google Text-to-speech). Otherwise Ruko shows the text and plays a chime, and the optional Sarvam key fixes it on any device.

## The one core flow

1. Pick a language (हिन्दी / తెలుగు / தமிழ் / English).
2. Ruko asks 3 questions **out loud** and listens: *Who do they say they are? What do they want you to do? How are they pressuring you?*
3. After each answer Ruko **reads it back** and asks "Is that right?" — say *yes/no* (haan/nahi, avunu/kaadu, aama/illai) or tap.
4. Verdict screen, spoken and written:
   - **STOP** (red) — if the answer mentions an OTP/PIN/Aadhaar request, a remote-control app, a transfer to a "safe/unknown" account, **or any 2 warning signs**.
   - **NOT SURE. WAIT.** (amber) — anything else. **Ruko never says "safe".**
5. Ruko speaks **why** it said STOP and gives a **sentence to say to the caller** ("I will check with my family and call back myself.").
6. **Alert my family** (pre-filled WhatsApp message), **Call my family**, **How to report** (call **1930**, cybercrime.gov.in).

### Demo without a microphone
Tap **"Try a sample scam (demo)"** on the start screen: a scripted scam plays through the real flow (questions, read-back, scoring, verdict) with no mic, in any language.

### It still works when voice fails
Unclear speech (low confidence) → asked once more → then tap-only. Silence for 6 s → question repeats; 12 s → "Call my family" pulses; at 15 s, listening stops and tap/type fallback is offered.
Every question also has tap boxes and a typing field. No speech voice for the language → written text + a chime.
Unsupported browser → "Please use Chrome for voice mode" banner, tap/type still works.

## How the scorer works (no AI, no guessing)
`app/static/rules.js` + `keywords.js`: 9 warning signs, 1 point each — claims to be police/CBI/customs/court/bank/TRAI · arrest/warrant/parcel/drugs ·
money demand · OTP/PIN/Aadhaar/card request · remote app/APK · stay on the video call · tell no one · do it now · prize/refund/big returns.
Keywords are matched in native script **and** Latin spellings (Hinglish/Tenglish/Tanglish). Same words → same verdict, every time.

## Privacy
No audio or transcript is stored by Ruko. The last verdict (STOP / NOT SURE + date), selected language, and validated family mobile number are saved in the browser's localStorage on this device. Clear site data to remove them.
In Chrome, speech recognition is performed by Chrome's own speech service (audio is sent to Google by the browser, not by Ruko).

## Tests
```bash
node --test tests/rules.test.mjs     # scorer, 4 languages, yes/no parsing, translation completeness
pytest tests/test_api.py             # backend: no .env, key not set, key never leaked
python3 tests/e2e.py                 # Playwright, run while the app is up on :8000
```

## Known limits (honest list)
- Ruko gives **a warning, not a legal or bank decision**, and cannot detect every scam.
- Telugu and Tamil text is a first draft and needs native-speaker review.
- Voice input needs Chrome (Android/desktop) and internet; iPhone Safari falls back to tap/type.
- Keyword matching can miss unusual phrasing; the read-back and tap boxes are there for that reason.
- The optional Sarvam fallbacks follow Sarvam's published API but are tested here only against a mock, not a live key.
- Not yet tested with real senior citizens — the first pilot is the next step.

## Layout
```
app/main.py            FastAPI: serves the app, /api/config, optional /api/stt
app/static/            index.html, style.css, app.js, rules.js, keywords.js, translations.js
tests/                 rules, API and browser tests
Dockerfile · docker-compose.yml · .env.example
```
