# Accessibility

Target: WCAG 2.2 level AA. Verified automatically with axe-core in jsdom and in real Chromium, and by
keyboard and focus tests.

| Need | What SmogWise does | Evidence |
| --- | --- | --- |
| Structure | Header, main and footer landmarks, one `h1`, ordered headings, a skip link as the first focusable element | `web/App.jsx`, `web/components/Layout.jsx`, `e2e/app.spec.js` |
| Labels | Every control has a visible label from the design system; optional fields say so | `web/components/ProfileFields.jsx` |
| Errors | Shown when a field is left or the form is submitted, cleared while typing, `aria-invalid` kept in sync, focus moved to the first invalid field | `web/components/ProfileForm.jsx`, `web/test/app.test.jsx` |
| Rejected numbers | A number field that rejects what was typed (such as 1.5 days) blocks the plan and takes focus, so nobody gets a plan for a value they did not choose | `web/test/app.test.jsx` |
| Announcements | Progress in a polite live region; failures as alerts; the chat's pending answer is announced | `web/App.jsx`, `web/components/Chat.jsx` |
| Focus | Moves to the plan when it appears; a visible focus ring everywhere | `web/components/Results.jsx`, `web/test/app.test.jsx` |
| Language | The whole plan card (headings included) carries the plan's `lang`; Hindi categories, health advice and chat answers are marked `lang="hi"`; the Hindi option is labelled in its own script | `web/components/PlanView.jsx`, `AirNow.jsx`, `Chat.jsx` |
| Not colour alone | Severity is a word as well as a colour: the heading is the index's own category, such as "Unhealthy air quality for sensitive groups" | `web/components/AirNow.jsx` |
| Charts | The forecast chart is one image with a text summary, and the same data is a table | `web/components/ForecastChart.jsx` |
| Contrast and themes | Text meets 4.5:1 and control borders 3:1 in light and dark themes; forced colours respected | `web/app.css`, `e2e/app.spec.js` |
| Motion and reflow | Reduced motion respected; reflows to 320 px with no sideways scrolling | `web/app.css`, `e2e/app.spec.js` |
| Keyboard | Everything works from the keyboard; design-system components ship keyboard support and ARIA wiring | `e2e/app.spec.js` |

## How it is checked

- `web/test/app.test.jsx` and `web/test/results.test.jsx` run axe on the form and on the results.
- `e2e/app.spec.js` runs axe (WCAG 2.0 to 2.2 A and AA, colour contrast included) in real Chromium on desktop
  in light mode, a 375 px phone in dark mode and a 320 px phone, and checks keyboard focus order.
