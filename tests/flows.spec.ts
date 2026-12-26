import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { zipSync } from 'fflate';
import { test, expect, origin, signInPreview, checkFrame } from './fixtures';

test('theme override persists before the first rendered frame on navigation and reload', async ({page}) => {
  await page.emulateMedia({colorScheme:'dark'});
  await page.goto('/',{waitUntil:'networkidle'});
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  const boot = page.locator('head script[src="/theme-init.js"]');
  await expect(boot).toHaveCount(1);
  expect(await boot.evaluate(el => el.getAttribute('type') !== 'module' && !el.hasAttribute('defer') && !el.hasAttribute('async'))).toBeTruthy();
  await page.locator('[data-theme-toggle]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  expect(await page.evaluate(()=>localStorage.getItem('startup.theme'))).toBe('light');
  await page.goto('/about/',{waitUntil:'networkidle'});
  await expect.poll(()=>page.evaluate(()=>window.__qaFirstFrameTheme)).toBe('light');
  await page.reload({waitUntil:'networkidle'});
  await expect.poll(()=>page.evaluate(()=>window.__qaFirstFrameTheme)).toBe('light');
});

test('home exhibit: three shells, tactile expansion, seven finishes, four dock studies and scrolling', async ({page})=>{
  await page.goto('/',{waitUntil:'networkidle'});
  const selector = page.getByRole('group',{name:'Shell mode'}), stage=page.locator('[data-hero-stage]');
  for(const mode of ['Island','Dock','Notch']){
    await selector.getByRole('button',{name:mode,exact:true}).click();
    await expect(stage).toHaveAttribute('data-mode',mode);
    const section = stage.getByRole('group',{name:mode==='Dock'?'Dock skin':'Surface finish'});
    const buttons = section.getByRole('button');
    await expect(buttons).toHaveCount(mode==='Dock'?4:7);
    for (const b of await buttons.all()){await b.click();await expect(b).toHaveAttribute('aria-pressed','true');}
  }
  const sample=stage.locator('button[aria-expanded]');
  await sample.hover(); await expect(sample).toHaveAttribute('aria-expanded','true');
  await page.mouse.move(12,12);await expect(sample).toHaveAttribute('aria-expanded','false');
  // Measure the physical transform, not just whether the browser scrolled.
  const lifted = stage.locator('.shell-pin');
  const before=await lifted.evaluate(el=>getComputedStyle(el).transform);
  await page.mouse.wheel(0,480);
  await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeGreaterThan(120);
  await expect.poll(()=>lifted.evaluate(el=>getComputedStyle(el).transform)).not.toBe(before);
});

test('reduced motion: static graphics, no animated scroll transforms, all controls still work', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/',{waitUntil:'networkidle'});
  const stage=page.locator('[data-hero-stage]');
  await stage.getByRole('group',{name:'Shell mode'}).getByRole('button',{name:'Island'}).click();
  await expect(stage).toHaveAttribute('data-mode','Island');
  await expect(stage.locator('[data-atmosphere]')).toHaveAttribute('data-atmosphere','static');
  const tracked=stage.locator('.shell-pin');
  const before=await tracked.evaluate(el=>getComputedStyle(el).transform);
  await page.mouse.wheel(0,450);
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(50);
  expect(await tracked.evaluate(el=>getComputedStyle(el).transform)).toBe(before);
  const duration=await page.locator('[data-theme-toggle]').evaluate(el=>getComputedStyle(el).transitionDuration);
  expect(duration.split(',').every(v=>Number.parseFloat(v)<=0.001)).toBeTruthy();
});

test('mobile navigation: keyboard open, trapped focus, Escape and return', async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/skins/',{waitUntil:'networkidle'});
  const trigger=page.getByRole('button',{name:'Open navigation'});await trigger.focus();await page.keyboard.press('Enter');
  const drawer=page.getByRole('dialog');await expect(drawer).toBeVisible();
  for(let i=0;i<3;i++){await page.keyboard.press('Tab');expect(await drawer.evaluate(e=>e.contains(document.activeElement))).toBeTruthy();}
  await page.keyboard.press('Escape');await expect(drawer).not.toBeVisible();await expect(trigger).toBeFocused();
  await checkFrame(page,'mobile drawer');
});

