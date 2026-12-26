/**
 * QAlify Web Application Logic
 * Supports:
 * 1. Articles Blog with filtering, search, and dynamic single article view
 * 2. Courses Catalog (full width, no blog sidebar)
 * 3. Interactive Course Player (dedicated sidebar with progress, topics, pagination & self-check Q&A)
 */

document.addEventListener('DOMContentLoaded', async () => {
  // State management
  const INITIAL_PAGE_SIZE = 10;
  const LOAD_MORE_STEP = 5;
  let visibleArticlesCount = INITIAL_PAGE_SIZE;
  let currentCategory = 'all';
  let searchQuery = '';
  let articlesData = [];
  let coursesData = [];
  let currentCourseManifest = null;
  let currentCourseSlug = '';
  let currentModuleSlug = '';

  // Main Section Views
  const blogView = document.getElementById('blogView');
  const mainFeedView = document.getElementById('mainFeedView');
  const articleDetailView = document.getElementById('articleDetailView');
  const articleDetailContent = document.getElementById('articleDetailContent');
  const coursesCatalogView = document.getElementById('coursesCatalogView');
  const coursePlayerView = document.getElementById('coursePlayerView');

  // Navigation Links
  const navBlog = document.getElementById('navBlog');
  const navCourses = document.getElementById('navCourses');
  const brandLogo = document.getElementById('brandLogo');
  const themeToggleBtn = document.getElementById('themeToggle');

  // -------------------------------------------------------------
  // THEME SWITCHER (DARK DEFAULT / LIGHT)
  // -------------------------------------------------------------
  const THEME_STORAGE_KEY = 'qalify_theme';
  let themeTransitionTimer = null;

  function getActiveTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function updateThemeToggleUI(theme) {
    if (!themeToggleBtn) return;
    const isLight = theme === 'light';
    themeToggleBtn.setAttribute('aria-pressed', String(isLight));
    themeToggleBtn.setAttribute(
      'aria-label',
      isLight ? 'Переключить на тёмную тему' : 'Переключить на светлую тему'
    );
    themeToggleBtn.setAttribute(
      'title',
      isLight ? 'Включить ночную тему' : 'Включить дневную тему'
    );
  }

  function applyTheme(theme, { persist = true, animate = false } = {}) {
    const normalized = theme === 'light' ? 'light' : 'dark';

    if (animate) {
      document.documentElement.classList.add('theme-transitioning');
      clearTimeout(themeTransitionTimer);
      themeTransitionTimer = setTimeout(() => {
        document.documentElement.classList.remove('theme-transitioning');
      }, 360);
    }

    if (normalized === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }

    updateThemeToggleUI(normalized);

    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, normalized);
      } catch (e) {
        console.warn('Could not persist theme preference', e);
      }
    }

    window.dispatchEvent(new CustomEvent('qalify-theme-change', { detail: { theme: normalized } }));
  }

  updateThemeToggleUI(getActiveTheme());

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const nextTheme = getActiveTheme() === 'light' ? 'dark' : 'light';
      applyTheme(nextTheme, { persist: true, animate: true });
    });
  }

  window.addEventListener('storage', (e) => {
    if (e.key === THEME_STORAGE_KEY) {
      applyTheme(e.newValue === 'light' ? 'light' : 'dark', { persist: false, animate: true });
    }
  });

  // Blog Elements
  const articlesFeedElement = document.getElementById('articlesFeed');
  const feedCounterElement = document.getElementById('feedCounter');
  const loadMoreBtn = document.getElementById('loadMoreBtn');
  const loadMoreContainer = document.getElementById('loadMoreContainer');
  const btnBackToFeed = document.getElementById('btnBackToFeed');
  const searchInput = document.getElementById('searchInput');
  const searchClearBtn = document.getElementById('searchClearBtn');

  // Courses Elements
  const coursesGrid = document.getElementById('coursesGrid');
  const btnBackToCourses = document.getElementById('btnBackToCourses');
  const courseSidebarTitle = document.getElementById('courseSidebarTitle');
  const courseSidebarBadge = document.getElementById('courseSidebarBadge');
  const courseProgressPercent = document.getElementById('courseProgressPercent');
  const courseProgressBarFill = document.getElementById('courseProgressBarFill');
  const courseProgressCount = document.getElementById('courseProgressCount');
  const courseModulesNav = document.getElementById('courseModulesNav');
  const crumbCourseName = document.getElementById('crumbCourseName');
  const crumbModuleName = document.getElementById('crumbModuleName');
  const btnToggleModuleCompleted = document.getElementById('btnToggleModuleCompleted');
  const moduleCheckText = document.getElementById('moduleCheckText');
  const courseModuleContent = document.getElementById('courseModuleContent');
  const btnPrevModule = document.getElementById('btnPrevModule');
  const btnNextModule = document.getElementById('btnNextModule');
  const nextStepText = document.getElementById('nextStepText');

  // Helper: Get completed module slugs from localStorage
  function getCompletedModules(courseSlug) {
    try {
      const stored = localStorage.getItem(`qalify_course_${courseSlug}_completed`);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }

  // Helper: Save completed module slugs to localStorage
  function setModuleCompleted(courseSlug, moduleSlug, isCompleted) {
    try {
      let list = getCompletedModules(courseSlug);
      if (isCompleted) {
        if (!list.includes(moduleSlug)) list.push(moduleSlug);
      } else {
        list = list.filter(slug => slug !== moduleSlug);
      }
      localStorage.setItem(`qalify_course_${courseSlug}_completed`, JSON.stringify(list));
    } catch (e) {
      console.error('Failed to save course progress to localStorage', e);
    }
  }

  // Helper: Truncate text to approx N characters
  function truncateText(text, maxLength = 100) {
    if (!text) return '';
    const cleanText = text.replace(/<[^>]*>?/gm, '').trim();
    if (cleanText.length <= maxLength) return cleanText;
    let truncated = cleanText.substring(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    if (lastSpace > (maxLength - 25)) {
      truncated = truncated.substring(0, lastSpace);
    }
    return truncated + '...';
  }

  // Track SPA page views in Yandex Metrika
  function trackPageView() {
    if (typeof window.ym === 'function') {
      window.ym(111110814, 'hit', window.location.href);
    }
  }

  // Update Header Active Navigation State
  function updateNavActive(section) {
    if (section === 'courses') {
      if (navCourses) navCourses.classList.add('active');
      if (navBlog) navBlog.classList.remove('active');
    } else {
      if (navBlog) navBlog.classList.add('active');
      if (navCourses) navCourses.classList.remove('active');
    }
  }

  // -------------------------------------------------------------
  // DATA LOADERS
  // -------------------------------------------------------------

  async function loadArticlesIndex() {
    try {
      const response = await fetch(`articles/index.json?t=${Date.now()}`);
      if (!response.ok) throw new Error('Failed to load articles index');
      articlesData = await response.json();
      renderArticlesFeed();
    } catch (err) {
      console.error('Error loading articles:', err);
      if (articlesFeedElement) {
        articlesFeedElement.innerHTML = `
          <div style="padding: 30px; text-align: center; color: var(--accent-rose);">
            <p>Ошибка загрузки списка статей.</p>
          </div>
        `;
      }
    }
  }

  async function loadCoursesIndex() {
    try {
      const response = await fetch(`courses/index.json?t=${Date.now()}`);
      if (!response.ok) throw new Error('Failed to load courses index');
      coursesData = await response.json();
    } catch (err) {
      console.error('Error loading courses:', err);
      coursesData = [];
    }
  }

  // -------------------------------------------------------------
  // BLOG FEED & ARTICLE DETAIL VIEW
  // -------------------------------------------------------------

  function renderArticlesFeed() {
    if (!articlesFeedElement) return;

    let filtered = articlesData;
    if (currentCategory !== 'all') {
      filtered = filtered.filter(art => art.category === currentCategory);
    }
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(art => {
        const titleMatch = art.title && art.title.toLowerCase().includes(q);
        const excerptMatch = art.excerpt && art.excerpt.toLowerCase().includes(q);
        const categoryMatch = art.category && art.category.toLowerCase().includes(q);
        const tagsMatch = Array.isArray(art.tags) && art.tags.some(t => t.toLowerCase().includes(q));
        return titleMatch || excerptMatch || categoryMatch || tagsMatch;
      });
    }

    const totalCount = filtered.length;
    const articlesToDisplay = filtered.slice(0, visibleArticlesCount);

    if (articlesToDisplay.length === 0) {
      articlesFeedElement.innerHTML = `
        <div class="no-articles" style="padding: 40px; text-align: center; color: var(--text-muted); grid-column: 1 / -1;">
          <p>${searchQuery ? 'По вашему запросу ничего не найдено.' : 'Статьи в данной категории не найдены.'}</p>
        </div>
      `;
      if (feedCounterElement) feedCounterElement.textContent = `0 из ${totalCount} статей`;
      if (loadMoreContainer) loadMoreContainer.style.display = 'none';
      return;
    }

    articlesFeedElement.innerHTML = articlesToDisplay.map(article => {
      const snippet = truncateText(article.excerpt, 100);
      return `
        <article class="article-card" data-slug="${article.slug}">
          <div class="card-image-wrapper">
            <img class="card-image" src="${article.image}" alt="${article.title}" loading="lazy" />
            <span class="card-badge">${article.category}</span>
          </div>
          <div class="card-body">
            <div>
              <div class="card-meta">
                <span>📅 ${article.date}</span>
                <span>•</span>
                <span>⏱️ ${article.readTime}</span>
              </div>
              <h2 class="card-title">${article.title}</h2>
              <p class="card-excerpt">${snippet}</p>
            </div>
            <div class="card-footer">
              <span class="read-more-link">Читать дальше →</span>
            </div>
          </div>
        </article>
      `;
    }).join('');

    if (feedCounterElement) {
      feedCounterElement.textContent = `Показано ${articlesToDisplay.length} из ${totalCount} статей`;
    }

    if (loadMoreContainer && loadMoreBtn) {
      if (visibleArticlesCount < totalCount) {
        loadMoreContainer.style.display = 'flex';
        loadMoreBtn.disabled = false;
        loadMoreBtn.innerHTML = `Загрузить еще (${totalCount - visibleArticlesCount})`;
      } else {
        loadMoreContainer.style.display = 'none';
      }
    }

    const cards = articlesFeedElement.querySelectorAll('.article-card');
    cards.forEach(card => {
      card.addEventListener('click', () => {
        const slug = card.getAttribute('data-slug');
        window.location.hash = `#/article/${slug}`;
      });
    });
  }

  // Initialize Mermaid.js
  if (window.mermaid) {
    window.mermaid.initialize({
      startOnLoad: false,
      theme: 'dark',
      themeVariables: {
        darkMode: true,
        background: '#0e1626',
        primaryColor: '#6366f1',
        primaryTextColor: '#f8fafc',
        primaryBorderColor: '#6366f1',
        lineColor: '#06b6d4',
        secondaryColor: '#1e293b',
        tertiaryColor: '#111827',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        fontSize: '15px'
      },
      flowchart: {
        useMaxWidth: false,
        htmlLabels: true,
        curve: 'basis',
        nodeSpacing: 40,
        rankSpacing: 40
      },
      securityLevel: 'loose'
    });
  }

  // Fullscreen Diagram Modal Singleton
  let mermaidModal = null;
  let activeModalCanvas = null;
  let modalZoomLevel = 1.0;

  function initMermaidModal() {
    if (document.getElementById('mermaidModalOverlay')) return;

    mermaidModal = document.createElement('div');
    mermaidModal.id = 'mermaidModalOverlay';
    mermaidModal.className = 'mermaid-modal-overlay';
    mermaidModal.innerHTML = `
      <div class="mermaid-modal-header">
        <div class="mermaid-modal-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="3" y1="9" x2="21" y2="9"></line>
            <line x1="9" y1="21" x2="9" y2="9"></line>
          </svg>
          <span>Интерактивная схема (Полноэкранный режим)</span>
        </div>
        <div class="mermaid-modal-controls">
          <button type="button" id="modalBtnZoomOut" class="mermaid-btn" title="Уменьшить (-)">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="8"></circle><line x1="8" y1="11" x2="14" y2="11"></line></svg>
          </button>
          <button type="button" id="modalBtnReset" class="mermaid-btn" title="Сбросить масштаб (100%)">
            <span id="modalZoomText">100%</span>
          </button>
          <button type="button" id="modalBtnZoomIn" class="mermaid-btn" title="Увеличить (+)">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="8"></circle><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>
          </button>
          <button type="button" id="modalBtnClose" class="mermaid-btn mermaid-btn-fullscreen" title="Закрыть (Esc)">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            <span>Закрыть</span>
          </button>
        </div>
      </div>
      <div class="mermaid-modal-body" id="mermaidModalBody">
        <div class="mermaid-canvas" id="mermaidModalCanvas"></div>
      </div>
    `;
    document.body.appendChild(mermaidModal);

    const bodyEl = document.getElementById('mermaidModalBody');
    activeModalCanvas = document.getElementById('mermaidModalCanvas');
    const zoomText = document.getElementById('modalZoomText');

    function applyModalZoom(level) {
      modalZoomLevel = Math.max(0.4, Math.min(3.5, level));
      if (activeModalCanvas) {
        activeModalCanvas.style.transform = `scale(${modalZoomLevel})`;
      }
      if (zoomText) {
        zoomText.textContent = `${Math.round(modalZoomLevel * 100)}%`;
      }
    }

    document.getElementById('modalBtnZoomIn')?.addEventListener('click', () => applyModalZoom(modalZoomLevel + 0.2));
    document.getElementById('modalBtnZoomOut')?.addEventListener('click', () => applyModalZoom(modalZoomLevel - 0.2));
    document.getElementById('modalBtnReset')?.addEventListener('click', () => applyModalZoom(1.0));

    function closeModal() {
      mermaidModal.classList.remove('active');
      document.body.style.overflow = '';
      if (activeModalCanvas) activeModalCanvas.innerHTML = '';
    }

    document.getElementById('modalBtnClose')?.addEventListener('click', closeModal);

    mermaidModal.addEventListener('click', (e) => {
      if (e.target === mermaidModal || e.target === bodyEl) {
        closeModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!mermaidModal.classList.contains('active')) return;
      if (e.key === 'Escape') {
        closeModal();
      } else if (e.key === '+' || e.key === '=') {
        applyModalZoom(modalZoomLevel + 0.2);
      } else if (e.key === '-' || e.key === '_') {
        applyModalZoom(modalZoomLevel - 0.2);
      } else if (e.key === '0') {
        applyModalZoom(1.0);
      }
    });

    // Pan / Drag inside modal
    let isDragging = false;
    let startX = 0, startY = 0;
    let scrollLeft = 0, scrollTop = 0;

    bodyEl.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;
      isDragging = true;
      startX = e.pageX - bodyEl.offsetLeft;
      startY = e.pageY - bodyEl.offsetTop;
      scrollLeft = bodyEl.scrollLeft;
      scrollTop = bodyEl.scrollTop;
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
    });

    bodyEl.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      e.preventDefault();
      const x = e.pageX - bodyEl.offsetLeft;
      const y = e.pageY - bodyEl.offsetTop;
      bodyEl.scrollLeft = scrollLeft - (x - startX);
      bodyEl.scrollTop = scrollTop - (y - startY);
    });

    // Mouse wheel zoom in modal
    bodyEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.15 : -0.15;
      applyModalZoom(modalZoomLevel + delta);
    }, { passive: false });
  }

  function openDiagramModal(svgMarkup) {
    initMermaidModal();
    if (!mermaidModal || !activeModalCanvas) return;
    activeModalCanvas.innerHTML = svgMarkup;
    modalZoomLevel = 1.0;
    activeModalCanvas.style.transform = 'scale(1)';
    const zoomText = document.getElementById('modalZoomText');
    if (zoomText) zoomText.textContent = '100%';
    mermaidModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  // Render Mermaid diagrams inside container with rich interactive controls
  async function renderMermaidDiagrams(container) {
    if (!container || !window.mermaid) return;

    initMermaidModal();

    const mermaidCodeBlocks = container.querySelectorAll('pre code.language-mermaid, pre code.lang-mermaid, pre code[class*="mermaid"]');
    const allCodeBlocks = container.querySelectorAll('pre code');
    const blocksToConvert = [];

    mermaidCodeBlocks.forEach(el => blocksToConvert.push(el));
    allCodeBlocks.forEach(el => {
      if (!blocksToConvert.includes(el)) {
        const text = el.textContent.trim();
        if (text.startsWith('graph ') || text.startsWith('flowchart ') || text.startsWith('sequenceDiagram') || text.startsWith('stateDiagram')) {
          blocksToConvert.push(el);
        }
      }
    });

    if (!blocksToConvert.length) return;

    for (let i = 0; i < blocksToConvert.length; i++) {
      const codeEl = blocksToConvert[i];
      const preEl = codeEl.closest('pre');
      if (!preEl || !preEl.parentNode) continue;
      let rawDiagram = codeEl.textContent.trim();
      rawDiagram = rawDiagram.replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
      const uniqueId = 'mermaid_' + Math.random().toString(36).substring(2, 9) + '_' + i;

      try {
        const { svg } = await window.mermaid.render(uniqueId, rawDiagram);

        const card = document.createElement('div');
        card.className = 'mermaid-card';
        card.innerHTML = `
          <div class="mermaid-card-header">
            <span class="mermaid-card-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="3" y1="9" x2="21" y2="9"></line>
                <line x1="9" y1="21" x2="9" y2="9"></line>
              </svg>
              Интерактивная схема
            </span>
            <div class="mermaid-card-actions">
              <button type="button" class="mermaid-btn btn-zoom-out" title="Уменьшить (-)">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="8"></circle><line x1="8" y1="11" x2="14" y2="11"></line></svg>
              </button>
              <button type="button" class="mermaid-btn btn-reset-zoom" title="Сбросить масштаб (100%)">
                <span class="card-zoom-text">100%</span>
              </button>
              <button type="button" class="mermaid-btn btn-zoom-in" title="Увеличить (+)">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="8"></circle><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>
              </button>
              <button type="button" class="mermaid-btn mermaid-btn-fullscreen btn-expand-modal" title="Развернуть на весь экран">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"></path></svg>
                <span>Во весь экран</span>
              </button>
            </div>
          </div>
          <div class="mermaid-viewport">
            <div class="mermaid-canvas">${svg}</div>
          </div>
        `;

        // Attach Interactive In-Card Zoom & Pan Logic
        const viewport = card.querySelector('.mermaid-viewport');
        const canvas = card.querySelector('.mermaid-canvas');
        const zoomText = card.querySelector('.card-zoom-text');
        const btnZoomIn = card.querySelector('.btn-zoom-in');
        const btnZoomOut = card.querySelector('.btn-zoom-out');
        const btnReset = card.querySelector('.btn-reset-zoom');
        const btnExpand = card.querySelector('.btn-expand-modal');

        let zoom = 1.0;

        function updateZoom(newZoom) {
          zoom = Math.max(0.6, Math.min(2.5, newZoom));
          canvas.style.transform = `scale(${zoom})`;
          if (zoomText) zoomText.textContent = `${Math.round(zoom * 100)}%`;
        }

        btnZoomIn?.addEventListener('click', (e) => {
          e.stopPropagation();
          updateZoom(zoom + 0.15);
        });

        btnZoomOut?.addEventListener('click', (e) => {
          e.stopPropagation();
          updateZoom(zoom - 0.15);
        });

        btnReset?.addEventListener('click', (e) => {
          e.stopPropagation();
          updateZoom(1.0);
        });

        btnExpand?.addEventListener('click', (e) => {
          e.stopPropagation();
          openDiagramModal(svg);
        });

        // Mouse Drag to Pan inside card viewport
        let cardDragging = false;
        let cStartX = 0, cStartY = 0;
        let cScrollLeft = 0, cScrollTop = 0;

        viewport.addEventListener('mousedown', (e) => {
          if (e.target.closest('button')) return;
          cardDragging = true;
          cStartX = e.pageX - viewport.offsetLeft;
          cStartY = e.pageY - viewport.offsetTop;
          cScrollLeft = viewport.scrollLeft;
          cScrollTop = viewport.scrollTop;
        });

        window.addEventListener('mouseup', () => {
          cardDragging = false;
        });

        viewport.addEventListener('mousemove', (e) => {
          if (!cardDragging) return;
          e.preventDefault();
          const x = e.pageX - viewport.offsetLeft;
          const y = e.pageY - viewport.offsetTop;
          viewport.scrollLeft = cScrollLeft - (x - cStartX);
          viewport.scrollTop = cScrollTop - (y - cStartY);
        });

        preEl.parentNode.replaceChild(card, preEl);
      } catch (renderErr) {
        console.warn('Mermaid individual render error:', renderErr);
        const tempEl = document.getElementById(uniqueId);
        if (tempEl) tempEl.remove();
        const tempD = document.getElementById('d' + uniqueId);
        if (tempD) tempD.remove();
      }
    }
  }

  async function openArticle(slug) {
    const article = articlesData.find(a => a.slug === slug);
    if (!article) return;

    updateNavActive('blog');
    blogView.style.display = 'block';
    coursesCatalogView.style.display = 'none';
    coursePlayerView.style.display = 'none';

    mainFeedView.style.display = 'none';
    articleDetailView.classList.add('active');
    window.scrollTo(0, 0);
    trackPageView();

    articleDetailContent.innerHTML = `
      <div style="padding: 40px; text-align: center; color: var(--text-muted);">
        <p>Загрузка статьи...</p>
      </div>
    `;

    try {
      const contentRes = await fetch(`articles/${slug}/content.html?t=${Date.now()}`);
      if (!contentRes.ok) throw new Error('Could not load article content');
      const bodyHtml = await contentRes.text();

      articleDetailContent.innerHTML = `
        <div class="detail-header">
          <span class="detail-category">${article.category}</span>
          <h1 class="detail-title">${article.title}</h1>
          <div class="detail-meta">
            <span>📅 ${article.date}</span>
            <span>•</span>
            <span>⏱️ Время чтения: ${article.readTime}</span>
          </div>
        </div>

        <img class="detail-hero-cover" src="${article.image}" alt="${article.title}" />

        <div class="detail-body">
          ${bodyHtml}
        </div>
      `;

      // 1. Render Mermaid diagrams first
      await renderMermaidDiagrams(articleDetailContent);

      // 2. Trigger Highlight.js for remaining code blocks
      if (window.hljs) {
        document.querySelectorAll('#articleDetailContent pre code').forEach((el) => {
          if (!el.classList.contains('language-mermaid')) {
            window.hljs.highlightElement(el);
          }
        });
      }

      attachSelfCheckHandlers(articleDetailContent);

      document.querySelectorAll('#articleDetailContent a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
          const href = anchor.getAttribute('href');
          if (href && !href.startsWith('#/')) {
            e.preventDefault();
            e.stopPropagation();
            const targetEl = document.getElementById(href.substring(1));
            if (targetEl) {
              targetEl.scrollIntoView({ behavior: 'smooth' });
            }
          }
        });
      });
    } catch (err) {
      console.error(err);
      articleDetailContent.innerHTML = `
        <div style="padding: 40px; text-align: center; color: var(--accent-rose);">
          <p>Не удалось загрузить содержимое статьи.</p>
        </div>
      `;
    }
  }

  function showFeed() {
    updateNavActive('blog');
    blogView.style.display = 'block';
    coursesCatalogView.style.display = 'none';
    coursePlayerView.style.display = 'none';

    articleDetailView.classList.remove('active');
    mainFeedView.style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    trackPageView();
  }

  // -------------------------------------------------------------
  // COURSES CATALOG VIEW
  // -------------------------------------------------------------

  function showCoursesCatalog() {
    updateNavActive('courses');
    blogView.style.display = 'none';
    coursePlayerView.style.display = 'none';
    coursesCatalogView.style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    trackPageView();

    renderCoursesCatalog();
  }

  function renderCoursesCatalog() {
    if (!coursesGrid) return;

    if (!coursesData.length) {
      coursesGrid.innerHTML = `
        <div style="padding: 40px; text-align: center; color: var(--text-muted); grid-column: 1 / -1;">
          <p>Загрузка каталога курсов...</p>
        </div>
      `;
      return;
    }

    coursesGrid.innerHTML = coursesData.map(course => {
      const completed = getCompletedModules(course.slug);
      const totalModules = course.modulesCount || 7;
      const progressPercent = Math.round((completed.length / totalModules) * 100);

      return `
        <article class="course-card" data-slug="${course.slug}" data-first="${course.firstModuleSlug || '01_intro_and_concepts'}">
          <div class="course-card-image-wrap">
            <img class="course-card-image" src="${course.image}" alt="${course.title}" loading="lazy" />
            <div class="course-card-badges">
              <span class="course-tag tag-primary">${course.badge || 'Курс'}</span>
              <span class="course-tag tag-cyan">${course.level || 'С нуля'}</span>
            </div>
          </div>
          <div class="course-card-body">
            <h2 class="course-card-title">${course.title}</h2>
            <p class="course-card-desc">${course.description}</p>
            <div class="course-card-meta">
              <div class="course-meta-item">
                <span>⏱️</span>
                <span>${course.duration || '6-8 часов'}</span>
              </div>
              <div class="course-meta-item">
                <span>📚</span>
                <span>${totalModules} модулей</span>
              </div>
              ${completed.length > 0 ? `
                <div class="course-meta-item" style="color: var(--accent-emerald); font-weight: 600;">
                  <span>✅</span>
                  <span>${progressPercent}%</span>
                </div>
              ` : ''}
            </div>
            <div class="course-card-footer">
              <button class="btn-start-course" type="button">
                <span>${completed.length > 0 ? 'Продолжить курс' : 'Начать обучение'}</span>
                <span>→</span>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    const cards = coursesGrid.querySelectorAll('.course-card');
    cards.forEach(card => {
      card.addEventListener('click', () => {
        const slug = card.getAttribute('data-slug');
        const first = card.getAttribute('data-first');
        window.location.hash = `#/course/${slug}/${first}`;
      });
    });
  }

  // -------------------------------------------------------------
  // COURSE PLAYER VIEW
  // -------------------------------------------------------------

  async function openCourseModule(courseSlug, moduleSlug) {
    updateNavActive('courses');
    blogView.style.display = 'none';
    coursesCatalogView.style.display = 'none';
    coursePlayerView.style.display = 'block';

    currentCourseSlug = courseSlug;

    // Load course manifest if needed
    if (!currentCourseManifest || currentCourseManifest.slug !== courseSlug) {
      try {
        const res = await fetch(`courses/${courseSlug}/course.json?t=${Date.now()}`);
        if (!res.ok) throw new Error('Could not load course manifest');
        currentCourseManifest = await res.json();
      } catch (e) {
        console.error('Failed to load course.json', e);
        courseModuleContent.innerHTML = `
          <div style="padding: 40px; text-align: center; color: var(--accent-rose);">
            <p>Ошибка загрузки курса. Проверьте путь к материалам.</p>
          </div>
        `;
        return;
      }
    }

    const modules = currentCourseManifest.modules || [];
    if (!moduleSlug && modules.length > 0) {
      moduleSlug = modules[0].slug;
    }
    currentModuleSlug = moduleSlug;

    const currentIndex = modules.findIndex(m => m.slug === moduleSlug);
    const currentModule = modules[currentIndex] || modules[0];

    // Update Sidebar & Header info
    if (courseSidebarTitle) courseSidebarTitle.textContent = currentCourseManifest.title;
    if (crumbCourseName) crumbCourseName.textContent = currentCourseManifest.title;
    if (crumbModuleName) crumbModuleName.textContent = currentModule ? currentModule.title : 'Урок';

    // Render Progress & Sidebar navigation
    renderCourseSidebar(modules, currentIndex);

    // Update Completed toggle button state
    updateModuleCompletedButton();

    // Setup Bottom Pagination buttons
    setupPaginationButtons(modules, currentIndex);

    // Scroll to top
    window.scrollTo(0, 0);
    trackPageView();

    // Load module HTML content
    courseModuleContent.innerHTML = `
      <div style="padding: 40px; text-align: center; color: var(--text-muted);">
        <p>Загрузка модуля...</p>
      </div>
    `;

    try {
      const moduleRes = await fetch(`courses/${courseSlug}/modules/${currentModule.slug}.html?t=${Date.now()}`);
      if (!moduleRes.ok) throw new Error(`Could not load module HTML for ${currentModule.slug}`);
      const moduleHtml = await moduleRes.text();

      courseModuleContent.innerHTML = moduleHtml;

      // 1. Render Mermaid diagrams first
      await renderMermaidDiagrams(courseModuleContent);

      // 2. Trigger Highlight.js for remaining code blocks
      if (window.hljs) {
        document.querySelectorAll('#courseModuleContent pre code').forEach((el) => {
          if (!el.classList.contains('language-mermaid')) {
            window.hljs.highlightElement(el);
          }
        });
      }

      // 3. Attach self-check interactive Q&A handlers
      attachSelfCheckHandlers(courseModuleContent);

    } catch (err) {
      console.error(err);
      courseModuleContent.innerHTML = `
        <div style="padding: 40px; text-align: center; color: var(--accent-rose);">
          <p>Не удалось загрузить содержимое модуля: ${currentModule.slug}.html</p>
        </div>
      `;
    }
  }

  function renderCourseSidebar(modules, currentIndex) {
    if (!courseModulesNav) return;

    const completed = getCompletedModules(currentCourseSlug);
    const total = modules.length;
    const completedCount = completed.length;
    const pct = total > 0 ? Math.round((completedCount / total) * 100) : 0;

    if (courseProgressPercent) courseProgressPercent.textContent = `${pct}%`;
    if (courseProgressBarFill) courseProgressBarFill.style.width = `${pct}%`;
    if (courseProgressCount) courseProgressCount.textContent = `${completedCount} из ${total} пройдено`;

    courseModulesNav.innerHTML = modules.map((mod, idx) => {
      const isActive = idx === currentIndex;
      const isDone = completed.includes(mod.slug);

      return `
        <a href="#/course/${currentCourseSlug}/${mod.slug}" 
           class="course-nav-item ${isActive ? 'active' : ''} ${isDone ? 'completed' : ''}" 
           data-slug="${mod.slug}">
          <div class="nav-item-status">
            ${isDone ? '✓' : mod.number || (idx + 1)}
          </div>
          <div class="nav-item-info">
            <div class="nav-item-title">${mod.title}</div>
            <div class="nav-item-meta">${mod.readTime || ''} • ${mod.type || 'Модуль'}</div>
          </div>
        </a>
      `;
    }).join('');
  }

  function updateModuleCompletedButton() {
    if (!btnToggleModuleCompleted || !moduleCheckText) return;

    const completed = getCompletedModules(currentCourseSlug);
    const isDone = completed.includes(currentModuleSlug);

    if (isDone) {
      btnToggleModuleCompleted.classList.add('completed');
      moduleCheckText.textContent = 'Изучено ✅';
    } else {
      btnToggleModuleCompleted.classList.remove('completed');
      moduleCheckText.textContent = 'Отметить как пройденный';
    }
  }

  function setupPaginationButtons(modules, currentIndex) {
    if (!btnPrevModule || !btnNextModule) return;

    const prevMod = currentIndex > 0 ? modules[currentIndex - 1] : null;
    const nextMod = currentIndex < modules.length - 1 ? modules[currentIndex + 1] : null;

    if (prevMod) {
      btnPrevModule.disabled = false;
      btnPrevModule.onclick = () => {
        window.location.hash = `#/course/${currentCourseSlug}/${prevMod.slug}`;
      };
    } else {
      btnPrevModule.disabled = true;
      btnPrevModule.onclick = null;
    }

    if (nextMod) {
      btnNextModule.disabled = false;
      if (nextStepText) nextStepText.textContent = 'Следующий модуль';
      btnNextModule.onclick = () => {
        // Automatically mark current as completed when proceeding
        setModuleCompleted(currentCourseSlug, currentModuleSlug, true);
        window.location.hash = `#/course/${currentCourseSlug}/${nextMod.slug}`;
      };
    } else {
      btnNextModule.disabled = false;
      if (nextStepText) nextStepText.textContent = 'Завершить курс 🎉';
      btnNextModule.onclick = () => {
        setModuleCompleted(currentCourseSlug, currentModuleSlug, true);
        window.location.hash = `#/courses`;
      };
    }
  }

  // -------------------------------------------------------------
  // INTERACTIVE SELF-CHECK Q&A SPOILERS
  // -------------------------------------------------------------

  function attachSelfCheckHandlers(container) {
    if (!container) return;

    const cards = container.querySelectorAll('.self-check-card');
    cards.forEach(card => {
      const header = card.querySelector('.self-check-header');
      const toggleBtn = card.querySelector('.btn-self-check-toggle');
      const answer = card.querySelector('.self-check-answer');
      const toggleText = card.querySelector('.toggle-text');

      if (!header || !answer) return;

      const toggleAction = (e) => {
        e.preventDefault();
        e.stopPropagation();

        const isOpen = card.classList.contains('open');
        if (isOpen) {
          card.classList.remove('open');
          answer.style.display = 'none';
          header.setAttribute('aria-expanded', 'false');
          if (toggleText) toggleText.textContent = 'Показать ответ';
        } else {
          card.classList.add('open');
          answer.style.display = 'block';
          header.setAttribute('aria-expanded', 'true');
          if (toggleText) toggleText.textContent = 'Скрыть ответ';
        }
      };

      header.onclick = toggleAction;
      if (toggleBtn) toggleBtn.onclick = toggleAction;

      header.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          toggleAction(e);
        }
      };
    });
  }

  // -------------------------------------------------------------
  // EVENT LISTENERS
  // -------------------------------------------------------------

  // Mark Module Completed Toggle
  if (btnToggleModuleCompleted) {
    btnToggleModuleCompleted.addEventListener('click', () => {
      const completed = getCompletedModules(currentCourseSlug);
      const isDone = completed.includes(currentModuleSlug);
      setModuleCompleted(currentCourseSlug, currentModuleSlug, !isDone);
      updateModuleCompletedButton();

      if (currentCourseManifest) {
        const currentIndex = currentCourseManifest.modules.findIndex(m => m.slug === currentModuleSlug);
        renderCourseSidebar(currentCourseManifest.modules, currentIndex);
      }
    });
  }

  // Load More Articles Button
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      visibleArticlesCount += LOAD_MORE_STEP;
      renderArticlesFeed();
    });
  }

  // Back to Blog Feed from Single Article
  if (btnBackToFeed) {
    btnBackToFeed.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.hash = '#/';
    });
  }

  // Reset Filters & Go Home
  function resetAllFilters() {
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    if (searchClearBtn) searchClearBtn.style.display = 'none';
    currentCategory = 'all';

    const tagItems = document.querySelectorAll('.tag-item');
    tagItems.forEach(t => {
      if (t.getAttribute('data-category') === 'all') {
        t.classList.add('active');
      } else {
        t.classList.remove('active');
      }
    });

    visibleArticlesCount = INITIAL_PAGE_SIZE;
    renderArticlesFeed();
  }

  if (brandLogo) {
    brandLogo.addEventListener('click', (e) => {
      e.preventDefault();
      resetAllFilters();
      window.location.hash = '#/';
    });
  }

  // Category tags filter
  const tagItems = document.querySelectorAll('.tag-item');
  tagItems.forEach(tag => {
    tag.addEventListener('click', () => {
      tagItems.forEach(t => t.classList.remove('active'));
      tag.classList.add('active');
      currentCategory = tag.getAttribute('data-category');
      visibleArticlesCount = INITIAL_PAGE_SIZE;
      if (articleDetailView.classList.contains('active')) {
        showFeed();
      } else {
        renderArticlesFeed();
      }
    });
  });

  // Search input & clear button listeners
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      if (searchClearBtn) {
        searchClearBtn.style.display = searchQuery ? 'block' : 'none';
      }
      visibleArticlesCount = INITIAL_PAGE_SIZE;
      if (articleDetailView.classList.contains('active')) {
        showFeed();
      } else {
        renderArticlesFeed();
      }
    });
  }

  if (searchClearBtn) {
    searchClearBtn.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      searchQuery = '';
      searchClearBtn.style.display = 'none';
      visibleArticlesCount = INITIAL_PAGE_SIZE;
      if (articleDetailView.classList.contains('active')) {
        showFeed();
      } else {
        renderArticlesFeed();
      }
    });
  }

  // Keyboard shortcut (Ctrl+K or Cmd+K) to focus search
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchInput) searchInput.focus();
    }
  });

  // Navigation Menu Event Listeners
  if (navCourses) {
    navCourses.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.hash = '#/courses';
      showCoursesCatalog();
    });
  }

  if (navBlog) {
    navBlog.addEventListener('click', (e) => {
      e.preventDefault();
      resetAllFilters();
      window.location.hash = '#/';
      showFeed();
    });
  }

  if (btnBackToCourses) {
    btnBackToCourses.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.hash = '#/courses';
      showCoursesCatalog();
    });
  }

  // -------------------------------------------------------------
  // HASH ROUTER
  // -------------------------------------------------------------

  async function handleRoute() {
    const hash = window.location.hash || '#/';

    if (hash.startsWith('#/course/')) {
      const parts = hash.replace('#/course/', '').split('/');
      const courseSlug = parts[0];
      const moduleSlug = parts[1] || '';
      await openCourseModule(courseSlug, moduleSlug);
    } else if (hash === '#/courses') {
      showCoursesCatalog();
    } else if (hash.startsWith('#/article/')) {
      const slug = hash.replace('#/article/', '');
      await openArticle(slug);
    } else {
      showFeed();
    }
  }

  window.addEventListener('hashchange', handleRoute);
  window.addEventListener('popstate', handleRoute);

  // Initialize data and routing
  await Promise.all([loadArticlesIndex(), loadCoursesIndex()]);
  handleRoute();
});
