# Engr. Jun Esma — Personal Advisor Website

A responsive static website for Engr. Jun Esma, Senior Agency Manager at Sun
Life Grepa Financial, Inc. It uses plain HTML, CSS and JavaScript with no build
step or runtime dependencies.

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

Google Fonts and supporting editorial photography load from external URLs.
The advisor portrait is stored at `assets/img/jun-esma-headshot.jpg`.

## Consultation form

The form validates required fields in the browser and prepares an email draft
to `junesma2020@gmail.com` using the visitor's default email app. It does not
send, collect or store data on a server. Plan-detail links preselect the
relevant topic on the consultation page.

## Styling and behavior

- `css/styles.css` defines the responsive deep-navy, muted champagne and cool
  slate design system, with Playfair Display headings and Inter body text.
- `js/main.js` handles the mobile menu, calm scroll reveals, current year,
  plan-topic preselection and email-draft handoff.