test('local display name, sign-out and account guard', async ({page})=>{
  await page.goto('/account/');
  await expect(page).toHaveURL(/\/login\/?(?:\?|$)/);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('input[type=password],input[type=email]')).toHaveCount(0);
  await page.getByLabel('Local Display Name').fill('Collector');
  await page.getByRole('button',{name:'Open local profile'}).click();
  await expect(page.getByRole('heading',{name:'Collector'})).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.getByRole('button',{name:'Sign out'}).click();await expect(page).toHaveURL(/\/login\/?$/);await page.waitForLoadState('networkidle');
  await page.goto('/account/');await expect(page).toHaveURL(/\/login\/?(?:\?|$)/);await page.waitForLoadState('networkidle');
});

test('gallery: query, filters, sort, scoped hearts, detail modes and a real sample download', async ({page,request})=>{
  await signInPreview(page);
  await page.goto('/skins/',{waitUntil:'networkidle'});
  const input=page.getByRole('searchbox',{name:'Search skins'}).or(page.getByRole('textbox',{name:'Search skins'}));
  await input.fill('relay');await expect(page.getByRole('link',{name:/relay orb/i}).first()).toBeVisible();
  await expect(page.getByRole('button',{name:'Save Carbon Fold'})).toHaveCount(0);
  await input.fill('');await page.getByRole('button',{name:'Floating Dock',exact:true}).click();
  await expect(page.getByRole('button',{name:'Save Vector Dial'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Save Carbon Fold'})).toHaveCount(0);
  await page.getByRole('button',{name:'All',exact:true}).click();
  await page.getByRole('combobox',{name:'Sort skins'}).selectOption('title');
  await page.getByRole('button',{name:'Save Carbon Fold',exact:true}).click();
  await expect(page.getByRole('button',{name:/Remove Carbon Fold from saved skins/})).toHaveAttribute('aria-pressed','true');
  await page.goto('/account/',{waitUntil:'networkidle'});await expect(page.getByRole('main')).toContainText('Carbon Fold');
  await page.goto('/skins/carbon-fold/',{waitUntil:'networkidle'});
  for(const name of ['Dock','Island','Notch','Light','Dark']){
    const b=page.getByRole('main').getByRole('button',{name,exact:true});await b.click();await expect(b).toHaveAttribute('aria-pressed','true');
  }
  const link=page.getByRole('link',{name:/download pack/i});
  const [file]=await Promise.all([page.waitForEvent('download'),link.click()]);
  const bytes=await readFile((await file.path())!);
  const href=await link.getAttribute('href');const bytesFromServer=await(await request.get(href!)).body();
  expect(bytes.equals(bytesFromServer)).toBeTruthy();
  expect(JSON.parse(bytes.toString()).slug).toBe('carbon-fold');
});

test('upload studio: rejects invalid fields, accepts JSON & ZIP, saves, exports and removes local draft', async ({page,request})=>{
  await signInPreview(page);await page.goto('/skins/upload/',{waitUntil:'networkidle'});
  const manifest=await(await request.get('/sample-packs/carbon-fold.json')).json();
  const input=page.getByTestId('manifest-file');
  await input.setInputFiles({name:'manifest.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...manifest,unlistedDisplayOption:true}))});
  await expect(page.getByRole('alert')).toContainText(/invalid|allowlist|unrecognized/i);
  await input.setInputFiles({name:'manifest.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(manifest))});
  await expect(page.getByText(/manifest validated/i).first()).toBeVisible();
  const m={...manifest,title:'Granite Study',slug:'granite-study'};
  await input.setInputFiles({name:'granite.zip',mimeType:'application/zip',buffer:Buffer.from(zipSync({'manifest.json':Buffer.from(JSON.stringify(m))}))});
  await expect(page.getByLabel('Title',{exact:true})).toHaveValue('Granite Study');
  await page.getByRole('button',{name:'Save to local queue'}).click();
  await expect(page.getByText(/saved to local queue/i).first()).toBeVisible();
  await page.goto('/account/',{waitUntil:'networkidle'});
  const exp=page.getByRole('button',{name:/Export manifest: Granite Study/});
  const [saved]=await Promise.all([page.waitForEvent('download'),exp.click()]);
  expect(JSON.parse(await readFile((await saved.path())!,'utf8'))).toMatchObject(m);
  const del=page.getByRole('button',{name:/Delete draft: Granite Study/});await del.click();
  await page.keyboard.press('Escape');await expect(del).toBeFocused();
  await del.click();await page.getByRole('dialog').getByRole('button',{name:'Delete draft',exact:true}).click();await expect(del).toHaveCount(0);
  await page.reload({waitUntil:'networkidle'});await expect(del).toHaveCount(0);
});

test('release sample: expandable checksum copies the exact digest, Escape restores focus', async ({page,context,request})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write'],{origin});
  await page.goto('/download/',{waitUntil:'networkidle'});
  const summary=page.locator('summary').filter({hasText:'SHA-256 checksum'});await summary.click();
  const b=page.getByRole('button',{name:'Copy SHA-256 checksum'});await b.click();await expect(b).toContainText('Copied');
  const data=await(await request.get('/release/channel-notes.txt')).body();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(createHash('sha256').update(data).digest('hex'));
  await page.keyboard.press('Escape');await expect(b).toBeHidden();await expect(summary).toBeFocused();
});

test('home with WebGL unavailable: original static artwork and shell controls survive',async({page})=>{
  // Emulate a browser that does not expose a GPU context, without injecting site data.
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=new Proxy(original,{
      apply(target,receiver,args){if(/^webgl2?$|^experimental-webgl$/.test(String(args[0])))return null;return Reflect.apply(target,receiver,args);}
    });
  });
  await page.goto('/',{waitUntil:'networkidle'});
  const stage=page.locator('[data-hero-stage]');
  await expect(stage.locator('[data-atmosphere]')).toHaveAttribute('data-atmosphere','static');
  expect(await stage.locator('.stage-etch img').evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await stage.getByRole('group',{name:'Shell mode'}).getByRole('button',{name:'Dock'}).click();
  await expect(stage).toHaveAttribute('data-mode','Dock');
});

test('home graphics: real WebGL context loss switches to fallback; restore resumes',async({page})=>{
  await page.goto('/',{waitUntil:'networkidle'});
  const atmo=page.locator('[data-atmosphere]');
  await atmo.scrollIntoViewIfNeeded();
  await expect(atmo).toHaveAttribute('data-atmosphere','webgl');
  const canvas=atmo.locator('canvas');
  const supported=await canvas.evaluate(e=>{
    const gl=(e as HTMLCanvasElement).getContext('webgl2');
    const ext=gl?.getExtension('WEBGL_lose_context');
    if(!ext)return false;
    Object.defineProperty(e,'qaRestoreGraphics',{value:()=>ext.restoreContext(),configurable:true});
    ext.loseContext();return true;
  });
  expect(supported,'WEBGL_lose_context must be available for this GPU recovery check').toBeTruthy();
  await expect(atmo).toHaveAttribute('data-atmosphere','static');
  await canvas.evaluate(e=>(e as HTMLCanvasElement & {qaRestoreGraphics:()=>void}).qaRestoreGraphics());
  await expect(atmo).toHaveAttribute('data-atmosphere','webgl');
});

test('widgets and project notes: pet controls, strip pinning and keyboard disclosures',async({page})=>{
  await page.goto('/widgets/',{waitUntil:'networkidle'});
  for(const pose of ['Walk','Sit','Eat','Sleep']){
    const button=page.getByRole('button',{name:pose,exact:true});await button.click();await expect(button).toHaveAttribute('aria-pressed','true');
  }
  const strip=page.getByRole('button',{name:'Toggle slim-strip preview'});await strip.focus();await page.keyboard.press('Enter');await expect(strip).toHaveAttribute('aria-pressed','true');
  await page.goto('/about/',{waitUntil:'networkidle'});
  const question=page.locator('details:not([open]) summary').first(); const label=await question.innerText();
  await question.focus();await page.keyboard.press('Enter');
  const expanded=page.locator('details[open]').filter({has:page.locator('summary').filter({hasText:label.trim()})});
  await expect(expanded).toBeVisible();await page.keyboard.press('Escape');await expect(expanded).toHaveCount(0);
});

test('upload return path preserves validated fields; another preview profile has its own queue',async({page,request})=>{
  await page.goto('/skins/upload/',{waitUntil:'networkidle'});
  const bytes=await(await request.get('/sample-packs/vector-dial.json')).body();
  await page.getByTestId('manifest-file').setInputFiles({name:'manifest.json',mimeType:'application/json',buffer:bytes});
  await expect(page.getByLabel('Title',{exact:true})).toHaveValue('Vector Dial');
  const image=page.getByLabel('Choose optional preview image');
  await image.setInputFiles({name:'not-an-image.txt',mimeType:'text/plain',buffer:Buffer.from('A plain text note')});
  await expect(page.getByRole('alert')).toContainText(/choose a PNG|image format/i);
  const tinyPng=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=2;c.height=2;
    const ctx=c.getContext('2d')!;ctx.fillStyle='#303438';ctx.fillRect(0,0,2,2);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await image.setInputFiles({name:'tiny-proof.png',mimeType:'image/png',buffer:Buffer.from(tinyPng,'base64')});
  await expect(page.getByRole('button',{name:'Remove preview image'})).toBeVisible();
  await page.getByRole('button',{name:'Sign in to save draft'}).click();await expect(page).toHaveURL(/\/login\/\?next=/);
  await page.getByRole('button',{name:'Continue as guest'}).click();
  await expect(page).toHaveURL(/\/skins\/upload\/$/);
  await expect(page.getByLabel('Title',{exact:true})).toHaveValue('Vector Dial');
  await page.getByRole('button',{name:'Save to local queue'}).click();await expect(page.getByText(/Saved to local queue/i).first()).toBeVisible();
  await page.goto('/account/',{waitUntil:'networkidle'});await expect(page.getByRole('button',{name:'Export manifest: Vector Dial'})).toBeVisible();
  await page.getByRole('button',{name:'Sign out'}).click();await expect(page).toHaveURL(/\/login\/?$/);await page.waitForLoadState('networkidle');
  await page.getByLabel('Local Display Name').fill('Second');
  await page.getByRole('button',{name:'Open local profile'}).click();
  await expect(page).toHaveURL(/\/account\/?$/);await expect(page.getByRole('button',{name:'Sign out'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Export manifest: Vector Dial'})).toHaveCount(0);
});


test('tools hub: keyboard copy, exact commands, anchors and mobile fit', async ({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write'],{origin});
  await page.goto('/tools/#ffmpeg',{waitUntil:'networkidle'});
  for(const [id,title,command] of [
    ['ffmpeg','FFmpeg Media Engine','winget install -e --id Gyan.FFmpeg.Essentials'],
    ['libreoffice','LibreOffice Document Engine','winget install -e --id TheDocumentFoundation.LibreOffice'],
  ]){
    await page.locator(`.engine-jumps a[href="#${id}"]`).click();
    await expect(page).toHaveURL(new RegExp('#'+id+'$'));
    const card=page.locator('#'+id);
    await expect(card.getByRole('heading',{name:title})).toBeVisible();
    await expect(card.getByRole('link',{name:'Open in JugaadOS Settings'})).toHaveAttribute('href','jugaados://engines/'+id);
    await expect(card.getByText(command,{exact:true})).toBeVisible();
    const copy=card.getByRole('button',{name:'Copy '+title+' PowerShell command'});
    await copy.focus();
    await page.keyboard.press('Enter');
    await expect(card.getByRole('status')).toContainText('Command copied.');
    await expect(copy).toBeFocused();
    expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(command);
  }
  await page.setViewportSize({width:390,height:844});
  await page.goto('/tools/#libreoffice',{waitUntil:'networkidle'});
  await checkFrame(page,'tools mobile anchor');
  await expect(page.locator('#libreoffice')).toBeInViewport();
});

test('tools hub: clipboard failure still offers manual selectable command', async ({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('Clipboard denied');}},configurable:true});
  });
  await page.goto('/tools/',{waitUntil:'networkidle'});
  const card=page.locator('#ffmpeg');
  const copy=card.getByRole('button',{name:'Copy FFmpeg Media Engine PowerShell command'});
  await copy.focus();
  await page.keyboard.press('Space');
  await expect(card.getByRole('status')).toContainText('Copy unavailable');
  await expect(copy).toBeFocused();
  await expect(card.locator('code')).toHaveText('winget install -e --id Gyan.FFmpeg.Essentials');
});
