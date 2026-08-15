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
        fontFamily: 'Inter, -apple-system, sans-serif',
        fontSize: '16px'
      },
      flowchart: {
        useMaxWidth: true,
        htmlLabels: true,
        curve: 'basis',
        nodeSpacing: 45,
        rankSpacing: 45
      },
      securityLevel: 'loose'
    });
  }

  // Render Mermaid diagrams inside container
  async function renderMermaidDiagrams(container) {
    if (!container || !window.mermaid) return;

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

      const wrapper = document.createElement('div');
      wrapper.className = 'mermaid-diagram';

      try {
        const { svg } = await window.mermaid.render(uniqueId, rawDiagram);
        wrapper.innerHTML = svg;
        preEl.parentNode.replaceChild(wrapper, preEl);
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
