import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { copy } from '../content/site/locales.mjs';
import { briefCopy } from '../content/site/brief-copy.mjs';
import { contactPage } from '../tools/contact-page.mjs';

test('The OEM route stays first across translations, with ODM available separately', () => {
  for (const [language, c] of Object.entries(copy)) {
    assert.match(c.hero.join(' '), /OEM/);
    assert.match(c.services[0][0], /OEM/);
    assert.match(c.services[1][0], /ODM/);
    const labels = briefCopy[language];
    assert.deepEqual(Object.keys(labels.types), ['oem','packaging','collaboration','odm','guidance']);
    const page = contactPage(language, c, () => '', '', '/', () => '', {phone: '', phoneDisplay: ''}, '');
    assert.ok(page.includes('<select name="projectType"><option value="oem">'));
    assert.ok(page.includes(labels.modelLabel));
    assert.ok(page.includes('id="email-draft" hidden'));
  }
});

test('Project choice follows the buyer into the email, invalidating drafts after edits', () => {
  const script = readFileSync(new URL('../web/site.js', import.meta.url), 'utf8');
  const block = script.slice(script.indexOf('    const campaignKeys ='),script.lastIndexOf('  };'));
  for (const [query, expected] of [['', 'OEM customization'], ['?type=odm','ODM development'],
    ['?type=constructor','OEM customization'], ['?type=packaging','Private label and packaging']]) {
    const listeners = {};
    const ids = {};
    const getElementById = id => ids[id] ??= {
      addEventListener(event, cb) { listeners[id + event] = cb; },
      focus() {}, removeAttribute(key) { delete this[key]; }
    };
    const inputs = {projectType:'oem',company:'Example',quantity:'1500',product:'Sports headphones',
      country:'UK',name:'',email:'',message:'Review logo placement'};
    const elements = Object.fromEntries(Object.entries(inputs).map(([key,value])=>[key,{value}]));
    const form = getElementById('project-form');
    Object.assign(form, {elements:{...elements,namedItem:k=>elements[k]}, reportValidity:()=>true,
      querySelectorAll:()=>Object.values(elements)});
    getElementById('form-messages').textContent = JSON.stringify(briefCopy.en);
    runInNewContext('(()=>{'+block+'})()', {window:{location:new URL('https://isoudaudio.com/contact/'+query)},
      URL,URLSearchParams,document:{getElementById}});
    listeners['project-formsubmit']({preventDefault(){}});
    const mail = new URL(ids['email-brief'].href);
    assert.equal(mail.pathname,'lisa_li@rawisoud.com');
    assert.ok(mail.searchParams.get('subject').includes(expected));
    assert.ok(mail.searchParams.get('body').includes('Project type: '+expected));
    assert.ok(new URL(ids['brief-whatsapp'].href).searchParams.get('text').includes(expected));
    listeners['project-formchange']();
    assert.equal(ids['email-draft'].hidden,true);
    assert.equal(ids['email-brief'].href,undefined);
  }
});
