import { test as base, expect, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export { expect };
export const origin = 'http://127.0.0.1:4173';

declare global {
  interface Window {
    __qaPolicyViolations?: string[];
    __qaFirstFrameTheme?: string | null;
  }
}

export const test = base.extend<{ cleanProductionPage: void }>({
  cleanProductionPage: [async ({ page, context }, use, info) => {
    const issues: string[] = [];
    // Expose only a notification receipt to keep violations across page transitions.
    await context.exposeBinding('reportPolicyViolation', (_source, violation: string) => { issues.push('CSP: ' + violation); });
    await context.addInitScript(() => {
      window.addEventListener('securitypolicyviolation', (e) => {
        void (window as unknown as { reportPolicyViolation: (v: string) => Promise<void> })
          .reportPolicyViolation(e.effectiveDirective + ' | ' + e.blockedURI);
      });
      // First frame after real body content exists (no testing flashes of an empty document).
      const first = () => {
        if (document.body?.firstElementChild) {
          window.__qaFirstFrameTheme = document.documentElement.getAttribute('data-theme');
        } else requestAnimationFrame(first);
      };
      requestAnimationFrame(first);
    });
    const attach = (p: Page) => {
      p.on('console', msg => { if (msg.type() === 'error') issues.push('console: ' + msg.text()); });
      p.on('pageerror', e => issues.push('uncaught: ' + e.message));
    };
    attach(page);
    context.on('page', attach);
    context.on('request', req => {
      if (/^(https?|wss?):/i.test(req.url()) && new URL(req.url()).origin !== origin) issues.push('external: ' + req.url());
    });
    context.on('requestfailed', req => issues.push('network: ' + req.url() + ' | ' + req.failure()?.errorText));
    context.on('response', res => { if (res.status() >= 400) issues.push('HTTP ' + res.status() + ': ' + res.url()); });
    await use();
    await info.attach('production-diagnostics', {
      body: Buffer.from(JSON.stringify(issues, null, 2)), contentType: 'application/json',
    });
    expect(issues, 'No CSP violations, console errors, failed/external requests, or HTTP errors').toEqual([]);
  }, { auto: true }],
});

export function generatedRoutes(dir = join(process.cwd(), 'dist')): string[] {
  const routes: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d, { withFileTypes: true })) {
      const path = join(d, f.name);
      if (f.isDirectory()) walk(path);
      else if (f.name === 'index.html') {
        const rel = relative(dir, d).split(sep).join('/');
        routes.push(rel ? '/' + rel + '/' : '/');
      }
    }
  };
  walk(dir);
  return routes.sort();
}

export async function signInPreview(page: Page) {
  await page.goto('/login/');
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Continue in local preview mode' }).click();
  await expect(page).toHaveURL(/\/account\/?$/);
  await page.waitForLoadState('networkidle');
}

export async function checkFrame(page: Page, route: string) {
  const dimensions = await page.evaluate(() => ({
    layout: document.documentElement.clientWidth, viewport: window.innerWidth,
    content: Math.max(document.body.scrollWidth, document.documentElement.scrollWidth),
  }));
  expect(dimensions.content, route + ': content must fit its viewport').toBeLessThanOrEqual(dimensions.layout + 1);
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.locator('h1')).toHaveCount(1);
}
