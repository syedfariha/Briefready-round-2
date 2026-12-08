# BriefReady — Project Brief Review

BriefReady turns a client's unstructured project request into a first-draft project brief. It keeps the original wording visible, identifies details that appear explicit, flags wording that may need interpretation, highlights common unanswered decisions, and suggests questions the user can take back to the client.

## Open the product

Open `index.html` in a current desktop or mobile browser. No installation, account, server, or build step is required. For clipboard access, serve this folder from a local static web server or use the browser's copy fallback.

## Core workflow

1. Paste a project request or select **Try an example**.
2. Select **Review request**.
3. Compare confirmed details, unclear wording, and open decisions with the quoted original request.
4. Edit the draft brief and checklist. Select the questions you want to include.
5. Copy the brief, checklist, questions, or complete edited review.

## Implemented features

- Request input with a 5,000-character limit, character count, validation, sample text, and reset.
- In-browser rule-based review for common deliverables, audience context, dates, budgets, vague terms, and missing decision categories.
- Separate confirmed, unclear, and still-to-decide groups with source wording preserved in the original request panel.
- Editable brief, editable checklist text, completion checkboxes, and selectable client questions.
- Copy controls for the full review, brief, checklist, and selected questions.
- Responsive layout, keyboard focus, labels, status announcements, and reduced-motion support.
- No analytics, accounts, network calls, server storage, or browser persistence.

## Technology and implementation

- Semantic HTML, CSS, and vanilla JavaScript; no framework or runtime dependency.
- The analysis is a deterministic set of client-side phrase and pattern checks in `app.js`.
- All analysis happens in the current page. User-entered request text is not sent to an external service and is not saved after the page is closed.
- Clipboard uses the browser Clipboard API when available and a local copy fallback otherwise.

## Known limits

- Pattern checks are intentionally explainable, but they do not understand every phrasing, language, or project domain. They may miss a requirement or flag a word that is clear in context.
- The “confirmed” group contains candidate details based on recognized phrases; the user should verify each item against the quoted request.
- The missing-decision list is a practical prompt, not an exhaustive audit. It can include a category that does not apply to a particular project.
- BriefReady does not determine a price, negotiate scope, contact a client, or guarantee a project outcome.

## Round 2 handoff

- **Working product:** this static application folder. Deploy the folder to a static host to create a public working link.
- **Source repository:** publish this folder to a Git repository to create the repository link.
- **Updated project PDF, completed-features list, implementation details, plan changes, and proposed Round 3 improvements:** see the accompanying Round 2 handoff document in the parent output folder.

The current implementation follows the Round 1 plan's standalone HTML/CSS/JavaScript approach. It implements a rule-based first version without external AI or integrations.
