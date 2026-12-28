# Roadmap

> Priorities informed by [competitive analysis](COMPETITIVE-ANALYSIS.md).
>
> **Product identity:** the macOS Preview of PDF signing — *local, private, fast visual signing for everyone.*
> Signaturizer is a convenience tool for visual signatures, not a cryptographic e-signature platform (see [Open decisions](#open-decisions)).

## Next release — 0.4: Signature management & reliability

**Theme:** the signature library is the product's key asset. Make it safe to manage and impossible to lose, and put a safety net under every release.

- [ ] **Library hardening** — atomic writes, rotating backup, automatic recovery from backup, corrupt files quarantined instead of overwritten _(complexity: 2)_
- [ ] **Rename inline + name field when saving a capture** — replaces the raw browser `prompt` _(complexity: 1)_
- [ ] **Favorite / default signature, most-recently-used ordering, auto-select on launch** _(complexity: 1)_
- [ ] **Library reachable without an open document** _(complexity: 1)_
- [ ] **Export / import the library as a backup bundle** _(complexity: 2)_
- [ ] **Real undo/redo history** for place, move, resize, delete and tint _(complexity: 2)_
- [ ] **Drag & drop PDF opening** — the empty state already promises it _(complexity: 1)_
- [ ] **Local API hardening** — reject browser-originated (cross-site) requests, validate `Host` _(complexity: 1)_
- [ ] **End-to-end smoke test** (Playwright + Electron) in CI _(complexity: 2)_
- [ ] **README truthfulness pass** _(complexity: 1)_
- [ ] **Post-save actions** — "Show in folder" / open result; PDF metadata (Producer, ModDate) _(complexity: 1)_

## P0 — Near Term

### Signature Capture
- **Signature import** — import signature images (PNG/JPG) as an alternative to webcam capture _(complexity: 1)_
- **Touch/stylus drawing input** — draw signatures directly on touchscreen/stylus, not just webcam _(complexity: 3)_
- **Paste from clipboard / drop an image into the library** _(complexity: 1)_

### Workflow
- **Batch signing** — sign multiple PDFs with the same placement in one operation _(complexity: 4)_
- **CLI tool** — standalone `signaturizer` CLI for headless signing without launching Electron _(complexity: 3)_

### UX Polish
- Add "Fit Width" button to toolbar
- Keyboard nudging for placed signatures (arrow keys)
- Delete button in selected signature overlay
- Warning before closing with unsaved placed signatures
- Default "Save As" filename like `original_signed.pdf`

## P1 — Mid Term

### Signature Management
- **Signature editor** — re-crop, re-run cleanup at a new sensitivity, rotate/straighten, stroke thickness _(complexity: 3)_
- **Signature types** — signature / initials / stamp / date, with per-signature default tint and real-world width (mm) _(complexity: 2)_
- **Duplicate as variant** — e.g. a blue copy of an existing signature _(complexity: 1)_
- **Trash / undo delete** — soft-delete for 30 days instead of irreversible deletion _(complexity: 2)_
- **Export a single signature as transparent PNG** _(complexity: 1)_
- Drag to reorder the library _(complexity: 2)_

### Documents
- **Template documents** — remember where signatures go for recurring documents (invoices, contracts) _(complexity: 3)_
- **PDF form field detection** — auto-detect and highlight form fields for signature placement _(complexity: 4)_
- **Page manipulation** — reorder, delete, merge pages before signing _(complexity: 3)_
- **Custom stamps** — upload logo or seal as a reusable stamp _(complexity: 2)_
- **Open images as documents** — sign a JPG/PNG photo of a form _(complexity: 2)_
- **OS "Open with" file association** and `signaturizer file.pdf` on the command line _(complexity: 2)_

### Fill & Sign
- **Sign & date combo** — place the signature with today's date beside it _(complexity: 2)_
- **Text placements** — print name, date, free text (reuses the placement system) _(complexity: 3)_
- **Initials on every page** — one click _(complexity: 1)_
- Placement rotation and snap/alignment guides _(complexity: 2)_
- **Flatten signed pages to image** (optional) — makes the signature non-extractable _(complexity: 2)_

### Foundation & Product
- **Settings screen** — default signature/color, save location, warn-on-close, API on/off and port _(complexity: 2)_
- **API authorization** — per-session token readable only by the user, on top of the origin/host checks _(complexity: 2)_
- **First-run onboarding** — guided first capture with a sample document _(complexity: 2)_
- **Code signing + notarization** (macOS/Windows) — without it, "experimental" platforms are not realistically usable by others _(complexity: 3, requires paid certificates)_
- **Signing history / recent documents** with re-open _(complexity: 2)_
- **Auto-update** via electron-updater _(complexity: 3, depends on code signing)_

### Capture Improvements
- Auto-crop suggestions based on detected ink bounds
- Rotate/straighten controls for photographed signatures
- Brightness/contrast controls next to Sensitivity
- Side-by-side before/after preview

### Document Workflow
- Reusable stamp presets for initials, date, and signature
- Multi-page thumbnail navigation
- "Apply to all pages" and "copy placement to another page"
- Optional autosave of in-progress placements

## P2 — Long Term

### Signature Management
- Groups/tags and search; multiple people/profiles on one machine _(complexity: 2–3)_
- **Signature protection** — require OS auth or a master password before a signature can be applied; "clear library" _(complexity: 3)_
- Typed (font-based) signature source _(complexity: 2)_ — see Open decisions

### Trust & Verification
- **Signing receipt** — optional sidecar file with document SHA-256, timestamp and signature ID; does not alter the document _(complexity: 2)_
- **Research spike: real PDF digital signatures (PAdES) with a user-provided certificate** — decides whether a verifiable-signature path is worth pursuing _(complexity: 4)_

### Advanced Features
- **AI-assisted placement** — detect where signatures should go based on document type _(complexity: 5)_
- **Multi-signature workflow** — multiple signers with defined signing order, file-based and offline _(complexity: 4)_
- **Encrypted PDF support** — open, sign, and save password-protected PDFs _(complexity: 3)_
- **Watermarking** — apply watermarks alongside signatures _(complexity: 2)_
- Checkbox ticks on form checkboxes _(complexity: 1)_
- Scanner import (SANE/TWAIN) _(complexity: 4)_
- Multi-document tabs _(complexity: 3)_
- **Plugin/extension system** _(complexity: 5)_
- **Mobile companion app** — capture signatures on phone, sync to desktop _(complexity: 5)_

### API & Automation
- Add `/sign` placement anchored by text ("near 'Signature:'") — the rule-based stepping stone to AI placement _(complexity: 3)_
- Watch folder for template-based auto-signing _(complexity: 3)_
- Add endpoint to list placed signatures
- Add endpoint to place a saved signature by coordinates
- Add endpoint to save/export without UI interaction

### Platform & Packaging
- Add macOS and Windows build validation
- Add Linux `.AppImage` and `.Flatpak` releases
- Add GitHub release workflow with signed binaries
- Snap/Flatpak packaging
- **i18n** — Spanish first _(complexity: 3)_
- **Portable mode** — run from USB with the library next to the binary _(complexity: 2)_
- Browser extension: "Open in Signaturizer" _(complexity: 3)_
- Accessibility: keyboard-only signing, focus rings, screen-reader labels _(complexity: 2)_

## Open Decisions

These shape prioritization and should be decided before the related items are scheduled.

1. **Ambition** — personal tool / open-source hobby, or a product for strangers? Decides how high code signing, auto-update and onboarding rank.
2. **Platforms** — is Linux-only fine for the next releases, or are macOS/Windows real targets now?
3. **Trust direction** — *Decided for now:* stay a **visual** signer. Cryptographic signing is a different product (PKI, compliance, liability); only the PAdES research spike is on the roadmap. eIDAS / QES is deliberately **not** scheduled.
4. **Scope of "signing"** — signature only, or full fill-and-sign (text, date, checkboxes)? The Fill & Sign section assumes the latter is wanted.
5. **Typed (font) signatures** — popular in Adobe Fill & Sign, but weaker as evidence of intent; ship or not?
6. **Monetization** — if this becomes a product, which items (batch signing? templates? CLI?) would define a paid tier?

## Completed

- ✅ Webcam signature capture with adaptive local-contrast cleaning
- ✅ Crop transparent margins automatically
- ✅ Local signature library (persisted)
- ✅ Visual placement: move, resize, delete, undo
- ✅ Color tinting: black, blue, dark gray, custom
- ✅ Export signed PDF with embedded PNG stamps
- ✅ Local HTTP API (11 endpoints) for automation
- ✅ OCR support via Tesseract + Poppler
- ✅ Headless signing via `/sign` endpoint
- ✅ Keyboard shortcuts (Ctrl+O, Ctrl+S, Ctrl+Z, Escape)
- ✅ App icon
- ✅ Comprehensive README and documentation
- ✅ GitHub Pages landing page
- ✅ Automated releases (release-please)
