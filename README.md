# START-UP · Website v1

A standalone static website for a Windows 11 desktop shell. Try the three shell shapes and their finishes, browse original skin studies, download real sample manifests, and validate your own skin metadata. **The website does not install, connect to, or read files from the desktop app.**

## Start here

Use **[RUN_STEPS.md](RUN_STEPS.md)** for exact Windows PowerShell commands, the production-policy preview and the browser tests. This project belongs in `D:\Projects\First Startup Website`, separate from the app at `D:\Projects\First Startup`. No credentials, database or environment file is needed.

## What is real?

| Works now | Deliberately not connected |
|---|---|
| Static pages, local fonts, responsive light/dark theme, keyboard controls, Home shell playground | Public desktop installer, public release digest |
| Searchable gallery, interactive detail studies, real JSON downloads, SHA-256 digests for the exact downloadable bytes | Community store, payments, native skin installation |
| Manifest/ZIP validation, in-browser previews, per-preview-profile favorites and drafts, JSON export | Remote database, public submission, moderation, synchronization |
| Local preview sign-in, sign-out and account view | Real passwords, OAuth callbacks, secure remote sessions |

The download page’s example checksum is for the actual channel-notes text file. It is **not** a substitute for an installer signature. The Live Video web study is a CSS interpretation, not a video uploaded from the desktop. “Available” on the Widgets page describes the desktop development build, not a public release.

## Route guide

| Page | Useful first action |
|---|---|
| `/` | Explore the 6 skinnable surfaces, 5 built-in power tools, and interactive shell playground. |
| `/download/` | Explore Windows 11 requirements, optional offline engines (FFmpeg, LibreOffice), and SHA-256 verification. |
| `/companion/` | Android Companion Hub (synced with the desktop app's QR link `/companion`). |
| `/skins/` | Download curated `.startskin` packs with SHA-256 checksums, filter by category/surface, or inspect material studies. |
| `/skins/[slug]/` | Switch preview shape, inspect the manifest, and download a sample. |
| `/skins/upload/` | Validate the JSON you just downloaded. Sign in locally to save a draft. |
| `/widgets/` | Explore Single-WebView desktop widgets, 5 built-in power tools, and interactive pet/strip previews. |
| `/about/` | Review the 6-surface architecture, declarative `.startskin` security contract, and Android Companion bridge. |
| `/login/`, `/account/` | Try a preview profile and manage that browser’s favorites and drafts. |

## Publishing the Signed Android Companion APK

The `/companion/` route automatically detects whether a signed APK is present at build time:

1. Place the signed release APK at `public/downloads/companion/startup-companion-latest.apk`.
2. Run `npm run build`.
3. `/companion/` automatically switches its primary CTA to a direct 1-click `.apk` download and publishes the exact SHA-256 checksum of the APK file. When the APK is not yet present, `/companion/` serves `public/downloads/companion/release-notes.txt` with an honest pre-launch status note so there are zero broken links.

Curated `.startskin` community packs live in `public/downloads/skins/` (`apex-gt.startskin`, `solar-ki.startskin`, `chrono-core.startskin`, `neon-cyber.startskin`, `nord-frost.startskin`) and are verified by `scripts/secure-build.mjs`.

## Project map

- `package.json` and `package-lock.json` — exact dependencies and build commands. Astro static output, React/TypeScript, Tailwind v4 via its Vite plugin, GSAP + Lenis, Three.js, Lucide, Zod, and locally bundled typefaces.
- `src/config/site.ts` — edit the brand, skin terminology, version label and header navigation here.
- `src/layouts/` and `src/components/ui/` — common landmarks, navigation and interaction primitives.
- `src/pages/` — URL structure and static page generation. The gallery generates one HTML page per curated sample at build time.
- `src/lib/skins/repository.ts` — collection and favorite-storage boundary. `src/lib/auth/adapter.ts` — local profile and draft operations. Keep components on these contracts when adding backend services.
- `src/lib/skins/manifestSchema.ts` and `public/schemas/skin-manifest.schema.json` — the Zod and Draft 2020-12 manifestations of the same data-only format.
- `public/sample-packs/` — actual downloadable manifest bytes; on this website “pack” means a sample, not a desktop executable.
- `public/theme-init.js` — small blocking same-origin theme bootstrap. `public/_headers` is the production HTTP policy.
- `scripts/` and `tests/` — verify the production HTML, serve the actual headers, and exercise the interactive site in Chromium.
- [BACKEND_INTEGRATION.md](BACKEND_INTEGRATION.md) — how to replace local adapters and introduce real identity, storage, moderation and release controls.

## Privacy and hosting

Preview data is stored on this browser origin. Sign-out removes the active profile, not the previous profile’s local collection. Another person with access to this browser can select the same preview identity: this is a usability preview, **not authentication**. Use a made-up email and password, never real credentials. Clearing browser site data removes local profiles, favorites and drafts; export important manifests first. Changing hostname or port creates a different storage origin.

Build once; serve the contents of `dist/` at the origin root. On Cloudflare Pages, use `npm run build` and output directory `dist`; its static response-header rules are copied into that directory. On any other host, configure equivalent **HTTP headers** rather than relying on a meta tag. The shipped project does not deploy itself. Its runtime does not require external fonts, analytics or third-party CDNs. Initial dependency/browser setup requires an internet connection.
