# World Clock and Alarm

> Web Development Project | B.Sc. Semester III | 2025 Batch

## Live Demo
- Netlify: (add link after deploy)
- Vercel: (add link after deploy)

## Team
| Name | Work |
|---|---|
| J Christy Kiruba | (fill) |

## Problem Statement
See the time in other cities and set reliable alarms in the browser, without installing anything.

## Features
- [x] Analog clock (SVG, smooth second hand) and digital clock, 12/24 hour
- [x] World clock with 38 cities, UTC offset, day/night, add/remove/reorder, own city pinned
- [x] 24-hour meeting strip
- [x] Multiple alarms, weekday repeat, on/off, edit, label, 4 sounds
- [x] Full-screen ringing overlay, snooze 5/10 min, dismiss
- [x] Missed-alarm notice
- [x] 4 themes, full screen desk mode, settings saved in localStorage
- [x] Keyboard: 1/2/3, H, T, F, and S/D while ringing

## Tech Stack
HTML5, CSS3 (Grid, Flexbox, custom properties), vanilla JavaScript, Web Audio, localStorage. No libraries.

## Screenshots
| Clock | World | Alarm ringing |
|---|---|---|
| ![Clock tab](assets/images/clock.png) | ![World tab](assets/images/world.png) | ![Ringing alarm](assets/images/ringing.png) |

## Folder Structure
    index.html
    css/      style.css, responsive.css
    js/       app.js, storage.js, ui.js, alarm.js, audio.js, cities.js
    assets/   icons, images
    docs/     proposal.md

## How to Run Locally
Open `index.html` in Chrome (or use VS Code Live Server).

## API Used
None. Time zones come from the browser's `Intl.DateTimeFormat`, which handles daylight saving time.

## Known Limitations
- Alarms ring only while the page is open. Browsers block background alarms after a tab is closed.
- Browsers may need one tap on the page before sound can play (especially after a reload).
- A sleeping computer or locked phone cannot ring. The app shows a missed-alarm notice afterwards.
- Accuracy depends on the device clock.
- Data is stored in this browser only.

## AI Tool Usage Declaration
Claude (Anthropic) generated the initial code, README and proposal from the handbook brief. Team changes: (describe what you changed or hand-wrote).

## Acknowledgements
MDN Web Docs for Web Audio and Intl references.
