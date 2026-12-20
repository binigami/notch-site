# Run the website on Windows 11

These commands are for the **standalone website**, not the Tauri/Rust desktop app. No Cargo, backend, OAuth setup or real credentials required.

## 1. Extract into its own folder

Save `first_startup_website_v1.zip` to Downloads. In **PowerShell**:

```powershell
$zip = Join-Path $HOME 'Downloads\first_startup_website_v1.zip'
$site = 'D:\Projects\First Startup Website'

if (-not (Test-Path -LiteralPath $zip -PathType Leaf)) { throw "ZIP not found: $zip" }
if (Test-Path -LiteralPath $site) {
    if (Get-ChildItem -LiteralPath $site -Force | Select-Object -First 1) {
        throw "Choose an empty website folder; existing files were not overwritten."
    }
} else {
    New-Item -ItemType Directory -Path $site -Force | Out-Null
}
Expand-Archive -LiteralPath $zip -DestinationPath $site
Set-Location -LiteralPath $site
Get-Item .\package.json
```

The package files belong directly in `First Startup Website`. Do not extract them over `D:\Projects\First Startup`.

## 2. Install the pinned dependencies

Use a recent **Node.js 24 LTS** with npm (tested with Node 24.24; the minimum accepted by this project is 22.23.4). Reopen PowerShell after installing Node.

```powershell
Set-Location -LiteralPath 'D:\Projects\First Startup Website'
node --version
npm.cmd --version
npm.cmd ci
```

Use `npm.cmd` in PowerShell to avoid execution-policy errors from the npm PowerShell shim. The install creates a local `node_modules\`; leave the lockfile in place. Nothing is written into the desktop application’s project.

## 3. Check and build

```powershell
npm.cmd run typecheck
npm.cmd run verify:schemas
npm.cmd run build
```

Typecheck runs both Astro’s checker and TypeScript. The schema check compares the runtime and portable manifest validators and checks the downloadable manifests against the catalogue. The production build creates `dist\`, externalizes executable framework bootstrap code and verifies generated route and local asset references. Repeat the build after changing source files.

## 4. Open the real production preview

```powershell
npm.cmd run preview:secure
```

Visit **http://127.0.0.1:4173/**. Keep that PowerShell window open while looking around; **Ctrl+C** stops the server. It binds to loopback and reads the production response policy from `dist\_headers`. Do not double-click an HTML file: local files do not have the website’s origin, module routing, clipboard behavior or security headers.

For ordinary editing, `npm.cmd run dev` provides Astro’s development server; use the URL it prints. Its hot-reload behavior and headers are not a release verification.

## 5. Run the full Chromium checks

After a successful build, stop the preview or keep the **same build’s** preview on port 4173. In the website folder:

```powershell
npx.cmd playwright install chromium
npm.cmd run verify
```

The browser installation is required only once per Playwright version. Verification uses a loopback production preview; if nothing is running it starts and closes one itself. The browser suite exercises dark/light layouts, interactions and strict-CSP behavior. Dependencies, test output, Playwright browsers and built assets are intentionally not shipped in the source ZIP.

## 6. A quick hands-on pass

1. On Home, try Notch, Island and Dock. Toggle the theme and reload; navigate to another page and check the theme sticks. Turn on the OS reduced-motion preference and try the controls again.
2. In **Download**, save the channel notes, expand **SHA-256 checksum**, then run `Get-FileHash -Algorithm SHA256 -LiteralPath "$HOME\Downloads\channel-notes.txt"`. Compare the full digest, ignoring letter case. The Windows installer is **not** available yet.
3. In **Skins**, filter by Floating Dock, open a sample, switch its preview and download its JSON. In **Upload a Skin**, import the JSON and edit the title. Try invalid metadata; it should not be admitted to the local queue.
4. Use a **local preview** identity; don’t enter real account credentials. Save a favorite and a draft; find both in **Account**. Export the draft and then delete it. Sign out and verify the account page returns to sign-in.
5. At mobile width, open the menu with the keyboard. Escape should close it and restore trigger focus. Try keyboard controls in **Widgets**; native FAQ disclosures in **About** support Enter/Space to toggle and Escape to close.
6. Inspect a production page in DevTools → Network. Fonts, scripts, CSS, sample data and previews should be same-origin. Unavailable cookies/storage, blocked clipboard permissions or clearing local data affect only the features that depend on them.

**If the port is busy:** stop the other process or set `$env:PORT = '4174'` before running the preview. For the automated suite, use the default port: `Remove-Item Env:PORT -ErrorAction SilentlyContinue`. Avoid switching between `localhost` and `127.0.0.1` during profile tests: browsers treat them as separate origins.
