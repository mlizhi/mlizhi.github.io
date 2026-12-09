(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#main-nav');
  const closeMenu = () => {
    toggle.setAttribute('aria-expanded', 'false');
    nav.classList.remove('is-open');
  };
  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(expanded));
    nav.classList.toggle('is-open', expanded);
  });
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.header-inner')) closeMenu();
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', closeMenu);

  const languageLink = document.querySelector('.language-switch');
  const languageBase = languageLink.getAttribute('href');
  const syncLanguageAnchor = () => languageLink.setAttribute('href', languageBase + window.location.hash);
  window.addEventListener('hashchange', syncLanguageAnchor);
  syncLanguageAnchor();

  const navigationLinks = [...nav.querySelectorAll('a')];
  const sections = navigationLinks.map(link => document.querySelector(link.hash));
  let scheduled = false;
  const updateActiveSection = () => {
    const offset = document.querySelector('.site-header').getBoundingClientRect().height + 100;
    let active = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= offset) active = section;
    }
    navigationLinks.forEach(link => {
      if (link.hash === `#${active.id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    scheduled = false;
  };
  window.addEventListener('scroll', () => {
    if (!scheduled) { scheduled = true; window.requestAnimationFrame(updateActiveSection); }
  }, {passive:true});
  updateActiveSection();

  const filters = document.querySelector('.pub-filters');
  filters.hidden = false;
  const papers = [...document.querySelectorAll('#published-list > li')];
  filters.addEventListener('click', event => {
    const button = event.target.closest('button[data-filter]');
    if (!button) return;
    filters.querySelectorAll('button').forEach(el => el.setAttribute('aria-pressed', String(el === button)));
    let count = 0;
    papers.forEach(paper => {
      paper.hidden = button.dataset.filter === 'selected' && paper.dataset.selected !== 'true';
      if (!paper.hidden) count++;
    });
    document.querySelector('#filter-status').textContent = document.documentElement.lang === 'en'
      ? `Showing ${count} published papers.` : `显示 ${count} 篇正式发表论文。`;
  });
})();
