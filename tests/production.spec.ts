import { createHash } from 'node:crypto';
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { test, expect, checkFrame, generatedRoutes, signInPreview } from './fixtures';

const combos = [
  { width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 390, height: 844 },
];
const includesThree = (u: string) => {
  const local = join(process.cwd(), 'dist', decodeURIComponent(new URL(u).pathname));
  if (!local.endsWith('.js') || !existsSync(local)) return false;
  const script = readFileSync(local, 'utf8');
  // Packaging-independent signature of the Three renderer rather than a filename convention.
  return script.includes('WebGLRenderer') && (script.includes('WebGLProgram') || script.includes('WebGLTextures'));
};

for (const viewport of combos) for (const theme of ['dark','light'] as const) {
  test.describe(`${viewport.width}×${viewport.height} • ${theme}`, () => {
    test.use({ viewport, colorScheme: theme });
    test('all generated routes: production policy, first frame, layout, assets and screenshots', async ({ page }, info) => {
      test.setTimeout(240_000);
      const routes = generatedRoutes();
      for (const required of ['/','/account/','/login/','/download/','/about/','/widgets/','/skins/','/skins/upload/'])
        expect(routes).toContain(required);
      expect(routes.some(s => s.startsWith('/skins/') && !['/skins/','/skins/upload/'].includes(s))).toBeTruthy();
      expect(routes.some(s => s.startsWith('/admin'))).toBeFalsy();
      // Account must render for a real preview session, not only expose its redirect.
      for (const route of routes) await test.step(route, async () => {
        if (route === '/account/') await signInPreview(page);
        const res = await page.goto(route, { waitUntil: 'networkidle' });
        expect(res?.status()).toBe(200);
        await expect(page).toHaveURL(u => u.pathname === route);
        const hdr = res!.headers();
        const csp = Object.fromEntries(hdr['content-security-policy'].split(';').map(x => x.trim().split(/\s+/)).filter(x => x[0]).map(([key, ...values]) => [key, values.sort()]));
        expect(csp).toMatchObject({
          'default-src': ["'self'"], 'script-src': ["'self'"], 'style-src': ["'self'","'unsafe-inline'"],
          'img-src': ["'self'",'blob:','data:'], 'font-src': ["'self'"], 'connect-src': ["'self'"],
          'object-src': ["'none'"], 'frame-ancestors': ["'none'"], 'base-uri': ["'self'"], 'form-action': ["'self'"],
        });
        expect(hdr['x-content-type-options']).toBe('nosniff');
        expect(hdr['referrer-policy']).toBe('strict-origin-when-cross-origin');
        expect(hdr['x-frame-options'].toUpperCase()).toBe('DENY');
        expect(hdr['permissions-policy']).toBeTruthy();
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        await expect.poll(() => page.evaluate(() => window.__qaFirstFrameTheme)).toBe(theme);
        await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
        await checkFrame(page, route);
        // Non-home pages never load the graphics engine, even when visited after Home.
        if (route !== '/') {
          const scripts = await page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name).filter(u => /\.js(?:\?|$)/.test(u)));
          expect(scripts.filter(includesThree)).toEqual([]);
        }
        const dir = process.env.QA_SCREENSHOTS_DIR || info.outputPath('screenshots');
        mkdirSync(dir, { recursive: true });
        const slug = route.replace(/^\/|\/$/g,'').replaceAll('/','-') || 'home';
        await page.screenshot({ path: resolve(dir, `${theme}-${viewport.width}x${viewport.height}-${slug}.png`), animations: 'disabled' });
        if (route === '/account/') {
          await page.getByRole('button', { name: 'Sign out' }).click();
          await expect(page).toHaveURL(/\/login\/?$/);
          await page.waitForLoadState('networkidle');
        }
      });
    });
  });
}

test('local sample files: publishable SHA-256 for each real, downloadable manifest', async ({ page, request }) => {
  const routes = generatedRoutes().filter(r => /^\/skins\/[^/]+\/$/.test(r) && r !== '/skins/upload/');
  expect(routes.length).toBeGreaterThan(0);
  for (const route of routes) {
    await page.goto(route,{waitUntil:'networkidle'});
    const download = page.getByRole('link',{name:/download pack/i});
    const href = await download.getAttribute('href');
    expect(href).toMatch(/^\/sample-packs\//);
    expect(await download.getAttribute('download')).not.toBeNull();
    const response = await request.get(href!); expect(response.ok()).toBeTruthy();
    const raw = await response.body();
    const hash = createHash('sha256').update(raw).digest('hex');
    expect(await page.locator('main').innerText()).toContain(hash);
    expect(() => JSON.parse(raw.toString())).not.toThrow();
  }
});
