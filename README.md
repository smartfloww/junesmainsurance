# Engr. Jun Esma — Personal Advisor Website

A responsive static website for Engr. Jun Esma, a financial adviser with 30+
years of experience. It uses plain HTML, CSS and JavaScript with no build step
or runtime dependencies.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Personal introduction, approach and plan preview |
| `plans.html` | Overview of three planning areas |
| `life-protection.html` | Life insurance protection details |
| `health.html` | Health insurance details |
| `retirement.html` | Retirement and savings details |
| `about.html` | Advisor story and credentials |
| `blog.html` | Intentional insights-coming-soon page |
| `book.html` | Direct contact information and consultation request form |

## Preview

Open `index.html` directly, or serve this folder locally:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

Editorial photography loads from external URLs. The advisor portrait is stored
at `assets/img/jun-esma-headshot.jpg`.

## Consultation form

The form validates required fields in the browser and prepares an email draft
to `junesma2020@gmail.com` using the visitor's default email app. It does not
send, collect or store data on a server. Plan-detail links preselect the
relevant topic on the consultation page.

## Styling and behavior

- `css/styles.css` defines a responsive palette of softened blue, muted yellow
  and cool neutrals with Arial typography.
- `js/main.js` handles the mobile menu, current year,
  plan-topic preselection and email-draft handoff.
