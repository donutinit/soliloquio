# Product contract

Soliloquio is an offline-first teleprompter for one device, especially iPhone, the installed iOS web app, Safari and gamepad-assisted reading. Keep the interface minimal and user-facing copy in English. The reader, editor and app startup do not depend on a network request. There are no accounts, backend, sync, analytics or tracking.

## Library and reader

- Settings are global. Do not add speed, font, margin or controller overrides per script. The optional start countdown lasts 0 to 10 seconds and defaults to `0` (off).
- Every script opens at the start. Do not store reading positions or add a reading-line indicator, trash or version history.
- The library is import-first and disposable: the user's originals live in Files. Keep the compact import control readily tappable, especially in the installed iOS PWA. The double tap to delete and the option to remove all scripts are deliberate. Do not add backup reminders or extra prompts to those actions. Factory reset is separate: it requires explicit confirmation and restores the complete first-run state.
- Keep reading the focus. Presentation remotes or pedals, slide modes, a selectable reading anchor, voice-following scroll, speech recognition and camera previews were rejected. Timed pauses, fit to time, elapsed time, smooth start and drag and drop are accepted.

## Import, backups and updates

- IndexedDB is the source of truth; there is no server copy. Normalize persisted and imported values as untrusted input. Use versioned Dexie migrations for schema changes, preserve backup compatibility or supply explicit migration, and keep restore and reset atomic.
- Import Markdown, plain text, Word (`.docx`), PDF, OpenDocument (`.odt`), RTF, HTML and subtitles (`.srt`, `.vtt`), plus Soliloquio `.json` backups. Accept unknown extensions only when the bytes are strict UTF-8 text. Reject media, archives and documents that need exporting first (such as `.doc`, `.pages` and presentations) with file-specific guidance. Convert on-device and validate the extension and parsed content.
- Import limits: 50 script files per selection, 5 MB per text file, 25 MB per binary document, 50 MB combined and 5 MB of extracted text. The limit for each backup is 25 MB.
- On iOS, file selection must start from a direct tap on the native input or label. Do not insert asynchronous work or a programmatic click before opening the picker.
- Await writes before navigation or reload. Report a save only after it succeeds and show an actionable error when it fails. Do not reload in the middle of reading or lose pending edits when applying an update.
- Keep automatic updates and the **Update app** fallback. Service worker checks bypass stale HTTP caches. Check on startup or registration, on foreground return, after factory reset and from App Settings. Do not add polling.

## Accessibility and gamepad

- Design for a 390 px wide phone, then verify larger and landscape layouts. Respect safe areas and provide touch targets of at least 44 by 44 CSS pixels.
- Preserve visible focus, keyboard operation, semantic labels, modal focus trapping, Escape/backdrop behavior and suitable `role="status"` or `role="alert"` feedback.
- Gamepad, Wake Lock, service workers, downloads and file pickers need fallbacks if a browser denies them or does not support them. Failure of a capability must not break the reader.
- Controller button indexes differ between browsers. Keep diagnostics and remapping. Each active action has a unique binding; assigning an occupied button swaps the bindings.
- Distinguish short presses, holds, analog axes and trigger values. Keep scrolling independent of frame rate and clamp settings to their declared limits. Cover timing and dead zones with deterministic unit tests, and visible mappings with E2E tests.

## Visual identity: Telón

The theme uses curtain red `#3c0c0c`, gold `#e8c270`, bone `#efe7d8` and `gold-shade` `#9c7432`. Titles are uppercase Big Shoulders Display. UI and reading use Atkinson Hyperlegible Next; the reading surface itself is pure black and white. Use the existing tokens and CSS Modules instead of inline styles and one-off colors.

Do not add rounded corners, curved icons or round line caps. Icons use a 24 px vector grid, 2 px strokes, square caps, mitred joins and exact 45 degree diagonals. Reserve solid fills for dots, tips and buttons. Use one gamepad icon across controller families and render the icons at exactly 24 px. Do not add an icon package or go back to bitmaps for interface icons.

The favicon and PWA/iOS icons are the pixel-art curtain. `scripts/generate-icons.mjs` keeps the 32 and 16 module bitmaps and scales only by integers (iOS ×5, 192 ×5, 512 ×14, maskable ×9). Present visual options before changing the brand or its icons.
