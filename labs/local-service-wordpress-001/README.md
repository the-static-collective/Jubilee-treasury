# Jubilee Local Service Sites 001

One WordPress starter for independent businesses. The ZIP installs one native block theme. Three optional page patterns show how the same theme works for an auto shop, an appliance repair service, and a septic service. All example names, phone numbers and hours are fictional. The kit has no forms, tracking, remote assets or paid plugin dependency.

## Make a site

1. On an installer machine with Python 3.10 or newer, run from this directory:
   `python3 package_theme.py /tmp/jubilee-local-service.zip`. The destination must not already exist.
2. Use a fresh or backed-up staging WordPress install (6.6 or newer). In **Appearance → Themes → Add New → Upload Theme**, upload and activate the ZIP. Do not switch a live client's theme directly.
3. Create a page with the actual business name. In the block inserter's **Patterns** tab search for **Local Service Demo**, insert one matching pattern and replace **all** sample text, hours and both phone links. Patterns are inserted as editable blocks, not an external content feed. Inspect the links themselves, not just their visible text.
4. Check that headline, service list, service area and contact method match what the owner has confirmed. For a shop, include the right drop-off address and an optional directions link. For mobile service, show the area covered, not a private address. Do not imply emergency or after-hours service unless confirmed.
5. In **Settings → Reading**, select the new page as the static homepage. Set the site title and tagline to the owner's approved copy, and use **Appearance → Editor → Navigation** to keep only links the owner wants. Avoid duplicate Home links and remove WordPress sample content from navigation.
6. On staging, check the homepage on a phone and desktop, zoom in, tab through every link, confirm that phone buttons open the right dialer target, and have the owner edit a line of text themselves. Do not launch with the demo badge, a 555 number, a stock claim, or a dangling navigation link.

## Maintain and hand off

- Each customer has a separate WordPress install, owner-controlled domain and hosting, and their own admin access. Use named accounts and grant only the access needed; transfer access through the host, not a shared password in email.
- In the handoff, record who owns the domain, hosting, backups, update responsibility and rollback. Routine owner updates belong in their page; sitewide header and navigation changes belong in the Site Editor.
- Update core and hosting according to the agreed maintenance plan. Before replacing the theme ZIP, back up files and database, test the new ZIP on a staging copy, and check owner-edited content and Site Editor overrides. Recheck mobile layout, contact links and navigation afterward. Keep the prior ZIP and a tested restore path. This kit does not provide automatic updates or ongoing hosting.
- Reuse the theme, not a shared database. The pattern is example content: updating the theme does not rewrite patterns already inserted on customer pages.
- Optional intake forms, appointment systems, analytics, or hosting support are separate scopes. No client or prospect information belongs in this public repo.
- Jubilee Treasury houses the reusable kit, not the sites. [FOURFOLD](../../docs/roadmap/fourfold-001.md) keeps agreement for paid work separate from aid. webZ could link to a separately approved showcase later; it is not needed to install or run the kit.

## Verify locally

Run `python3 -B -m unittest discover -s tests -v` for the package contract.
For a real WordPress integration check, install the official `@wp-playground/cli@3.1.71` outside this repo and run `python3 tests/smoke.py --cli /path/to/wp-playground-cli`. It starts a disposable instance on a local port, uploads and activates the ZIP, inserts the three registered patterns, serves them through WordPress, and checks that edited page content renders. It does not publish to a host.

For the public homepage phone checks, install Python Playwright and Chromium, then add `--phone` to the same smoke command (or specify an existing browser with `--chromium /path/to/chromium`). The phone test opens all three demos at 320px and 390px, checks their first call action and actual dialer link, and fails on horizontal overflow, undersized call targets, browser errors or third-party requests. It does not dial the demo number or verify Site Editor interactions. A real-device, screen-reader and editor walkthrough still belongs in staging.

## Printable site cards

The [optional six-card print pack](print-pack/) generates a one-page PDF with a direct QR and readable URL for an owner-approved, live site. It runs offline and is separate from the theme. Use the reserved-domain demo until a real destination is approved and verified.

## Optional: carry one opportunity into Invitation Chain

After a meeting, turn only an **approved** task into a short public invitation. State what someone can do, whether it is paid or volunteer, and the time or deadline the organizer actually confirmed. Leave “maybe” work and disputed or unassigned items in the private follow-through list. Never paste private notes, personal contacts, exact private addresses, or sensitive details into an invitation.

1. At [Invitation Chain](https://abundent.org/invites/), create a link from the approved public wording and choose the stated timing. **Copy the shareable link**, not the composer address or a public thread. It starts with the Invitation Chain address followed by #i=, and anyone with it can read the words.
2. In the WordPress page editor, insert **Meeting to Momentum: One Open Invitation** after the relevant update. Replace the fictional headline, type and details; paste the copied link into **Open the invitation**; remove the editor note. The pattern is optional and its button has no destination until you paste one. If there is no approved invitation, leave the block out.
3. Give readers a public way to return an offer or question (the organization's contact page, or reply to the original newsletter). Invitation Chain prepares a response; it does not deliver it to the organizer. Open the exact copied URL in a fresh tab and check the text and timing before publishing the page. For email, paste that same link into the reviewed newsletter draft.
4. When the opening closes, remove or update the block and tell the organizer. Removing it does not recall links already shared. A public conversation, if wanted, is an independent opt-in action in webZ; this theme does not publish posts there, store replies or add a backend.

The WordPress smoke test creates two **local-only fictional** pages and checks the unlinked default and a saved link built with the pinned webZ engine. It never posts, opens the fixture link, or contacts Invitation Network.
