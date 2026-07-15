const data = window.portfolioData || { profile: {}, projects: [] };

const assignmentMap = {
  btw1: 'Máy tính và các thiết bị ngoại vi',
  btw2: 'Tìm kiếm và đánh giá thông tin học thuật',
  btw3: 'Tổng quan về trí tuệ nhân tạo',
  btw4: 'Giao tiếp và hợp tác trong môi trường số',
  btw5: 'Sáng tạo nội dung số',
  btw6: 'An toàn và liêm chính học thuật trong môi trường số'
};

const projectMeta = {
  btw1: { short: 'Tệp tin', tone: 'Tổ chức dữ liệu', accent: '01' },
  btw2: { short: 'Nguồn học thuật', tone: 'Dữ liệu & kinh doanh', accent: '02' },
  btw3: { short: 'Prompt', tone: 'Tư duy đặt câu hỏi', accent: '03' },
  btw4: { short: 'Teamwork', tone: 'Hợp tác trực tuyến', accent: '04' },
  btw5: { short: 'Content', tone: 'AI tạo sinh', accent: '05' },
  btw6: { short: 'Ethics', tone: 'Dùng AI trách nhiệm', accent: '06' }
};

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function firstParagraph(project) {
  const found = project.blocks.find((block) => block.type === 'p' && block.text.length > 70);
  return found ? found.text : 'Bài tập được trình bày lại theo đúng nội dung trong file nộp.';
}

function evidenceLabel(project) {
  const imageCount = project.images.length;
  const tableCount = project.blocks.filter((block) => block.type === 'table').length;
  if (imageCount > 0) return `${imageCount} ảnh`;
  if (tableCount > 0) return `${tableCount} bảng`;
  return 'Báo cáo chữ';
}

function detailEvidenceLabel(project) {
  const imageCount = project.images.length;
  const tableCount = project.blocks.filter((block) => block.type === 'table').length;
  if (imageCount > 0) return `${imageCount} ảnh minh chứng`;
  if (tableCount > 0) return `${tableCount} bảng phân tích`;
  return 'Bài làm dạng báo cáo';
}

function classifyParagraph(text, index) {
  if (index === 0) return 'doc-title';
  if (/^(I+\.|[0-9]+\.)\s/.test(text) || /^[A-ZÀ-Ỹ\s]{8,}$/.test(text)) return 'doc-heading';
  if (/^(Prompt|Đầu ra|Cách đánh giá|Nhiệm vụ|Mục tiêu|Kết luận|Tổng kết|Vai trò|Giới thiệu|Phương pháp|Sản phẩm|Công cụ)/i.test(text)) return 'doc-subheading';
  if (/^(ChatGPT|Canva|Trello|Google|Zalo|AI|DALL)/i.test(text)) return 'doc-callout';
  return 'doc-body';
}

function renderTable(rows) {
  if (!rows?.length) return '';
  const [head, ...body] = rows;
  return `
    <div class="table-wrap">
      <table>
        <thead><tr>${head.map((cell) => `<th>${escapeHtml(cell)}</th>`).join('')}</tr></thead>
        <tbody>
          ${body.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderProjectCard(project, featured = false, index = 0) {
  const meta = projectMeta[project.key] || {};
  const href = `detail.html?project=${encodeURIComponent(project.key)}`;
  return `
    <article class="project-card project-${escapeHtml(project.key)} card-shape-${(index % 4) + 1} ${featured ? 'is-featured' : ''}">
      <a href="${href}" aria-label="Xem ${escapeHtml(project.title)}">
        <span class="project-index">${meta.accent || project.label}</span>
        <p class="project-kicker">${escapeHtml(project.label)} · ${escapeHtml(meta.short || '')}</p>
        <h2>${escapeHtml(project.title)}</h2>
        <p>${escapeHtml(firstParagraph(project)).slice(0, featured ? 150 : 210)}...</p>
        <div class="project-meta-row">
          <span>${evidenceLabel(project)}</span>
          <span>${escapeHtml(meta.tone || 'Bài làm')}</span>
        </div>
      </a>
    </article>
  `;
}

function hydrateProjects() {
  const grid = document.querySelector('[data-project-grid]');
  if (grid) grid.innerHTML = data.projects.map((project, index) => renderProjectCard(project, false, index)).join('');

  const featured = document.querySelector('[data-featured-projects]');
  if (featured) featured.innerHTML = data.projects.slice(0, 3).map((project, index) => renderProjectCard(project, true, index)).join('');
}

function renderDocBlock(block, index) {
  if (block.type === 'table') return renderTable(block.rows);
  if (block.type === 'image') {
    return `
      <figure class="doc-figure">
        <button class="zoom-trigger" type="button" data-full="${escapeHtml(block.src)}" aria-label="Phóng to ${escapeHtml(block.caption)}">
          <img src="${escapeHtml(block.src)}" alt="${escapeHtml(block.caption)}" loading="lazy">
        </button>
        <figcaption>${escapeHtml(block.caption)}</figcaption>
      </figure>
    `;
  }
  return `<p class="${classifyParagraph(block.text, index)}">${escapeHtml(block.text)}</p>`;
}

function hydrateDetail() {
  const root = document.querySelector('[data-detail-root]');
  if (!root) return;
  const params = new URLSearchParams(window.location.search);
  const key = params.get('project') || 'btw1';
  const project = data.projects.find((item) => item.key === key) || data.projects[0];
  if (!project) {
    root.innerHTML = '<section class="section-shell page-hero"><h1>Chưa có dữ liệu bài tập</h1></section>';
    return;
  }
  const meta = projectMeta[project.key] || {};
  root.innerHTML = `
    <section class="detail-hero section-shell">
      <a class="back-link" href="projects.html">Quay lại danh sách bài tập</a>
      <p class="eyebrow">${escapeHtml(project.label)} · ${escapeHtml(assignmentMap[project.key] || 'Bài tập thành phần')}</p>
      <h1>${escapeHtml(project.title)}</h1>
      <p>${escapeHtml(firstParagraph(project))}</p>
      <div class="detail-stats">
        <span>${project.blocks.length} khối nội dung</span>
        <span>${detailEvidenceLabel(project)}</span>
        <span>${escapeHtml(meta.tone || 'Portfolio')}</span>
      </div>
    </section>
    <section class="section-shell doc-layout">
      <aside class="doc-sidebar">
        <span>${escapeHtml(meta.accent || project.label)}</span>
        <h2>${escapeHtml(project.label)}</h2>
        <p>${escapeHtml(assignmentMap[project.key] || project.title)}</p>
      </aside>
      <article class="doc-paper">
        ${project.blocks.map((block, index) => renderDocBlock(block, index)).join('')}
      </article>
    </section>
  `;
}

function setupMenu() {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#siteNav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
    nav.classList.toggle('is-open', !expanded);
  });
}

function setupReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach((item) => item.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.18 });
  items.forEach((item) => observer.observe(item));
}

function setupLightbox() {
  const box = document.querySelector('[data-lightbox]');
  const image = document.querySelector('[data-lightbox-image]');
  const close = document.querySelector('.lightbox-close');
  if (!box || !image || !close) return;
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('.zoom-trigger');
    if (!trigger) return;
    image.src = trigger.dataset.full;
    box.hidden = false;
    close.focus();
  });
  const closeBox = () => {
    box.hidden = true;
    image.removeAttribute('src');
  };
  close.addEventListener('click', closeBox);
  box.addEventListener('click', (event) => {
    if (event.target === box) closeBox();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !box.hidden) closeBox();
  });
}

hydrateProjects();
hydrateDetail();
setupMenu();
setupReveal();
setupLightbox();
