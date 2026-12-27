(() => {
  'use strict';

  const init = () => {
    const root = document.documentElement;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = window.matchMedia('(max-width: 1100px)');
    const watch = (query, listener) => {
      if (query.addEventListener) query.addEventListener('change', listener);
      else if (query.addListener) query.addListener(listener);
    };
    const locks = new Set();
    let originalOverflow = document.body.style.overflow;
    const lockScroll = (key, locked) => {
      if (locked && !locks.size) originalOverflow = document.body.style.overflow;
      if (locked) locks.add(key);
      else locks.delete(key);
      document.body.style.overflow = locks.size ? 'hidden' : originalOverflow;
    };

    const menu = document.querySelector('.menu-button');
    const nav = document.querySelector('.main-nav');
    const languages = [...document.querySelectorAll('details.lang')];
    let closeMenu = () => {};
    if (menu && nav) {
      nav.id ||= 'main-navigation';
      menu.setAttribute('aria-controls', nav.id);
      menu.setAttribute('aria-expanded', 'false');
      if (menu.tagName === 'BUTTON') menu.type = 'button';
      const menuBackground = [...document.querySelectorAll('main, footer')].map(element => ({element,inert:element.inert}));
      const updateMenu = (open, restoreFocus = false) => {
        open = Boolean(open && mobile.matches);
        nav.classList.toggle('nav-open', open);
        nav.inert = mobile.matches && !open;
        menuBackground.forEach(({element,inert}) => { element.inert = open || inert; });
        menu.setAttribute('aria-expanded', String(open));
        lockScroll('menu', open);
        if (open) languages.forEach((language) => { language.open = false; });
        if (restoreFocus) menu.focus();
      };
      closeMenu = (restoreFocus = false) => updateMenu(false, restoreFocus);
      menu.addEventListener('click', () => updateMenu(!nav.classList.contains('nav-open')));
      nav.addEventListener('click', (event) => {
        if (event.target.closest('a')) closeMenu();
      });
      document.addEventListener('click', (event) => {
        if (nav.classList.contains('nav-open') && !nav.contains(event.target) && !menu.contains(event.target)) closeMenu();
      });
      watch(mobile, () => closeMenu());
      updateMenu(false);
    }

    languages.forEach((language, index) => {
      const summary = language.querySelector('summary');
      const list = language.querySelector('.lang-list');
      if (summary && list) {
        list.id ||= `language-options-${index + 1}`;
        summary.setAttribute('aria-controls', list.id);
        summary.setAttribute('aria-expanded', String(language.open));
      }
      language.addEventListener('toggle', () => {
        summary?.setAttribute('aria-expanded', String(language.open));
        if (language.open) languages.forEach((other) => { if (other !== language) other.open = false; });
      });
    });
    document.addEventListener('click', (event) => {
      languages.forEach((language) => { if (!language.contains(event.target)) language.open = false; });
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      const language = languages.find((item) => item.open);
      if (language) {
        language.open = false;
        language.querySelector('summary')?.focus();
        event.preventDefault();
      } else if (nav?.classList.contains('nav-open')) {
        closeMenu(true);
        event.preventDefault();
      }
    });

    const reveals = [...document.querySelectorAll('[data-reveal]')];
    let revealObserver;
    const showAll = () => {
      revealObserver?.disconnect();
      root.classList.remove('motion-ready');
      reveals.forEach((item) => item.classList.add('visible'));
    };
    if (!motion.matches && 'IntersectionObserver' in window && reveals.length) {
      try {
        revealObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
          });
        }, { threshold: 0, rootMargin: '0px 0px -24px 0px' });
        root.classList.add('motion-ready');
        reveals.forEach((item) => revealObserver.observe(item));
      } catch {
        showAll();
      }
    } else showAll();

    const layers = [...document.querySelectorAll('[data-parallax]')].map((element) => ({
      element,
      speed: Math.max(-0.3, Math.min(0.3, Number.parseFloat(element.dataset.parallax) || 0.08)),
      y: 0,
      originalTranslate: element.style.translate
    }));
    let frame = 0;
    const renderParallax = () => {
      frame = 0;
      if (motion.matches || document.hidden) return;
      const height = window.innerHeight;
      layers.forEach((layer) => {
        const rect = layer.element.getBoundingClientRect();
        const top = rect.top - layer.y;
        if (top > height + 100 || top + rect.height < -100) return;
        layer.y = Math.max(-60, Math.min(60, (height / 2 - top - rect.height / 2) * layer.speed));
        // Individual translate preserves the existing RTL mirror and CSS rotation.
        layer.element.style.translate = `0 ${layer.y.toFixed(2)}px`;
      });
    };
    const queueParallax = () => {
      if (!frame && layers.length && !motion.matches && !document.hidden) frame = window.requestAnimationFrame(renderParallax);
    };
    window.addEventListener('scroll', queueParallax, { passive: true });
    window.addEventListener('resize', queueParallax, { passive: true });
    document.addEventListener('visibilitychange', queueParallax);
    watch(motion, () => {
      if (motion.matches) {
        showAll();
        window.cancelAnimationFrame(frame);
        frame = 0;
        layers.forEach((layer) => { layer.element.style.translate = layer.originalTranslate; layer.y = 0; });
      } else queueParallax();
    });
    queueParallax();

    const filterGroups = [...document.querySelectorAll('.filters')];
    filterGroups.forEach((group) => {
      const buttons = [...group.querySelectorAll('[data-filter]')];
      const controlled = group.getAttribute('aria-controls');
      const scope = (controlled && document.getElementById(controlled)) || group.closest('section') || group.parentElement;
      const cards = [...scope.querySelectorAll('[data-category]')];
      const empty = scope.querySelector('[data-filter-empty], #product-empty, #no-platforms');
      const search = scope.querySelector('[data-product-search]');
      const counter = scope.querySelector('[data-product-count]');
      let selected;
      const filter = (button) => {
        selected = button;
        const query = (search?.value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const value = button.dataset.filter;
        let count = 0;
        buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
        cards.forEach((card) => {
          const categories = (card.dataset.category || '').split(/[\s,]+/);
          const inCategory = !value || value === 'all' || value === '*' || categories.includes(value);
          const model = (card.dataset.model || card.textContent || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          const visible = inCategory && (!query || model.includes(query));
          card.hidden = !visible;
          if (visible) count += 1;
        });
        if (empty) empty.hidden = count > 0;
        if (counter) counter.textContent = count + ' ' + counter.dataset.countLabel;
        queueParallax();
      };
      buttons.forEach((button) => {
        if (button.tagName === 'BUTTON') button.type = 'button';
        button.addEventListener('click', () => filter(button));
      });
      const active = buttons.find((button) => button.getAttribute('aria-pressed') === 'true') || buttons[0];
      if (active) filter(active);
      search?.addEventListener('input', () => filter(selected || active));
    });

    const dialog = document.getElementById('factory-film');
    if (dialog) {
      const video = dialog.querySelector('video');
      let opener;
      const closed = () => {
        video?.pause();
        lockScroll('film', false);
        if (opener?.isConnected) opener.focus({ preventScroll: true });
      };
      const close = () => {
        if (typeof dialog.close === 'function') dialog.close();
        else { dialog.removeAttribute('open'); closed(); }
      };
      document.querySelectorAll('[data-film]').forEach((trigger) => {
        if (trigger.tagName === 'BUTTON') trigger.type = 'button';
        trigger.setAttribute('aria-controls', dialog.id);
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.addEventListener('click', (event) => {
          event.preventDefault();
          if (dialog.hasAttribute('open')) return;
          opener = trigger;
          closeMenu();
          languages.forEach((language) => { language.open = false; });
          if (typeof dialog.showModal === 'function') dialog.showModal();
          else { dialog.setAttribute('open', ''); dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'true'); }
          lockScroll('film', true);
          dialog.querySelector('[data-close]')?.focus();
          if (!video) return;
          video.controls = true;
          video.playsInline = true;
          let changed = false;
          [video, ...video.querySelectorAll('source')].forEach((media) => {
            if (media.dataset.src && !media.getAttribute('src')) { media.setAttribute('src', media.dataset.src); changed = true; }
          });
          if (changed) video.load();
          const playing = video.play();
          playing?.catch(() => { /* The visible native controls remain available. */ });
        });
      });
      dialog.querySelectorAll('[data-close]').forEach((button) => {
        if (button.tagName === 'BUTTON') button.type = 'button';
        button.addEventListener('click', close);
      });
      dialog.addEventListener('close', closed);
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
      });
      dialog.addEventListener('keydown', (event) => {
        if (typeof dialog.showModal === 'function') return;
        if (event.key === 'Escape') { event.preventDefault(); close(); }
        if (event.key !== 'Tab') return;
        const focusable = [...dialog.querySelectorAll('button, a[href], video[controls], [tabindex="0"]')].filter((element) => !element.disabled);
        const first = focusable[0];
        const last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      });
    }

    // First-party session attribution only: paths, referring host and allowlisted
    // campaign tags. Never persist form entries, full URLs or personal details.
    const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
    const params = new URLSearchParams(window.location.search);
    const currentEntry = { sourcePath: window.location.pathname.slice(0, 240), createdAt: Date.now() };
    try { currentEntry.referrerHost = document.referrer ? new URL(document.referrer).hostname : ''; } catch {}
    campaignKeys.forEach(key => {
      const value = params.get(key);
      if (value && /^[a-zA-Z0-9 _./-]{1,100}$/.test(value)) currentEntry[key] = value;
    });
    let attribution = currentEntry;
    try {
      const stored = JSON.parse(sessionStorage.getItem('isoud-entry') || 'null');
      if (stored && typeof stored.sourcePath === 'string' && stored.sourcePath.startsWith('/') &&
          stored.sourcePath.length <= 240 && stored.createdAt <= Date.now() && Date.now() - stored.createdAt < 86400000) {
        attribution = stored;
        // An explicit new campaign starts a new source record.
        if (campaignKeys.some(key => currentEntry[key])) attribution = currentEntry;
      }
      sessionStorage.setItem('isoud-entry', JSON.stringify(attribution));
    } catch { /* In restricted browsing, use this page without persistent storage. */ }

    const form = document.getElementById('project-form');
    if (!form) return;
    const byId = id => document.getElementById(id);
    const messages = JSON.parse(byId('form-messages').textContent);
    const recipient = 'lisa_li@rawisoud.com';
    const panel = byId('email-draft');
    const body = byId('draft-body');
    const status = byId('form-status');
    let fullDraft = '';
    const projectTypes = {
      oem: 'OEM customization',
      packaging: 'Private label and packaging',
      collaboration: 'Brand collaboration',
      odm: 'ODM development',
      guidance: 'Model selection'
    };
    const typeField = form.elements.namedItem('projectType');
    const requestedType = params.get('type');
    if (typeField && Object.prototype.hasOwnProperty.call(projectTypes, requestedType)) typeField.value = requestedType;
    const model = params.get('product') || params.get('model');
    if (model) form.elements.product.value = model.trim().slice(0, 120);

    function invalidate() {
      panel.hidden = true;
      status.textContent = '';
      body.value = '';
      byId('email-brief').removeAttribute('href');
      byId('brief-whatsapp').removeAttribute('href');
    }
    form.addEventListener('input', invalidate);
    form.addEventListener('change', invalidate);
    form.addEventListener('submit', event => {
      event.preventDefault();
      for (const field of form.querySelectorAll('input, textarea')) field.value = field.value.trim();
      if (!form.reportValidity()) { invalidate(); return; }
      const get = name => form.elements.namedItem(name).value;
      const project = projectTypes[typeField?.value] || projectTypes.oem;
      const subject = 'iSoud ' + project + ' | ' + get('product') + ' | ' + get('company');
      const lines = ['Hello Lisa,', '', 'I would like to discuss the following project with iSoud.', '',
        'Project type: ' + project, 'Brand / company: ' + get('company'), 'Model or intended use: ' + get('product'),
        'Estimated units per model: ' + get('quantity')];
      if (get('country')) lines.push('Target market: ' + get('country'));
      lines.push('', get('message'), '', 'Best regards,', get('name') || get('company'));
      if (get('email')) lines.push('Reply email: ' + get('email'));
      lines.push('', 'Website entry: isoudaudio.com' + attribution.sourcePath);
      body.value = lines.join('\n');
      fullDraft = 'To: ' + recipient + '\nSubject: ' + subject + '\n\n' + body.value;
      byId('draft-address').textContent = recipient;
      byId('draft-subject').textContent = subject;
      byId('email-brief').href = 'mailto:' + recipient + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\r\n'));
      const chat = 'Hello Lisa, I am contacting you from ' + get('company') + ' about ' + project + ' for ' + get('product') + ' (' + get('quantity') + ' units per model).';
      byId('brief-whatsapp').href = 'https://wa.me/85264668976?text=' + encodeURIComponent(chat);
      panel.hidden = false;
      byId('draft-heading').focus();
    });
    byId('copy-draft').addEventListener('click', async () => {
      const full = fullDraft;
      try {
        await navigator.clipboard.writeText(full);
        status.textContent = messages.copied;
      } catch {
        // Keep the complete email selectable on browsers without clipboard access.
        body.value = full;
        body.focus();
        body.select();
        status.textContent = messages.manual;
      }
    });
    form.hidden = false;

  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
