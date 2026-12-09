import { readFile, writeFile, mkdir, rm, access } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const site = resolve(root, 'site');
const data = JSON.parse(await readFile(resolve(site, 'data/site.json'), 'utf8'));
for (const project of data.projects) {
  if (!['pi','participant','proposal'].includes(project.role)) throw new Error(`Invalid project role: ${project.role}`);
}
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url = value => {
  if (!value) return '';
  const parsed = new URL(value);
  if (parsed.protocol !== 'https:') throw new Error(`Only HTTPS links are supported: ${value}`);
  return esc(value);
};
const configuredUrl = process.env.SITE_URL || data.site.url;
const baseUrl = configuredUrl ? new URL(configuredUrl.replace(/\/?$/, '/')).href : '';
if (baseUrl) url(baseUrl);
if (data.profile.photo) {
  const photoPath = resolve(site, data.profile.photo);
  if (!photoPath.startsWith(resolve(site, 'assets') + sep)) throw new Error('Portrait must be in site/assets/.');
  await access(photoPath);
}
const published = data.publications.filter(p => p.status === 'published').sort((a,b) => b.date.localeCompare(a.date));
const accepted = data.publications.filter(p => p.status === 'accepted').sort((a,b) => (b.date || '').localeCompare(a.date || ''));
const ids = new Set();
const dois = new Set();
for (const p of data.publications) {
  if (ids.has(p.id)) throw new Error(`Duplicate publication id: ${p.id}`);
  ids.add(p.id);
  if (!['published','accepted'].includes(p.status)) throw new Error('Only published or accepted papers belong in the public data.');
  if (p.doi) {
    if (!/^10\.\d{4,9}\/\S+$/.test(p.doi)) throw new Error(`Invalid DOI: ${p.doi}`);
    if (dois.has(p.doi.toLowerCase())) throw new Error(`Duplicate DOI: ${p.doi}`);
    dois.add(p.doi.toLowerCase());
  }
  if (p.status === 'published' && (!p.year || !p.date || !p.doi || !p.url)) throw new Error(`Incomplete published citation: ${p.id}`);
}
const labels = {
  zh: {nav:['简介','项目','研究','论文','履历','荣誉','联系'],menu:'导航菜单',skip:'跳至正文',switch:'English',switchLabel:'Switch to English',portrait:'学术证件照',portraitNote:'照片待补充',projects:'科研项目',research:'研究方向',publications:'学术论文',education:'教育与任职',honors:'荣誉奖励',contact:'学术交流',selected:'代表性论文',all:'全部论文',question:'科学问题',method:'研究方法',application:'应用场景',pi:'主持',participant:'参与',proposal:'参与申请',role:'项目角色',number:'批准号',period:'执行期限',host:'依托单位',investigator:'项目负责人',published:'正式发表',accepted:'已录用',acceptedNote:'已录用论文单独列示；正式发表信息及 DOI 尚待补充。',paper:'期刊原文',conference:'出版页面',part:'Part',article:'文章',pages:'页',inChinese:'中文论文',contactNote:'公开联系方式将在确认后补充。',top:'返回顶部',update:'更新于',nojs:'本页内容与中英文切换无需 JavaScript；移动导航已完整展开。',count:n=>`${n} 篇正式发表论文`,publicationNote:'按正式出版时间倒序排列；姓名加粗表示本人。',projectNote:'展示本人主持的研究项目。'},
  en: {nav:['About','Projects','Research','Publications','Education','Honors','Contact'],menu:'Navigation menu',skip:'Skip to content',switch:'中文',switchLabel:'切换为中文',portrait:'Academic portrait',portraitNote:'Photo forthcoming',projects:'Research projects',research:'Research interests',publications:'Publications',education:'Education & appointments',honors:'Honors & awards',contact:'Academic exchange',selected:'Selected work',all:'All publications',question:'Research question',method:'Approach',application:'Applications',pi:'Principal investigator',participant:'Participant',proposal:'Proposal contributor',role:'Role',number:'Grant number',period:'Project period',host:'Host institution',investigator:'Principal investigator',published:'Published',accepted:'Accepted',acceptedNote:'Accepted work is listed separately. Final publication details and DOI are forthcoming.',paper:'Publisher page',conference:'Publisher page',part:'Part',article:'Article',pages:'pp.',inChinese:'In Chinese',contactNote:'Public contact details will be added once confirmed.',top:'Back to top',update:'Updated',nojs:'All content and the language switch work without JavaScript. Mobile navigation is expanded.',count:n=>`${n} published papers`,publicationNote:'Listed by formal publication date, newest first. My name is in bold.',projectNote:'Research projects led as principal investigator.'}
};
const external = (href, text, cls = '') => `<a class="${cls}" href="${url(href)}" target="_blank" rel="noopener noreferrer">${text}</a>`;
const personNames = new Set(['Yufeng Ma', 'Ma Yufeng', '马玉凤']);
const authors = names => names.map(name => personNames.has(name) ? `<strong>${esc(name)}</strong>` : esc(name)).join(', ');

