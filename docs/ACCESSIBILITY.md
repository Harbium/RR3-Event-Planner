# Accessibility review

Checked on 14 December 2026 by Mario (designer), against WCAG 2.2 AA, which is the target in our design spec.

## How I checked

- **Automatic check:** ran axe (WCAG 2.2 A and AA rules, plus best practice) on 7 pages: dashboard, all events, new event, event page with check-in, venues, volunteers and the style guide. Each page was checked at laptop size (1200px) and phone size (390px), using sample data so the lists and forms were filled in.
- **Small screens:** opened every page at 320px wide (the same as 400% zoom on a laptop) and checked nothing makes the page scroll sideways.
- **Keyboard:** used Tab on every page to check each button and input shows the blue focus outline.
- **Tap size:** checked every button, link and input is at least 24px, which is the WCAG 2.2 minimum.
- **Colour contrast:** all text colours are at least 4.5:1 and chart colours at least 3:1 (see the design spec and the chart colours pull request).

## What I found and fixed

| Problem | Where | Fix |
|---|---|---|
| No main area, and content outside the page landmarks (2 axe issues) | Venues | Venues now uses PageLayout like the other pages |
| Filter dropdown and search had no visible label | Venues | Added "Search" and "Show" labels |
| Meal options didn't wrap, so the page scrolled sideways at 320px | Style guide / any toggle group | Toggle groups now wrap onto the next line |
| Loading spinner kept spinning for people who turn off motion | Status messages | The spinner only spins if the device allows motion |

After the fixes, axe found **0 issues** on all 7 pages at both sizes, and no page scrolls sideways at 320px.

## Still to do

- The volunteers page uses the browser's own confirm() pop-up to remove someone. It works, but it doesn't match the site. The meal plan screens show how to do it with our own Dialog instead.
- The reports page was only checked without data, because the reports need the real database.
- Checkboxes are 16px, but the label next to each one is clickable too, so the tap area is bigger.
- We haven't tested with someone who uses a screen reader. This is part of our user testing plan.

## Rules for new screens

These are also on the style guide page (/style-guide):

- Every input has a visible label, not just a placeholder.
- Status and allergies always use a word or icon as well as colour.
- Buttons are at least 44px tall. Small buttons inside tables still have 24px or more.
- Use our Dialog instead of the browser's confirm().
- Repeated buttons get hidden text, like "Edit Lentil stew", so screen readers know which one it is.
- Every page uses PageLayout, so it has one main area and one h1.
- Pages must work at 320px wide without scrolling sideways.