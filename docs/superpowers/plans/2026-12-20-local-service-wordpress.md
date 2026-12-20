# Local Service Sites 001 Implementation Plan

> Implement inline; test packaging and native WordPress behavior before proposing a draft PR.

**Goal:** Ship one reusable owner-editable local service website starter.
**Architecture:** A block theme supplies the site shell and editor styles; three independent block patterns supply example pages. A Python standard-library packager produces the install ZIP.
**Tech Stack:** WordPress block theme, PHP pattern metadata, block HTML, theme.json, Python 3.
**Spec:** docs/superpowers/specs/2026-12-20-local-service-wordpress-design.md

- [ ] Exercise ZIP output first; ensure stray files are rejected and layout is installable.
- [ ] Add the shared theme, three fictional patterns, and the packaging tool.
- [ ] Exercise WordPress activation, pattern registration, and public rendering using a disposable local test site.
- [ ] Document installation, ongoing maintenance, owner handoff, and limits; inspect the diff and open a draft PR.
