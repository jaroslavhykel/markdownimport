# DokuWiki Markdown Import

Markdown Import is an action plugin that adds **Import MD** and **Paste MD** buttons to DokuWiki's standard page editor. It converts Markdown to native DokuWiki syntax entirely in the browser and inserts the result at the selection that was active when the operation started.

## Requirements

- Current stable DokuWiki
- PHP 8.0 or newer
- A current Firefox- or Chromium-based browser
- HTTPS (or localhost) for direct Clipboard API access; manual paste remains available otherwise

The installed plugin has no Composer, Node.js, CDN, or other runtime dependency.

## Installation

### Extension Manager / ZIP

1. Build or download `markdownimport-1.0.4.zip`.
2. In DokuWiki, open **Admin → Extension Manager → Manual Install**.
3. Upload the ZIP file.
4. Confirm that the plugin directory is `lib/plugins/markdownimport/`.

### Manual installation

Copy this repository to `<dokuwiki>/lib/plugins/markdownimport`. Do not rename the final `markdownimport` directory. No core file changes are needed.

## Usage

- **Import MD** opens the browser file picker for `.md`, `.markdown`, and `.txt` files. Files larger than the configured limit are rejected before reading.
- **Paste MD** reads text from the clipboard after the button click. If browser permission or the Clipboard API is unavailable, a keyboard-accessible manual paste dialog opens.

Both actions replace the current selection, or insert at the cursor if no text is selected. The selection is captured before asynchronous file or clipboard access, the editor receives focus again, and an `input` event is emitted.

## Configuration

Settings are available in DokuWiki's Configuration Manager.

| Setting | Default | Behavior |
| --- | ---: | --- |
| `max_file_size` | `2097152` | Maximum file size in bytes; invalid values fall back to 2 MiB. |
| `enable_file_import` | `true` | Shows the Import MD button. |
| `enable_clipboard_import` | `true` | Shows the Paste MD button. |
| `enable_gfm_tables` | `true` | Enables GFM table conversion. |
| `task_list_style` | `unicode` | `unicode` emits `☐`/`☑`; `plain` removes checkbox markers. |
| `raw_html_mode` | `text` | Preserves raw HTML as inert visible text. This is the only supported mode. |

## Supported Markdown

The user interface and configuration labels are available in English, Czech, and German.

The converter supports ATX and Setext headings, paragraphs, soft and hard line breaks, bold, italic, combined emphasis, strikethrough, inline code using DokuWiki `''code''` syntax, escaped Markdown characters, unordered and ordered nested lists, continued list items, task lists, blockquotes, horizontal rules, inline links, URL/email autolinks, bare HTTP(S) URLs, images, indented code, backtick/tilde fenced code with optional language, and GFM tables including escaped pipes and alignment hints.

Markdown has six heading levels while DokuWiki has five. Markdown levels 5 and 6 both map to DokuWiki level 5 (`== Heading ==`).

### Links and images

- Absolute HTTP(S) targets remain absolute.
- Relative links are preserved literally inside DokuWiki link syntax. They therefore resolve according to DokuWiki's namespace rules; `.md` suffixes are not removed automatically.
- Relative image paths are preserved literally as DokuWiki media IDs. The plugin does not upload images, normalize media names, or create media files.
- Link and image title attributes are ignored because DokuWiki has no unambiguous equivalent. Visible labels and alternative text are preserved.

### Raw HTML and safety

Raw HTML is converted to inert visible DokuWiki text. Angle brackets and DokuWiki-sensitive literal sequences are protected with DokuWiki nowiki spans. Imported content is never assigned through `innerHTML`; the manual dialog uses DOM nodes and `textContent`. Script tags and inline handlers from Markdown are never executed by the plugin.

File and clipboard contents are processed locally in the browser. The plugin performs no upload, analytics, external API call, hidden network request, or content logging. Diagnostic console messages contain only an error category, never imported content.

## Known limitations

- This is a focused Markdown parser, not a complete CommonMark implementation. Reference-style links/images, footnotes, definition lists, embedded HTML semantics, multiline link destinations, and arbitrary deeply ambiguous delimiter runs are preserved as text rather than fully interpreted.
- Ordered-list start numbers are not preserved because native DokuWiki ordered lists do not encode them.
- GFM column alignment is represented using DokuWiki cell padding. Rendering ultimately depends on the active template.
- A nested list is recognized from increasing indentation; unusual Markdown indentation can differ from a full CommonMark parser.
- Direct clipboard access depends on browser permissions and a secure context. The manual dialog is always the fallback.
- The plugin does not upload or rewrite linked assets.

## Development

Node.js 18+ is needed only for JavaScript tests. PHP tests use self-contained DokuWiki API stubs and require PHP 8+.

```sh
npm test
npm run test:php
npm run lint
```

There are no npm packages to install. Tests use Node's built-in test runner.

Create the distributable ZIP from the repository root (Python 3 is used only for packaging):

```sh
./scripts/build-zip.sh
```

The artifact is written to `dist/markdownimport-1.0.4.zip` and contains a top-level `markdownimport/` directory suitable for the Extension Manager.

## Manual test scenario

1. Open an existing page in edit mode.
2. Put the cursor in the middle of its text.
3. Click **Import MD**, select a test `.md` file, and verify insertion at the original position.
4. Select existing text and import the same file again; verify replacement and repeated-file selection.
5. Copy Markdown, click **Paste MD**, and verify conversion and insertion.
6. Deny clipboard permission and verify the manual paste dialog, its Cancel action, and keyboard focus.
7. Repeat with English, Czech, and German DokuWiki UI languages.
8. Repeat in current Firefox and Chromium.
9. Verify configured button hiding, size rejection, unsupported extensions, an empty clipboard, and cancellation of the file picker.
10. Import Markdown containing `<script>`, event-handler attributes, `[[...]]`, `{{...}}`, and code fences; verify inert output and unchanged code content.

## Architecture

- `action.php` registers the two localized toolbar definitions through `TOOLBAR_DEFINE` and validates server-side configuration before exposing it to JavaScript.
- `script.js` contains a DOM-independent `MarkdownToDokuWikiConverter`, editor selection helpers, and a small toolbar/file/clipboard UI adapter.
- The converter normalizes input, parses block constructs first, then uses a recursive inline tokenizer. Code blocks are emitted before inline parsing, preventing Markdown inside code from being reinterpreted.
- `tests/js` covers conversion and insertion. `tests/php` covers hook registration, button visibility, labels, and invalid configuration.

## Uninstallation

Use **Admin → Extension Manager → Installed Plugins → Markdown Import → Uninstall**, or remove `<dokuwiki>/lib/plugins/markdownimport`. DokuWiki may retain local configuration keys; they can be removed from the local configuration through the Configuration Manager or configuration files.

## License

GPL-2.0-or-later. See `LICENSE`.
