# Ruko demo video script (target 2:45, hard limit 3:00)

Record on your laptop in **Chrome** with the mic on (OBS, or Win+G / Mac Cmd+Shift+5). Make the browser window phone-shaped
(about 420 px wide) or use Chrome DevTools device mode. Speak slowly. Upload to **YouTube** as Public or Unlisted (Vimeo/Drive are rejected).
Do one full practice take first: Chrome's speech recognition needs internet and sometimes mishears; if it does, say "No" and repeat (that is a good demo moment too).

| Time | On screen | Say (voice-over) |
|---|---|---|
| 0:00–0:20 | Deck slide 2 (the 1,03,488 figure) | "Last year, over a lakh senior citizens in India reported cyber fraud. The scammer's weapon is pressure: 'you will be arrested, pay now, tell no one.' Ruko is a pause button you can talk to." |
| 0:20–0:35 | Terminal: `docker compose up`, then browser at localhost:8000, language screen. Point at "key not set". | "Ruko runs with one command and needs no keys. Four languages. I'll use Hindi." |
| 0:35–1:20 | Hindi, tap Start. Ruko asks Q1 aloud. | (Answer in Hindi, out loud) **Q1:** "एक आदमी बोल रहा है कि वो सीबीआई से है और मेरे नाम पर वारंट है।" Screen shows the read-back. Say **"हाँ"**. |
| 1:20–1:50 | Q2 then Q3 | **Q2:** "वो मुझसे OTP और पैसे माँग रहा है।" Say "हाँ". **Q3:** "वो कह रहा है किसी को मत बताना और अभी तुरंत करो।" Say "हाँ". |
| 1:50–2:10 | Red **STOP** screen, Ruko speaks the verdict | "Ruko reads the answer back, then gives a clear verdict out loud and on screen. An OTP request is an instant STOP. It uses simple rules, not a guess, so the same words always give the same answer. And it never says 'safe'." |
| 2:10–2:30 | Tap **Alert my family** (WhatsApp opens pre-filled), then show **How to report: 1930** | "One tap sends my family a ready message with the reasons. And if money is already gone, the 1930 helpline is right here." |
| 2:30–2:45 | Switch to English, tap-only on a weak signal → amber **NOT SURE. WAIT.**; then the deck's closing slide | "If voice fails, Ruko falls back to tapping and typing. A weak signal gives 'not sure, wait', never 'safe'. Ruko: stop, check, before you pay." |

**Backup lines if recognition mishears:** type the sentence in the "Or type here" box, or tap the boxes. Do not fake the result; the typed path is real.

**Tip:** if the mic misbehaves while recording, use the **Try a sample scam (demo)** button for the 1:20–2:10 part. It runs the same flow with no microphone, and the on-screen badge says it is a demo, so say "this is the built-in demo" in the voice-over.

**Add at 2:00:** after the STOP screen, point at the **What to say to the caller** box: "Ruko also gives me one sentence to say, so I can hang up calmly."
