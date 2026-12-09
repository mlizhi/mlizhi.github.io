import { readFile, readdir, stat, realpath } from 'node:fs/promises';
import { resolve, dirname, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = resolve(dirname(fileURLToPath(import.meta.url)),'../site');
const data = JSON.parse(await readFile(resolve(root,'data/site.json'),'utf8'));
const published = data.publications.filter(p=>p.status==='published').sort((a,b)=>b.date.localeCompare(a.date));
const accepted = data.publications.filter(p=>p.status==='accepted');
const decode = s => s.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'");
let localLinks = 0;
for (const page of ['index.html','en/index.html']) {
  const path = resolve(root,page);
  const html = await readFile(path,'utf8');
  assert.equal((html.match(/<h1\b/g)||[]).length,1,`${page}: one H1`);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length,`${page}: unique IDs`);
  assert.match(html,/<meta name="description" content="[^"]{20,}"/);
  JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const link = decode(m[1]);
    if (link.startsWith('https:') || link.startsWith('mailto:') || link.startsWith('tel:')) continue;
    assert(!/^(javascript:|http:|\/\/)/i.test(link),`Unexpected URL: ${link}`);
    const [file,hash] = link.split('#');
    if (!file) { assert(ids.includes(hash),`Missing anchor ${link}`); continue; }
    const target = resolve(dirname(path),file);
    assert(target.startsWith(root+sep));
    await stat(target);
    localLinks++;
  }
  let last = 0;
  for (const p of published) {
    const pos = html.indexOf(`id="${p.id}"`);
    assert(pos>last,`${page}: publication date order`); last=pos;
    assert(html.includes(`https://doi.org/${p.doi}`));
  }
  for (const p of accepted) assert(html.indexOf(`id="${p.id}"`)>last);
  const contactHtml = html.match(/<section id="contact".*?<\/section>/s)[0];
  const visibleContacts = Object.entries(data.contact).filter(([key,value])=>key!=='intro' && value).length;
  assert.equal((contactHtml.match(/<a\b/g)||[]).length,visibleContacts,'Only configured contact links are displayed');
  assert.equal((html.match(/<strong>(?:Yufeng Ma|马玉凤|Ma Yufeng)<\/strong>/g)||[]).length,data.publications.length,'Self author emphasized on every paper');
}
const allowed = new Set(['.html','.css','.js','.json','.svg','.webp','.png','.jpg','.jpeg','.ico','.txt','.xml']);
let files = 0;
async function inspect(dir) {
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    const p=resolve(dir,entry.name);
    assert(!entry.isSymbolicLink(),`Public symlink not allowed: ${p}`);
    if(entry.isDirectory()) { await inspect(p); continue; }
    assert(entry.name === '.nojekyll' || allowed.has(extname(entry.name)),`Unexpected public file: ${p}`);
    assert((await realpath(p)).startsWith(root+sep));
    if (['.html','.js','.json','.css','.txt','.xml'].includes(extname(entry.name))) {
      const text=await readFile(p,'utf8');
      assert(!/系统填写\.docx|source-text|\/Users\/|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|身份证|政治面貌|出生日期|学号/.test(text),`Private material detected in ${p}`);
      assert(!/(?<!\d)\d{17}[\dXx](?!\d)/.test(text),`Possible identity number: ${p}`);
    }
    files++;
  }
}
await inspect(root);
console.log(`PASS: ${files} public files; ${localLinks} local links; bilingual HTML, metadata, unique anchors, publication order, self-author names and public-file exclusions.`);
