# ⚡ ResumeIQ — AI Resume Analyzer

> An AI-powered resume analyzer that gives you an ATS compatibility score, keyword gap analysis, grammar suggestions, and actionable improvements — powered by Google Gemini.

---

## ✨ Features

- **ATS Score (0–100)** — Know exactly how ATS-friendly your resume is
- **Resume Summary** — AI-written overview of your profile
- **Strengths & Weaknesses** — What's working and what's not
- **Missing Keywords** — Keywords you need to add for your target role
- **Grammar / Tone Check** — Catch issues that undermine credibility
- **Improvement Suggestions** — Ordered, actionable steps
- **Final Recommendation** — One clear next step
- **Job Description Targeting** — Paste a JD for targeted keyword analysis
- **PDF & DOCX Upload** — Parse files directly (no manual copy-paste)
- **Analysis History** — All past analyses stored in your browser
- **Export as PDF** — Download your report via browser print

---

## 🛠 Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| AI | Google Gemini 2.0 Flash API |
| File Parsing | PDF.js (CDN), Mammoth.js (CDN) |
| Storage | Browser LocalStorage |
| Deployment | GitHub Pages |

---

## 🚀 Installation

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/AI-Resume-Analyzer.git
cd AI-Resume-Analyzer
```

### 2. Open locally

Just open `index.html` in any modern browser — no build step, no npm install.

```bash
# Or use a simple local server
npx serve .
# or
python -m http.server 8000
```

### 3. Deploy to GitHub Pages

1. Push to GitHub
2. Go to **Settings → Pages**
3. Set source to `main` branch, `/ (root)` folder
4. Your site will be live at `https://YOUR_USERNAME.github.io/AI-Resume-Analyzer`

---

## 🔑 Gemini API Setup

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Click **Create API Key**
3. Copy the key
4. Open the app → enter your key in the prompt modal
5. Your key is saved in your browser only — never sent to any server

> **Free tier**: Gemini Flash has a generous free quota (15 requests/min, 1M tokens/day)

---

## 📁 Project Structure

```
AI-Resume-Analyzer/
│
├── index.html          # Landing page
├── analyzer.html       # Main analyzer page
│
├── css/
│   ├── style.css       # Shared styles + landing page
│   └── analyzer.css    # Analyzer page styles
│
├── js/
│   ├── app.js          # Shared utilities (toast, etc.)
│   ├── analyzer.js     # Analyzer page controller
│   ├── gemini.js       # Gemini API integration
│   ├── storage.js      # LocalStorage management
│   └── pdf.js          # File parsing + PDF export
│
├── assets/
│   └── icons/
│
└── README.md
```

---

## 🔮 Future Improvements

- [ ] Spring Boot backend + MySQL for server-side storage
- [ ] User authentication (JWT)
- [ ] Resume templates & editor
- [ ] Multi-resume comparison
- [ ] Role-specific keyword databases
- [ ] Cover letter generator
- [ ] LinkedIn profile analysis

---

## 📄 License

MIT — free for personal and commercial use.

---

*Built by Anuragh · Powered by Google Gemini AI*
