import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workshops} from '../public/science/workshops.js';
import {clips} from '../public/science/voice-index.js';
import {voiceTracks} from '../public/science/animation.js';
import {grainAt,phaseOf} from '../site/beaker.js';
test('the field lab uses the same two spoken explanations as the Chapter 6 activity',()=>{
  for(const [id,,,,why] of workshops[6].items.slice(0,2)){
    const filename='mira-'+clips.get(why);
    assert.equal(filename,'mira-work-'+id+'.mp3');
    assert.ok(readFileSync('public/science/voice/'+filename).length>40000);
    assert.ok(voiceTracks[filename].length>450);
  }
});
test('sand forms a bed. Sugar dissolves. A completed trial holds its result',()=>{
  for(const id of ['sand','sugar']){
    assert.equal(phaseOf(id,0),'pour');
    assert.equal(phaseOf(id,2),'stir');
    assert.equal(phaseOf(id,6),id==='sand'?'settled':'dissolved');
    for(let i=0;i<145;i++){
      const end=grainAt(i,id,6);
      assert.deepEqual(grainAt(i,id,30),end);
      if(id==='sand')assert.ok(end.y>=305&&end.y<=340&&end.opacity===1);
      else assert.equal(end.opacity,0);
      for(const t of [.2,1.5,3,4.1,5]){
        const p=grainAt(i,id,t);
        assert.ok([p.x,p.y,p.opacity].every(Number.isFinite));
        assert.ok(p.opacity>=0&&p.opacity<=1);
        if(p.y>176)assert.ok(p.x>48&&p.x<292);
      }
    }
  }
});
test('the published demo has a launch link, recording, accessible transcript and Android fallback',()=>{
 const html=readFileSync('site/index.html','utf8');
 for(const text of ['href="science/"','href="mix-it-up.mp4"','aria-live="polite"','href="android.html"'])assert.ok(html.includes(text),text);
 assert.match(readFileSync('site/android.html','utf8'),/id="dl"/);
});

test('the voice preparation command sends each material explanation in Mira’s voice',async()=>{
 const {prepare}=await import('../scripts/lab-voices.mjs');
 const rows=[];
 const fake=async(url,{body,headers})=>{
   assert.equal(url,'https://api.sarvam.ai/text-to-speech');
   assert.equal(headers['api-subscription-key'],'test credential');
   rows.push(JSON.parse(body));
   return {ok:true,json:async()=>({audios:[Buffer.from('test output').toString('base64')]})};
 };
 const voices=await prepare('test credential',fake);
 assert.deepEqual(rows.map(x=>x.text),workshops[6].items.slice(0,2).map(row=>row[4]));
 assert.ok(rows.every(x=>x.speaker==='sanchita_en_companion'&&x.output_audio_codec==='mp3'));
 assert.deepEqual(voices.map(x=>x.file),['mira-work-sand.mp3','mira-work-sugar.mp3']);
 assert.deepEqual(voices.map(x=>x.audio.toString()),['test output','test output']);
 const {connected}=await import('../public/science/sarvam.js');
 assert.equal(connected(),false);
});
