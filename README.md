# SeminarHub – College Seminar Registration Portal

A responsive website where college students can browse seminars, register for them and manage their registrations. Built with HTML, CSS and vanilla JavaScript, with no backend or database.

## Features

- Six seminar cards with illustrations, speaker, date, time, venue and category
- Category filters: All, Technology, Development, Security, Business, Career
- Register buttons that pre-select the seminar in the form
- Validation with clear messages for every field
- Past dates blocked, both in the date picker (`min`) and on submit
- Registration date also limited to on or before the seminar date
- Duplicate registration check (same register number and seminar)
- Success notification, confirmation card and unique registration ID
- My Registrations saved with `localStorage`
- Cancellation with a confirmation dialog
- Mobile navigation, smooth scrolling, keyboard-friendly controls

## Technologies Used

- HTML5 (semantic elements)
- CSS3 (Grid, Flexbox, media queries)
- JavaScript (ES2020, event listeners, localStorage)
- Inline SVG icons and illustrations
- Google Fonts (system fonts are used when offline)

## Installation and Execution

1. Download or clone the project.
2. Open the `SeminarHub` folder.
3. Double-click `index.html`.

Or run a local server and open http://localhost:8000:

```bash
python -m http.server 8000
```

## Project Structure

```
SeminarHub/
├── index.html
├── style.css
├── script.js
└── README.md
```

## Screenshots

_Add screenshots here: home page, seminar cards, registration form, confirmation, My Registrations, mobile view._

## GitHub Upload Instructions

1. Create a new, empty repository on GitHub (do not add a README there).
2. Open a terminal inside the `SeminarHub` folder.
3. Run these commands, replacing `YOUR_GITHUB_REPOSITORY_URL` with your repository's URL:

```bash
git init
git add .
git commit -m "Initial commit - SeminarHub"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

## Notes and Limitations

- Data stays in one browser on one device. The "Registered students" count reflects that browser only.
- There are no user accounts; the Register/Login button opens the registration form.
- Validation runs in the browser. A real deployment would also validate on a server.
- Phone validation expects an Indian mobile number (optional +91).
- Registration closes automatically after a seminar's date. To reuse the project later, update the dates in `index.html`.
- Contact details are samples, and social icons link to the platforms' home pages.
