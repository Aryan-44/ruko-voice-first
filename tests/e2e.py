import sys, re, base64, struct, json as _json
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000"
SHOTS = sys.argv[2] if len(sys.argv) > 2 else "."
fails = []

def check(name, cond):
    print(("PASS " if cond else "FAIL ") + name)
    if not cond:
        fails.append(name)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, reduced_motion="reduce")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

    page.goto(BASE)
    check("main screen loads with no .env", page.locator("#chooseLang").is_visible())
    check("key-not-set shown", "key not set" in page.locator("#sttStatus").inner_text())
    page.screenshot(path=f"{SHOTS}/s1_language.png")

    # --- tap-only flow, English: authority + urgency -> STOP
    page.get_by_role("button", name="English").click()
    page.fill("#familyInput", "9876543210")
    page.locator("#startBtn").click()
    check("question 1 shown", "Question 1 of 3" in page.locator("#qLabel").text_content())
    page.evaluate("window.speechSynthesis.cancel()")
    page.locator('.chip[data-signal="authority"]').click()
    page.screenshot(path=f"{SHOTS}/s2_question.png")
    page.locator("#nextBtn").click()
    check("question 2", "Question 2 of 3" in page.locator("#qLabel").text_content())
    page.locator('.chip[data-signal="none"]').click()
    page.locator("#nextBtn").click()
    page.locator('.chip[data-signal="urgency"]').click()
    page.locator("#nextBtn").click()
    page.wait_for_selector("#screen-result:not([hidden])")
    check("2 signals -> STOP screen", page.locator("#verdictTitle").inner_text() == "STOP")
    href = page.locator("#alertFamily").get_attribute("href") or ""
    check("wa.me link has intl number + encoded text", href.startswith("https://wa.me/919876543210?text=") and "%20" in href)
    check("1930 tel link", page.locator("#call1930").get_attribute("href") == "tel:1930")
    check("report text present", "cybercrime.gov.in" in page.locator("#reportBody").inner_text())
    check("disclaimer footer", "not a legal or bank decision" in page.locator("#disclaimer").inner_text())
    page.screenshot(path=f"{SHOTS}/s3_stop.png", full_page=True)

    # --- single weak signal -> UNSURE (never "safe")
    page.locator("#againBtn").click()
    page.locator("#startBtn").click()
    page.evaluate("window.speechSynthesis.cancel()")
    page.locator('.chip[data-signal="prize"]').click()
    page.locator("#nextBtn").click()
    page.locator('.chip[data-signal="none"]').click()
    page.locator("#nextBtn").click()
    page.locator('.chip[data-signal="none"]').click()
    page.locator("#nextBtn").click()
    page.wait_for_selector("#screen-result:not([hidden])")
    check("1 signal -> UNSURE", "NOT SURE" in page.locator("#verdictTitle").inner_text())
    check("no 'safe' verdict text", "is safe" not in page.locator("#verdictText").inner_text().lower().replace("cannot tell if this is safe", ""))
    page.screenshot(path=f"{SHOTS}/s4_unsure.png", full_page=True)

    # --- spoken flow (injected transcript) in Hindi: read-back + confirm yes
    page.locator("#againBtn").click()
    page.locator("#langChip").click()
    page.get_by_role("button", name="हिन्दी").click()
    page.locator("#startBtn").click()
    page.evaluate("window.speechSynthesis.cancel()")
    page.evaluate("window.__ruko.say('मैं सीबीआई से बोल रहा हूँ आपके नाम पर वारंट है', 0.9)")
    page.wait_for_selector("#readback:not([hidden])")
    check("read-back shows transcript", "सीबीआई" in page.locator("#heardText").inner_text())
    page.screenshot(path=f"{SHOTS}/s5_readback_hi.png")
    page.locator("#yesBtn").click()
    check("yes advances to Q2", "2 / 3" in page.locator("#qLabel").text_content())
    page.evaluate("window.speechSynthesis.cancel()")

    # low confidence twice -> tap-only
    page.evaluate("window.__ruko.say('blah blah blah', 0.2)")
    page.wait_for_timeout(200)
    page.evaluate("window.speechSynthesis.cancel()")
    page.evaluate("window.__ruko.say('blah blah blah', 0.2)")
    page.wait_for_timeout(300)
    check("2 unclear answers -> tap-only emphasis", page.evaluate("document.querySelector('#chips').classList.contains('emphasis')"))
    page.locator('.chip[data-signal="otp"]').click()
    page.locator("#nextBtn").click()
    page.evaluate("window.speechSynthesis.cancel()")

    # typed fallback in Q3
    page.fill("#typeInput", "do not tell anyone, do it right now")
    page.locator("#typeSend").click()
    check("typed text ticks chips", page.locator('.chip[data-signal="secret"]').get_attribute("aria-pressed") == "true")
    page.locator("#nextBtn").click()
    page.wait_for_selector("#screen-result:not([hidden])")
    check("Hindi STOP title", page.locator("#verdictTitle").inner_text() == "रुको!")
    page.screenshot(path=f"{SHOTS}/s6_stop_hi.png", full_page=True)
    ls = page.evaluate("localStorage.getItem('ruko:last')")
    check(
        "verdict stored without transcript",
        bool(ls)
        and '"verdict":"STOP"' in ls
        and "CBI" not in ls
        and "सीबीआई" not in ls,
    )

    # --- Telugu + Tamil render, no raw keys
    for label in ["తెలుగు", "தமிழ்"]:
        page.locator("#langChip").click()
        page.get_by_role("button", name=label).click()
        page.locator("#startBtn").click()
        page.evaluate("window.speechSynthesis.cancel()")
        check(f"{label} question renders", len(page.locator("#qText").inner_text()) > 10)
        page.screenshot(path=f"{SHOTS}/s7_{'te' if label=='తెలుగు' else 'ta'}.png")

    page.locator("#langChip").click()
    page.get_by_role("button", name="English").click()
    page.locator("#sampleBtn").click()
    check("sample badge shown", page.locator("#sampleBadge").is_visible())
    page.wait_for_selector("#screen-result:not([hidden])", timeout=60000)
    check("sample scam ends in STOP", page.locator("#verdictTitle").inner_text() == "STOP")
    why = page.locator("#whyList").inner_text()
    check("sample reasons listed", "OTP" in why and "Tell no one" in why)
    check("what-to-say line shown", "call back myself" in page.locator("#sayLine").inner_text())
    page.screenshot(path=f"{SHOTS}/s8_sample_result.png", full_page=True)
    page.locator("#againBtn").click()
    check("sample flag still set on result screen", page.evaluate("window.__ruko.state.sample") is True)
    page.locator("#startBtn").click()
    check("sample flag cleared by Start", page.evaluate("window.__ruko.state.sample") is False and page.locator("#sampleBadge").is_hidden())
    page.evaluate("speechSynthesis.cancel()")
    page.reload()

    page.wait_for_function(
        "() => !document.querySelector('#screen-lang').hidden || "
        "!document.querySelector('#screen-intro').hidden"
    )
    check(
        "last verdict persists after reload",
        page.evaluate("localStorage.getItem('ruko:last')") is not None,
    )
    saved_lang = page.evaluate("localStorage.getItem('ruko:lang')")
    saved_family = page.evaluate("localStorage.getItem('ruko:family')")
    check(
        "language and family phone persist",
        saved_lang == "en" and saved_family == "919876543210",
    )

    # --- unsupported-browser banner & hidden WhatsApp action without phone
    ctx2 = b.new_context(viewport={"width": 390, "height": 844})
    pg2 = ctx2.new_page()
    pg2.add_init_script(
        "delete window.SpeechRecognition; "
        "delete window.webkitSpeechRecognition;"
    )
    pg2.goto(BASE)

    check(
        "Chrome banner when no SpeechRecognition",
        "Chrome" in pg2.locator("#banner").inner_text()
    )

    pg2.get_by_role("button", name="English").click()
    pg2.locator("#startBtn").click()

    check(
        "mic hidden, tapping still works",
        pg2.locator("#micBtn").is_hidden()
        and pg2.locator("#chips .chip").count() == 4
    )

    for _ in range(3):
        pg2.locator('.chip[data-signal="none"]').click()
        pg2.locator("#nextBtn").click()

    pg2.wait_for_selector("#screen-result:not([hidden])")
    check(
        "WhatsApp action hidden without a configured phone",
        pg2.locator("#alertFamily").is_hidden()
        and pg2.locator("#alertFamily").get_attribute("href") is None
    )
    ctx2.close()

    # --- server voice fallback (mocked Sarvam)
    wav = b"RIFF" + struct.pack("<I", 36 + 800) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 1, 1, 8000, 16000, 2, 16) + b"data" + struct.pack("<I", 800) + b"\x00" * 800
    calls = []
    ctx3 = b.new_context(viewport={"width": 390, "height": 844})
    pg3 = ctx3.new_page()
    pg3.route("**/api/config", lambda r: r.fulfill(json={"stt_available": True, "tts_available": True, "stt_status": "ready"}))
    def tts_route(r):
        calls.append(_json.loads(r.request.post_data))
        r.fulfill(json={"audio": base64.b64encode(wav).decode(), "mime": "audio/wav"})
    pg3.route("**/api/tts", tts_route)
    pg3.goto(BASE)
    pg3.get_by_role("button", name="తెలుగు").click()
    pg3.locator("#startBtn").click()
    pg3.wait_for_timeout(2500)
    check("Telugu question requested from /api/tts", len(calls) >= 1 and calls[0]["language"] == "te-IN" and len(calls[0]["text"]) > 10)
    check("no 'no voice' banner when server voice is ready", pg3.locator("#banner").is_hidden())
    ctx3.close()

    check("no JS errors", not [e for e in errors if "speech" not in e.lower()])
    if errors:
        print("console:", errors[:5])
    b.close()

print("\nFAILED:" if fails else "\nALL PASSED", fails if fails else "")
sys.exit(1 if fails else 0)