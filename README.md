# LyFind — Campus Lost & Found (LPU Cavite CSA)

A clean, modern web app for reporting, matching, and returning lost items at **LPU Cavite (Center for Student Affairs)**.  
For visual overview slides, see **[LyFind_Website_Showcase.pdf](LyFind_Website_Showcase.pdf)**.

---

## Key Features

- **Sidebar Workspace & Quick Corner Controls:** Responsive sidebar workspace with Light and Dark themes (under **Accessibility** or via the 1-click bottom-right sun/moon toggle).
- **Bottom-Right Demo Switcher (`⋯`):** In Demo mode, click the **three dots (`⋯`)** in the bottom-right corner to switch immediately between **Student**, **Professor**, **Guest**, and **CSA Admin** using sample records in `data/demo.sqlite3`.
- **Google Gemini AI Matching + Caching:** Compares photos, descriptions, and private owner marks via Google AI Studio (`GEMINI_API_KEY`, `store=False` so photos and private clues are not retained) and caches results in `ai_match_cache` so repeated matching runs stay fast and protect API limits. Automatically falls back to local DINOv2/CLIP or typed details when offline.
- **SQLite & Optional MySQL 8.4:** Runs on SQLite out of the box (`--sqlite`), and supports MySQL 8.4 (`--mysql`, snapshot backups, and recovery tools).
- **QR Inventory Labels:** Printable inventory labels and QR codes powered by `segno` (`/inventory/<id>/label` and `/inventory/<id>/qr.png`).
- **24/7 Cloud Hosting (Render Ready):** Ready for Gunicorn/Render via `wsgi.py`, `render.yaml`, and `requirements-web.txt`.

---

## Quick Start (Run Locally)

1. Install **Python 3.10+**, open a terminal in this folder, and install web dependencies:
   ```bash
   python -m venv .venv
   .venv\Scripts\activate
   pip install -r requirements-web.txt
   ```
2. *(Optional for Gemini AI)* Copy `.env.example` to `.env` and add your `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/apikey).
3. Start Demo mode:
   ```bash
   python main.py --demo
   ```
   Open **http://127.0.0.1:8765/** (or pass `--port 8766`). Double-click `START_CSA.bat` on Windows for live desktop launch.

---

## Publish Online 24/7 (Render Blueprint)

1. Push this repo to GitHub (`.env`, `.venv/`, `data/`, and `*.log` stay excluded via `.gitignore`).
2. In **Render → New Blueprint Instance**, select your GitHub repo (`render.yaml` configures Python, Gunicorn, Demo mode, `TRUST_PROXY=1`, and security headers automatically).
3. Add your `GEMINI_API_KEY` in Render Environment Variables and deploy. Full instructions are in [docs/PUBLISH_ONLINE.md](docs/PUBLISH_ONLINE.md).

---

## Project Map

| Category | Key Files & Folders | What They Do |
| --- | --- | --- |
| **Frontend UI** | `static/index.html`, `static/app.js`, `static/style.css`, `static/glass.css`, `static/theme.js`, `static/label.js`, `static/assets/` | Renders all screens, Light/Dark themes, Accessibility settings, bottom-right theme & demo switcher, and label printing. |
| **Backend & AI Engine** | `lyfind/web.py`, `lyfind/gemini_matching.py`, `lyfind/ai_runtime.py`, `lyfind/matching.py`, `lyfind/workflows/` | Handles routes, Gemini multimodal matching & match caching (`ai_match_cache`), local AI fallback, and claim workflows. |
| **Database & Recovery** | `lyfind/database.py`, `lyfind/schema.sql`, `lyfind/migrations.py`, `lyfind/mysql_database.py`, `lyfind/recovery.py` | Manages SQLite (default) and optional MySQL 8.4 storage, schema migrations, and backups. |
| **Launch & Hosting** | `main.py`, `wsgi.py`, `render.yaml`, `requirements-web.txt`, `.env.example` | Starts the server locally (`--demo`, `--live`, `--mysql`) or via Gunicorn/Render. |
| **Tests & Docs** | `tests/`, `docs/PUBLISH_ONLINE.md`, `docs/` | Automated UI, workflow, security, database, and Gemini AI tests plus setup guides. |
