# Push & submit instructions (for Arai)

Everything is built and committed locally in this folder. Three things only you can do: create the GitHub repo, upload the video, and submit on Devpost. **Deadline: Mon 21 Dec 2026, 12:00 Asia/Barnaul.**

## 1. Create the GitHub repo and push

Create a **public** repo named `sortwise` at https://github.com/new (no README/.gitignore — this folder already has them), then run:

```bash
cd ~/workspace/arbiter-sortwise
git remote add origin https://github.com/RaysArys/sortwise.git
git branch -M main
git push -u origin main
```

(If you use SSH: `git@github.com:RaysArys/sortwise.git`.)

Optional live demo via GitHub Pages: repo **Settings → Pages → Deploy from branch → main / (root)**. The app URL will be `https://raysarys.github.io/sortwise/`.

## 2. Upload the demo video

Upload `demo.mp4` (2:42) to YouTube (unlisted is fine) or Vimeo. Title/description suggestions are in `VIDEO_SCRIPT.md`. Copy the video URL.

## 3. Submit on Devpost

1. Go to https://arbiter-hacks-v1.devpost.com/ and click **Join hackathon** (if not joined yet).
2. **Enter a submission** → choose **Theme Track (Rethinking Waste)** — one track only.
3. Paste from `SUBMISSION.md`: project name, tagline, description, theme paragraph, built-with list.
4. Add links: GitHub repo URL, YouTube/Vimeo video URL, live demo URL (optional).
5. Add the AI disclosure line from `SUBMISSION.md` if the form asks.
6. Submit before the deadline. A submission missing the repo link or the video is ineligible — double-check both fields are filled.

## Quick local check before submitting

```bash
npm test     # 20 tests should pass
npm start    # open http://localhost:8080 and click through search → detail → log → dashboard
```
