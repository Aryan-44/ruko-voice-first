# Round 2 submission checklist (deadline: Mon 30 Nov 2026, 11:59 pm IST; submit is FINAL)

## Before you submit
- [ ] On your own computer (Docker Desktop running): clone a fresh copy, run `docker compose up`, open http://localhost:8000 in Chrome. Main screen must load with **no .env**. (Not testable in my workspace: Docker Hub is blocked there.)
- [ ] Test once on an Android phone in Chrome (use the live link, or your laptop's LAN IP). Mic needs https or localhost.
- [ ] Have a Telugu and a Tamil speaker check the translations in `app/static/translations.js` and `keywords.js` (even 10 minutes helps).
- [ ] Add your two teammates' names on the deck title and closing slide (`docs/deck.html`, then `python3 docs/make_deck.py`), or tell me and I will.
- [ ] Open the Round 2 FAQ and read the part about **third-party dependencies**: my screenshot was cut off after "with". Slide 7 covers name, purpose, key/cost and fallback; add anything the FAQ asks for.

## Submit
- [ ] Create a **public** GitHub repo, push this folder. Confirm `.env` is NOT in it (only `.env.example`). Keep it public at least until results on 2 Dec (until Round 3 ends if shortlisted).
- [ ] Record the demo (docs/DEMO_SCRIPT.md), upload to YouTube (Public or Unlisted, 3:00 or less).
- [ ] PDF deck: `docs/Ruko_pitch_deck.pdf`.
- [ ] Optional live link: only if a public URL runs this same prototype, self-hosted.
- [ ] Paste repo link + YouTube link, upload PDF, **verify, then submit once**. If checks fail it returns to draft with an email.
