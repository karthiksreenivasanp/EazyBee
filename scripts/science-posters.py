"""Render clean local fallback artwork from our procedural drawings."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,subprocess
out=Path('public/science/art')
js=subprocess.check_output(['node_modules/.bin/esbuild','public/science/motion.js','--bundle','--global-name=FieldClub','--format=iife'],text=True)
with sync_playwright() as driver:
    browser=driver.chromium.launch(channel='chrome',headless=True)
    page=browser.new_page(offline=True)
    page.add_script_tag(content=js)
    for prefix in ['', 'Flora','Orbit','Mira','Jay','Pip','Zuri','Rafi','Noor','Kavi','Tara']:
        for pose in (['Hi'] if prefix in ['Pip','Zuri','Rafi','Noor','Kavi','Tara'] else ['Welcome','Cheer','Think','Explain','Wink','Focus']):
            name=prefix+pose
            png=page.evaluate("""key=>{
              const canvas=document.createElement('canvas');canvas.width=540;canvas.height=480;
              FieldClub.drawFrame(canvas,key,13);
              return canvas.toDataURL('image/webp',.98).split(',')[1];
            }""",name)
            (out/(name.lower()+'-still.webp')).write_bytes(base64.b64decode(png))
    browser.close()
