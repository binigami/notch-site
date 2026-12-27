import {test, expect, checkFrame} from './fixtures';
import {slotNames} from '../src/lib/skins/slots';

for(const width of [390,1280]) for(const colorScheme of ['dark','light'] as const){
  test.describe('Playground '+width+' '+colorScheme,()=>{
    test.use({viewport:{width,height:width===390?844:720},colorScheme,hasTouch:width===390});
    test('switches layouts, opens overlays and mixes independent slots',async({page})=>{
      await page.goto('/',{waitUntil:'networkidle'});
      await page.getByRole('link',{name:'Try interactive demo'}).click();
      const lab=page.locator('#playground'), bar=lab.locator('.bar');
      await expect(bar).toBeInViewport({ratio:1});
      const button=(name:string)=>lab.getByRole('button',{name,exact:true});
      for(const [i,label] of ['Split into Widgets','Combine into Island','Docked Taskbar'].entries()){
        await button(label).click();
        await expect(bar).toHaveAttribute('data-layout',String(i));
        await expect(bar.locator(':scope > div')).toHaveCount(4);
        await checkFrame(page,label);
      }
      for(const name of ['Start','Calendar & Media Hub','Quick Settings','Clipboard','Alt+Tab','System tray']){
        await button(name).click();
        await expect(lab.getByRole('region',{name,exact:true})).toBeVisible();
        if(name==='Start'){
          await lab.getByLabel('Inline calculator').fill('12 * 7');
          await expect(lab.locator('output')).toHaveText('= 84');
        }
        await button('Close preview').click();
      }
      await button('Dynamic Notch').click();
      await lab.locator('input[type=file]').setInputFiles({name:'local.txt',mimeType:'text/plain',buffer:Buffer.from('sample')});
      await expect(lab.locator('.drop')).toContainText('local.txt');
      await page.keyboard.press('Escape');
      if(width===390) await button('Floating Dock').tap();
      else await button('Floating Dock').hover();
      await button('Launch Settings Studio').click();
      await expect(lab.locator('.preview')).toContainText('Settings Studio');
      const picker=lab.getByRole('combobox');
      await expect(picker.locator('option')).toHaveCount(8);
      const targets={notch_closed:'.notch',notch_expanded:'.notch',dock:'.wheel',taskbar:'.bar',start_menu:'.preview',wallpaper:'.desk',widgets:'.widget',settings:'.preview'};
      for(const slot of slotNames){
        await picker.selectOption(slot);
        await button(slot==='taskbar'?'Obsidian':'Theme Accent').click();
        await expect(lab.locator(targets[slot]+(slot==='wallpaper'?'[data-wall="3"]':slot==='taskbar'?'.tint-1':'.tint-3'))).toBeVisible();
      }
      await expect(bar).toHaveClass(/tint-1/);
      await button('Reset style').click();
      await expect(bar).toHaveClass(/tint-0/);
      await checkFrame(page,'mixer');
    });
  });
}
