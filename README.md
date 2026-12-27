# JugaadOS · Website

A standalone static website for a Windows 11 desktop shell. Try the three shell shapes and their finishes, browse original skin studies, download real sample manifests, and validate your own skin metadata. **The website does not install, connect to, or read files from the desktop app.**

## Start here

Use **[RUN_STEPS.md](RUN_STEPS.md)** for exact Windows PowerShell commands, the production-policy preview and the browser tests. This project belongs in `D:\Projects\First Startup Website`, separate from the app at `D:\Projects\First Startup`. No credentials, database or environment file is needed.

## What is real?

| Works now | Deliberately not connected |
|---|---|
| Static pages, local fonts, responsive light/dark theme, keyboard controls, Home shell playground | Public desktop installer, public release digest |
| Searchable gallery, interactive detail studies, real JSON downloads, SHA-256 digests for the exact downloadable bytes | Community store, payments, native skin installation |
| Manifest/ZIP validation, in-browser previews, per-preview-profile favorites and drafts, JSON export | Remote database, public submission, moderation, synchronization |
| Local preview sign-in, sign-out and account view | Real authentication, OAuth callbacks, secure remote sessions |

The download page’s example checksum is for the actual channel-notes text file. It is **not** a substitute for an installer signature. The Live Video web study is a CSS interpretation, not a video uploaded from the desktop. “Available” on the Widgets page describes the desktop development build, not a public release.

## Route guide

| Page | Useful first action |
|---|---|
| `/` | Try the Living Desktop Playground, three layouts, five overlays and eight independent skin slots. |
| `/download/` | Explore Windows 11 requirements, optional offline engines (FFmpeg, LibreOffice), and SHA-256 verification. |
| `/companion/` | Android Companion Hub (synced with the desktop app's QR link `/companion`). |
| `/skins/` | Download curated `.startskin` packs with SHA-256 checksums, filter by category/surface, or inspect material studies. |
| `/skins/[slug]/` | Switch preview shape, inspect the manifest, and download a sample. |
| `/skins/upload/` | Validate the JSON you just downloaded. Sign in locally to save a draft. |
| `/tools/` | Review offline file tools and open FFmpeg or LibreOffice setup in JugaadOS. |
| `/widgets/` | Explore Single-WebView desktop widgets, local screen tools, and interactive pet/strip previews. |
| `/about/` | Review the 8-slot architecture, declarative `.startskin` security contract, and Android Companion bridge. |
| `/login/`, `/account/` | Try a preview profile and manage that browser’s favorites and drafts. |

## Publishing approved release binaries

The beta is not publicly released. The Android Companion targets Android 13–15; native acceptance testing is still required. The optional FFmpeg and LibreOffice tools are installed or downloaded on demand from JugaadOS’s Conversion → Engines settings (LibreOffice uses its official local installer); files are processed locally after setup.

The release gate scans the entire production `dist/` recursively, including files with no links. No `.apk`, `.exe`, or `.msi` may ship without matching an approved, signed, independently verified record. To publish:

1. Build and sign the release outside the website. Verify the expected signing identity using the appropriate platform tool (e.g. Android `apksigner verify --verbose --print-certs`, or Windows `Get-AuthenticodeSignature`). Record the exact byte size and SHA-256 after signing. Do not mark an unsigned or unverified artifact as approved.
2. Stage only those reviewed files under `public/`. The canonical Android path is `public/downloads/companion/startup-companion-latest.apk`.
3. Add a record to the `artifacts` array in `src/config/release-manifest.json`: `path` (exact root-relative URL), `bytes` (integer), `sha256` (64 lowercase hex digits), `approved`, `signed` and `verified` (all true after review). Alternatively for the canonical Android APK only, use one record in `src/config/companion-release.json` with `filename: "startup-companion-latest.apk"` and the same size, hash and approval booleans; do not list the same artifact twice. Approval records are reviewed source, not cryptographic signature checks by the site.
4. Run `npm run typecheck` and `npm run build`. The build fails for any unapproved, mismatched, duplicate, or missing approved binary, even under an unlinked URL. Only publish a successful build; never publish raw `public/` or a failed/incomplete `dist/`.
5. `/download/` lists verified Windows records and exact digests; `/companion/` exposes the canonical APK only when approved bytes match. Otherwise the site keeps the honest channel/release notes links. Check the actual hosted bytes, publisher and HTTP headers before announcing a release.

Curated `.startskin` packs live in `public/downloads/skins/`. The build requires exact filename-set, byte-length and SHA-256 parity with the web catalog. For cross-repo parity during a release, set `DESKTOP_SKIN_MANIFEST` to the desktop `docs/COMMUNITY_SKINS_MANIFEST.json` path; the build reads it and fails on any mismatch or missing configured file. When the variable is omitted, the build explicitly reports local-preview mode and verifies web-only parity. The gallery’s Verify downloaded file control compares local bytes using Web Crypto and does not upload anything.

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

Preview data is stored on this browser origin. Sign-out removes the active profile, not the previous profile’s local collection. Another person with access to this browser can select the same preview identity: this is a usability preview, **not authentication**. Use the local guest preview, never real credentials. Clearing browser site data removes local profiles, favorites and drafts; export important manifests first. Changing hostname or port creates a different storage origin.

Build once; serve the contents of `dist/` at the origin root. On Cloudflare Pages, use `npm run build` and output directory `dist`; its static response-header rules are copied into that directory. On any other host, configure equivalent **HTTP headers** rather than relying on a meta tag. The shipped project does not deploy itself. Its runtime does not require external fonts, analytics or third-party CDNs. Initial dependency/browser setup requires an internet connection.
