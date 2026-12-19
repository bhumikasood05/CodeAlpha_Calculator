# ObsidianCalc — Precision Calculator

A sleek, responsive **Basic & Scientific Calculator** built with **semantic HTML5**, **modern CSS3**, and **Vanilla JavaScript (ES6+)** for the **CodeAlpha Frontend Development Internship (Task 2)**.

Designed with a **safe custom expression parser (zero `eval()` / `new Function()`)**, real-time result preview, full keyboard support with visual key feedback, dark/light themes, and persistent calculation history (`localStorage`).

---

## Live Demo

- **Live Site:** https://bhumikasood05.github.io/CodeAlpha_Calculator/ *(verified `HTTP 200` on desktop & mobile)*

---

## Features

- **Core Arithmetic:** Addition (`+`), subtraction (`−`), multiplication (`×`), division (`÷`), percentage (`%`), decimals, sign toggle (`±`), All Clear (`AC`), and smart Backspace (`⌫`).
- **Safe Expression Parser (No `eval()`):** Custom **Tokenizer → Shunting-Yard → RPN Evaluator** pipeline supporting:
  - Proper operator precedence (**BODMAS / PEMDAS**): `2 + 3 × 4 = 14`
  - Implicit multiplication: `2(3+4) = 14`, `2π`, `(2+3)(4+5) = 45`
  - Floating-point precision cleanup: `0.1 + 0.2 = 0.3` (no `0.30000000000000004`)
  - Friendly non-crashing errors (`Cannot divide by zero`, `Invalid root`, `Check parentheses`)
- **Real-Time Preview:** Live expression evaluation appears cleanly beneath the active input before pressing `=`.
- **Collapsible Scientific Mode:** Toggle `sin`, `cos`, `tan`, `√`, `x²`, `xʸ`, `log`, `π`, `(`, `)` plus a **`DEG` / `RAD`** angle unit switch without cluttering Basic mode.
- **Persistent History (`localStorage`):** Saves your last 25 calculations privately in the browser — click any entry to reuse its result, or clear with one click. Adapts into a clean drawer on mobile screens.
- **Dark & Light Themes:** Refined obsidian-and-gold default dark mode paired with a warm editorial light theme, persisted in `localStorage`.
- **Full Keyboard Support:** Tactile press feedback mirrors your keyboard on screen.
- **One-Click Copy:** Copy the active result to your clipboard with toast confirmation.
- **Accessibility:** Semantic landmarks, `<output aria-live="polite">`, descriptive ARIA labels, `:focus-visible` outlines, and `@media (prefers-reduced-motion: reduce)`.

---

## Keyboard Shortcuts

| Key | Action |
| :---: | :--- |
| `0–9` | Enter digits |
| `.` | Decimal point |
| `+` `-` `*` `/` `^` | Arithmetic & power operators |
| `%` | Convert current number to percentage |
| `(` `)` | Parentheses |
| `Enter` / `=` | Evaluate expression |
| `Backspace` | Delete last digit or full function token |
| `Escape` | All Clear (`AC`) |

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Markup | Semantic HTML5 + ARIA attributes |
| Styling | CSS3 (Custom Properties, Grid, Flexbox, Dark/Light Themes, Media Queries) |
| Logic | Vanilla JavaScript (ES6+, Shunting-Yard Parser, Event Delegation, `localStorage`) |

Zero React, Bootstrap, Tailwind CSS, or third-party math libraries.

---

## Folder Structure

```text
CodeAlpha_Calculator/
│
├── assets/
│   └── screenshots/   # Desktop dark, scientific, light & mobile previews
│
├── index.html         # Semantic layout, display, keypad & history panel
├── style.css          # Dark/light theme tokens, CSS Grid keypad & responsive rules
├── script.js          # Safe RPN expression parser, state, history & keyboard logic
├── README.md          # Project documentation
└── .gitignore         # OS and editor ignores
```

---

## Getting Started (Run Locally)

1. **Clone or download the repository:**
   ```bash
   git clone https://github.com/<your-username>/CodeAlpha_Calculator.git
   cd CodeAlpha_Calculator
   ```
2. **Open in the browser:**
   - Double-click `index.html`, **or**
   - Run a local static server:
     ```bash
     python -m http.server 8000
     ```
     Then visit `http://localhost:8000`.

---

## Screenshots

### Dark Theme — Basic Mode & History
![ObsidianCalc Dark Theme Basic Mode](assets/screenshots/desktop-dark.png)

### Light Theme — Scientific Mode (`DEG` / `RAD`)
![ObsidianCalc Light Theme Scientific Mode](assets/screenshots/scientific-light.png)

### Mobile Responsive Layout (`390 × 844`)
<img src="assets/screenshots/mobile-view.png" alt="ObsidianCalc Mobile Responsive Layout" width="300">

---

## Deploying to GitHub Pages

1. Push this repository to GitHub named `CodeAlpha_Calculator`.
2. Open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch** → **`main`** → **`/ (root)`** → **Save**.
4. Verify the live URL after 1–2 minutes and update the **Live Demo** section above.

---

## Internship Attribution

Developed as **Task 2 — Calculator** for the **CodeAlpha Frontend Development Internship**.