for (const lang of ['zh','en']) {
  const t = labels[lang], l = value => typeof value === 'string' ? value : value[lang];
  const asset = lang === 'zh' ? './' : '../';
  const other = lang === 'zh' ? './en/index.html' : '../index.html';
  const zhHref = baseUrl || (lang === 'zh' ? './index.html' : '../index.html');
  const enHref = baseUrl ? `${baseUrl}en/` : (lang === 'zh' ? './en/index.html' : './index.html');
  const canonical = baseUrl ? `${baseUrl}${lang === 'en' ? 'en/' : ''}` : '';
  const sections = ['about','projects','research','publications','education','honors','contact'];
  const heading = (id, title, english) => `<div class="section-heading"><span class="eyebrow" aria-hidden="true">${english}</span><h2 id="${id}-title">${esc(title)}</h2></div>`;
  const publication = p => {
    const isAccepted = p.status === 'accepted';
    const details = [p.year, p.volume ? `${p.volume}${p.issue ? `(${p.issue})` : ''}${p.part ? `, ${t.part} ${p.part}` : ''}` : '', p.articleNumber ? `${t.article} ${p.articleNumber}` : '', p.pages ? `${t.pages} ${p.pages}` : ''].filter(Boolean).join(', ');
    return `<li class="publication" id="${esc(p.id)}" data-selected="${Boolean(p.selected)}">
      <div class="pub-year">${isAccepted ? `<span class="status">${t.accepted}</span>` : esc(p.year)}</div>
      <div class="pub-content">
        ${p.selected ? `<span class="pub-label">${t.selected}</span>` : ''}
        <h3>${p.url ? external(p.url,esc(p.title)) : esc(p.title)}</h3>
        ${lang === 'en' && p.titleEn ? `<p class="translation">${esc(p.titleEn)}</p>` : ''}
        <p class="authors">${authors(p.authors)}</p>
        <p class="citation"><cite>${esc(lang === 'en' && p.venueEn ? p.venueEn : p.venue)}</cite>${details ? `, ${esc(details)}.` : '.'}${lang === 'en' && p.venueEn ? ` <span class="language-note">(${t.inChinese})</span>` : ''}</p>
        ${p.doi || p.url ? `<div class="pub-links">${p.doi ? external(`https://doi.org/${p.doi}`,`<span class="doi-label">DOI</span> ${esc(p.doi)}`) : ''}${p.url ? external(p.url,p.id === '3487075-3487089' ? t.conference : t.paper) : ''}</div>` : ''}
      </div></li>`;
  };
  const contactFields = [['email',lang === 'zh' ? '邮箱' : 'Email'],['phone',lang === 'zh' ? '电话' : 'Phone'],['googleScholar','Google Scholar'],['orcid','ORCID'],['researchGate','ResearchGate'],['facultyPage',lang === 'zh' ? '学校教师主页' : 'University profile']];
  const contactLinks = contactFields.filter(([key]) => data.contact[key]).map(([key, label]) => {
    if (key === 'email') {
      const email = data.contact.email;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || /[?&#"<>]/.test(email)) throw new Error('Invalid public email address.');
      return `<a href="mailto:${esc(email)}">${esc(label)}<span>${esc(email)}</span></a>`;
    }
    if (key === 'phone') {
      const phone = data.contact.phone;
      if (!/^\+?[\d ()-]{6,24}$/.test(phone)) throw new Error('Invalid public phone number.');
      return `<a href="tel:${esc(phone.replace(/[ ()-]/g,''))}">${esc(label)}<span>${esc(phone)}</span></a>`;
    }
    return external(data.contact[key],esc(label));
  });
  const schema = {'@context':'https://schema.org','@type':'ProfilePage',dateModified:data.site.updated,inLanguage:lang === 'zh' ? 'zh-CN' : 'en',mainEntity:{'@type':'Person',name:l(data.profile.name),alternateName:l(data.profile.secondaryName),jobTitle:l(data.profile.role),affiliation:{'@type':'CollegeOrUniversity',name:l(data.profile.university)},alumniOf:[{'@type':'CollegeOrUniversity',name:'National University of Defense Technology'},{'@type':'CollegeOrUniversity',name:'Northeast Forestry University'}],knowsAbout:data.research.directions.map(r=>l(r.title))}};
  if (canonical) schema.url = canonical;
  const structured = JSON.stringify(schema).replace(/</g,'\\u003c');
  const photoPosition = data.profile.photoPosition === 'top' ? 'portrait-top' : '';
  const html = `<!doctype html>
<html lang="${lang === 'zh' ? 'zh-CN' : 'en'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(l(data.site.title))}</title>
  <meta name="description" content="${esc(l(data.site.description))}">
  <meta name="author" content="Yufeng Ma">
  <meta name="color-scheme" content="light">
  <meta name="theme-color" content="#15354f">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta property="og:type" content="profile">
  <meta property="og:title" content="${esc(l(data.site.title))}">
  <meta property="og:description" content="${esc(l(data.site.description))}">
  <meta property="og:locale" content="${lang === 'zh' ? 'zh_CN' : 'en_US'}">
  ${canonical ? `<link rel="canonical" href="${esc(canonical)}"><meta property="og:url" content="${esc(canonical)}">` : ''}
  <link rel="alternate" hreflang="zh-CN" href="${esc(zhHref)}">
  <link rel="alternate" hreflang="en" href="${esc(enHref)}">
  <link rel="alternate" hreflang="x-default" href="${esc(zhHref)}">
  <link rel="icon" href="${asset}assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${asset}assets/style.css">
  <script type="application/ld+json">${structured}</script>
  <script defer src="${asset}assets/app.js"></script>
</head>
<body>
<a class="skip-link" href="#main">${t.skip}</a>
<header class="site-header">
  <div class="header-inner container">
    <a class="brand" href="#about" aria-label="${esc(l(data.profile.name))}">${lang === 'zh' ? '马玉凤' : 'Yufeng Ma'}<span>${lang === 'zh' ? 'Yufeng Ma' : '马玉凤'}</span></a>
    <button class="menu-toggle" type="button" aria-controls="main-nav" aria-expanded="false"><span class="menu-icon" aria-hidden="true"></span><span>${t.menu}</span></button>
    <nav id="main-nav" class="main-nav" aria-label="${t.menu}">${sections.map((id,i)=>`<a href="#${id}">${t.nav[i]}</a>`).join('')}</nav>
    <a class="language-switch" href="${other}" lang="${lang === 'zh' ? 'en' : 'zh-CN'}" hreflang="${lang === 'zh' ? 'en' : 'zh-CN'}" aria-label="${t.switchLabel}">${t.switch}</a>
  </div>
</header>
<main id="main">
  <section id="about" class="hero container" aria-labelledby="profile-name">
    <div class="portrait-column">
      <div class="portrait ${photoPosition} ${data.profile.photo ? 'portrait-photo' : ''}">${data.profile.photo ? `<img src="${asset}${esc(data.profile.photo)}" alt="${esc(l(data.profile.name))}" width="${esc(data.profile.photoWidth || 480)}" height="${esc(data.profile.photoHeight || 600)}" fetchpriority="high">` : `<div class="portrait-placeholder"><svg viewBox="0 0 80 92" width="80" height="92" aria-hidden="true"><circle cx="40" cy="27" r="16"/><path d="M9 83c0-21 12-32 31-32s31 11 31 32"/></svg><span>${t.portrait}</span><small>${t.portraitNote}</small></div>`}</div>
      <p class="portrait-caption">${lang === 'zh' ? '北京信息科技大学' : 'Beijing, China'}<span>${lang === 'zh' ? 'BEIJING · CHINA' : 'Beijing Information Science and Technology University'}</span></p>
    </div>
    <div class="profile-content">
      <p class="eyebrow hero-eyebrow">${esc(l(data.profile.focus))}</p>
      <h1 id="profile-name">${esc(l(data.profile.name))}<span>${esc(l(data.profile.secondaryName))}</span></h1>
      <p class="role">${esc(l(data.profile.role))}</p>
      <p class="affiliation">${esc(l(data.profile.school))}<br>${esc(l(data.profile.university))}</p>
      <div class="intro">${data.profile.intro.map(p=>`<p>${esc(l(p))}</p>`).join('')}</div>
      <div class="hero-links"><a class="button-primary" href="#publications">${t.selected}</a><a class="button-text" href="#projects">${t.projects}</a></div>
    </div>
  </section>
  <section id="projects" class="section container" aria-labelledby="projects-title">
    ${heading('projects',t.projects,'PROJECTS')}
    <div class="section-content">${data.projects.every(p=>p.role === 'pi') ? `<p class="section-intro">${t.projectNote}</p>` : ''}
      ${data.projects.map(p=>`<article class="project ${p.featured ? 'project-featured' : ''}" id="${esc(p.id)}"><div class="project-topline"><p class="project-category">${esc(l(p.category))}</p><span class="status">${esc(l(p.status))}</span></div><h3>${esc(l(p.title))}</h3><p class="project-summary">${esc(l(p.summary))}</p><dl class="project-meta"><div><dt>${t.number}</dt><dd>${esc(p.number)}</dd></div><div><dt>${t.period}</dt><dd>${esc(p.period)}</dd></div><div><dt>${t.role}</dt><dd>${esc(t[p.role])}</dd></div><div><dt>${t.investigator}</dt><dd>${esc(l(p.principalInvestigator))}</dd></div><div><dt>${t.host}</dt><dd>${esc(l(p.institution))}</dd></div></dl></article>`).join('')}
    </div>
  </section>
  <section id="research" class="section container" aria-labelledby="research-title">
    ${heading('research',t.research,'RESEARCH')}
    <div class="section-content"><p class="section-intro research-intro">${esc(l(data.research.intro))}</p><div class="research-grid">${data.research.directions.map(r=>`<article class="research-item" id="${esc(r.id)}"><h3>${esc(l(r.title))}</h3>${lang === 'zh' ? `<p class="research-en" lang="en">${esc(r.title.en)}</p>` : ''}<p class="research-summary">${esc(l(r.summary))}</p></article>`).join('')}</div></div>
  </section>
  <section id="publications" class="section container" aria-labelledby="publications-title">
    ${heading('publications',t.publications,'PUBLICATIONS')}
    <div class="section-content"><div class="pub-toolbar"><p class="section-intro">${t.count(published.length)}</p><div class="pub-filters" role="group" aria-label="${t.publications}" hidden><button type="button" data-filter="all" aria-pressed="true">${t.all}</button><button type="button" data-filter="selected" aria-pressed="false">${t.selected}</button></div></div><p class="pub-note">${t.publicationNote}</p><p class="sr-only" id="filter-status" role="status" aria-live="polite"></p><ol class="publications-list" id="published-list">${published.map(publication).join('')}</ol>
      ${accepted.length ? `<div class="accepted-group"><h3 class="accepted-heading">${t.accepted}</h3><p class="pub-note">${t.acceptedNote}</p><ol class="publications-list accepted-list">${accepted.map(publication).join('')}</ol></div>` : ''}
    </div>
  </section>
  <section id="education" class="section container" aria-labelledby="education-title">
    ${heading('education',t.education,'BACKGROUND')}
    <div class="section-content"><ol class="timeline">${data.education.map(e=>`<li><p class="timeline-date">${esc(l(e.period))}</p><div><h3>${esc(l(e.institution))}</h3><p class="qualification">${esc(l(e.qualification))}</p><p class="timeline-detail">${esc(l(e.detail))}</p></div></li>`).join('')}</ol></div>
  </section>
  <section id="honors" class="section container" aria-labelledby="honors-title">
    ${heading('honors',t.honors,'RECOGNITION')}
    <div class="section-content"><ul class="honors-list">${[...data.honors].sort((a,b)=>b.year-a.year).map(h=>`<li><span class="honor-year">${h.year}</span><div><h3>${esc(l(h.title))}</h3><p>${esc(l(h.organization))}</p></div></li>`).join('')}</ul></div>
  </section>
  <section id="contact" class="section contact-section container" aria-labelledby="contact-title">
    ${heading('contact',t.contact,'CONTACT')}
    <div class="section-content"><p class="contact-intro">${esc(l(data.contact.intro))}</p><p class="contact-affiliation">${esc(l(data.profile.school))}<br>${esc(l(data.profile.university))}</p>${contactLinks.length ? `<div class="contact-links">${contactLinks.join('')}</div>` : `<p class="contact-note">${t.contactNote}</p>`}</div>
  </section>
</main>
<footer class="site-footer"><div class="container footer-inner"><p>© ${data.site.updated.slice(0,4)} ${esc(l(data.profile.name))}<span>${t.update} ${esc(data.site.updated)}</span></p><a href="#about">${t.top}</a></div></footer>
<noscript><p class="noscript-note container">${t.nojs}</p></noscript>
</body>
</html>
`;
  const output = resolve(site, lang === 'en' ? 'en/index.html' : 'index.html');
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,html);
}
await writeFile(resolve(site,'.nojekyll'),'');
if (baseUrl) {
  await writeFile(resolve(site,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['','en/'].map(p=>`<url><loc>${esc(baseUrl+p)}</loc><lastmod>${data.site.updated}</lastmod></url>`).join('')}</urlset>\n`);
  await writeFile(resolve(site,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${baseUrl}sitemap.xml\n`);
} else {
  await rm(resolve(site,'sitemap.xml'),{force:true});
  await writeFile(resolve(site,'robots.txt'),'User-agent: *\nAllow: /\n');
}
console.log(`Generated Chinese and English pages: ${published.length} published, ${accepted.length} accepted. ${baseUrl ? 'Canonical URL: '+baseUrl : 'Canonical URL omitted until a public site URL is configured.'}`);
