"""Builds docs/Ruko_pitch_deck.pdf. Needs the app running on :8000 and Playwright."""
import pathlib
from playwright.sync_api import sync_playwright
D = pathlib.Path(__file__).parent
BASE = "http://localhost:8000"

def shots(b):
    ctx = b.new_context(viewport={"width": 390, "height": 780}, device_scale_factor=2, reduced_motion="reduce")
    p = ctx.new_page(); p.goto(BASE)
    p.get_by_role("button", name="English").click(); p.locator("#startBtn").click()
    p.evaluate("speechSynthesis.cancel()")
    p.evaluate("window.__ruko.say('He says he is from the police and my parcel has drugs', 0.9)")
    p.wait_for_selector("#readback:not([hidden])"); p.evaluate("speechSynthesis.cancel()")
    p.evaluate("document.querySelector('#banner').hidden=true")
    p.screenshot(path=str(D/"img/readback.png"))
    p.locator("#yesBtn").click(); p.evaluate("speechSynthesis.cancel()")
    p.locator('.chip[data-signal="otp"]').click(); p.locator('.chip[data-signal="remote"]').click()
    p.screenshot(path=str(D/"img/question.png"))
    p.locator("#nextBtn").click(); p.evaluate("speechSynthesis.cancel()")
    p.locator('.chip[data-signal="urgency"]').click(); p.locator("#nextBtn").click()
    p.wait_for_selector("#screen-result:not([hidden])"); p.evaluate("speechSynthesis.cancel()")
    p.evaluate("document.querySelector('#banner').hidden=true")
    p.screenshot(path=str(D/"img/stop.png"))
    p.locator("#againBtn").click(); p.locator("#startBtn").click(); p.evaluate("speechSynthesis.cancel()")
    p.locator('.chip[data-signal="prize"]').click(); p.locator("#nextBtn").click()
    p.locator('.chip[data-signal="none"]').click(); p.locator("#nextBtn").click()
    p.locator('.chip[data-signal="none"]').click(); p.locator("#nextBtn").click()
    p.wait_for_selector("#screen-result:not([hidden])"); p.evaluate("speechSynthesis.cancel()")
    p.evaluate("document.querySelector('#banner').hidden=true")
    p.screenshot(path=str(D/"img/unsure.png"))
    p.locator("#langChip").click(); p.get_by_role("button", name="हिन्दी").click(); p.locator("#startBtn").click()
    p.evaluate("speechSynthesis.cancel()"); p.evaluate("document.querySelector('#banner').hidden=true")
    p.screenshot(path=str(D/"img/hindi.png"))

with sync_playwright() as pw:
    b = pw.chromium.launch(); shots(b)
    pg = b.new_page(); pg.goto((D/"deck.html").as_uri())
    pg.pdf(path=str(D/"Ruko_pitch_deck.pdf"), width="1280px", height="720px", print_background=True)
    b.close()
print("ok")
