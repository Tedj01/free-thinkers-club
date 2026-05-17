const App = {
  meta: null,
  isAdmin: false,

  apiUrl(path) {
    const base = (window.API_BASE || '').replace(/\/$/, '');
    return `${base}${path}`;
  },

  getAdminToken() {
    try {
      return sessionStorage.getItem('ftc_admin_token') || '';
    } catch {
      return '';
    }
  },

  setAdminToken(token) {
    try {
      if (token) sessionStorage.setItem('ftc_admin_token', token);
      else sessionStorage.removeItem('ftc_admin_token');
    } catch {
      /* ignore */
    }
  },

  fetchOpts(extra = {}) {
    const headers = { ...(extra.headers || {}) };
    const token = this.getAdminToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    return { credentials: 'include', ...extra, headers };
  },

  async parseJsonResponse(res) {
    const text = await res.text();
    const isJson = (res.headers.get('content-type') || '').includes('application/json');
    if (!isJson || text.trimStart().startsWith('<')) {
      throw new Error(
        'Server API not available. Stop any old server (Ctrl+C), run npm start in the project folder, then open http://localhost:3000/admin.html — not the HTML file directly.'
      );
    }
    return JSON.parse(text);
  },

  async loadMeta() {
    const res = await fetch(this.apiUrl('/api/meta'), this.fetchOpts());
    if (!res.ok) throw new Error('Failed to load site data');
    this.meta = await this.parseJsonResponse(res);
    this.isAdmin = this.meta.isAdmin;
    return this.meta;
  },

  async fetchPapers(filters = {}) {
    const params = new URLSearchParams();
    if (filters.category) params.set('category', filters.category);
    if (filters.tag) params.set('tag', filters.tag);
    const qs = params.toString();
    const res = await fetch(this.apiUrl(`/api/papers${qs ? `?${qs}` : ''}`), this.fetchOpts());
    if (!res.ok) throw new Error('Failed to load papers');
    return this.parseJsonResponse(res);
  },

  async fetchReviews() {
    const res = await fetch(this.apiUrl('/api/reviews'), this.fetchOpts());
    if (!res.ok) throw new Error('Failed to load reviews');
    return this.parseJsonResponse(res);
  },

  async fetchPaper(id) {
    const res = await fetch(this.apiUrl(`/api/papers/${id}`), this.fetchOpts());
    if (!res.ok) throw new Error('Paper not found');
    return this.parseJsonResponse(res);
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
  },

  stars(rating) {
    if (!rating) return '';
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  },

  renderTags(tags) {
    if (!tags?.length) return '';
    return `<div class="tag-list">${tags.map((t) => `<span class="tag">#${this.escapeHtml(t)}</span>`).join('')}</div>`;
  },

  renderCommentItem(c, options = {}) {
    const paperLink = options.showPaperLink
      ? `<p class="review-paper-link"><a href="/paper.html?id=${encodeURIComponent(c.paperId)}">On: ${this.escapeHtml(c.paperTitle)}</a></p>`
      : '';
    return `
      <li class="comment-item">
        <span class="comment-author">${this.escapeHtml(c.author)}</span>
        <span class="comment-date"> — ${this.escapeHtml(c.createdAtDisplay)}</span>
        ${c.rating ? `<div class="rating-stars" aria-label="${c.rating} out of 5 stars">${this.stars(c.rating)}</div>` : ''}
        <p class="comment-review">${this.escapeHtml(c.review)}</p>
        ${paperLink}
      </li>`;
  },

  renderReviewsBlock(comments, title = 'Reviews & Ratings') {
    if (!comments?.length) {
      return `<p class="paper-meta">No reviews yet.</p>`;
    }
    return `
      <h4 class="reviews-subtitle">${title} (${comments.length})</h4>
      <ul class="comment-list">${comments.map((c) => this.renderCommentItem(c)).join('')}</ul>`;
  },

  async updateNavAdminState() {
    try {
      await this.loadMeta();
    } catch {
      return;
    }
    document.querySelectorAll('[data-admin-logged]').forEach((el) => {
      el.hidden = !this.isAdmin;
    });
    document.querySelectorAll('[data-admin-guest]').forEach((el) => {
      el.hidden = this.isAdmin;
    });
  },

  async renderPapersList(container, filters = {}) {
    const reviewsSection = document.getElementById('all-reviews-section');
    try {
      await this.loadMeta();
      await this.updateNavAdminState();
      this.renderFilters(document.getElementById('filters-bar'), filters);

      const papers = await this.fetchPapers(filters);

      if (papers.length === 0) {
        container.innerHTML = `
          <div class="empty-state">
            <h3>No publications found</h3>
            <p>Try clearing filters or publish a new paper.</p>
            <a href="/upload.html" class="btn btn-gold">Publish Paper</a>
          </div>`;
      } else {
        container.innerHTML = papers
          .map((p) => {
            const avg = p.averageRating
              ? `<span class="avg-rating" title="Average rating">${this.stars(Math.round(p.averageRating))} (${p.averageRating})</span>`
              : '';
            const comments = p.comments || [];
            return `
        <article class="paper-card">
          <span class="published-badge">📅 ${this.escapeHtml(p.publishedAtDisplay)}</span>
          <span class="category-badge">${this.escapeHtml(p.category)}</span>
          ${this.renderTags(p.tags)}
          <h3>${this.escapeHtml(p.title)}</h3>
          <p class="paper-meta">${p.authors ? `By ${this.escapeHtml(p.authors)}` : 'Anonymous author'}</p>
          ${p.abstract ? `<p class="abstract">${this.escapeHtml(p.abstract)}</p>` : ''}
          <p class="paper-meta">${p.reviewCount} public review${p.reviewCount === 1 ? '' : 's'} ${avg}</p>
          ${comments.length ? this.renderReviewsBlock(comments, 'Public reviews') : ''}
          <a href="/paper.html?id=${encodeURIComponent(p.id)}" class="btn btn-primary">Read full paper</a>
        </article>`;
          })
          .join('');
      }

      if (reviewsSection) {
        await this.renderAllReviews(reviewsSection);
      }
    } catch {
      container.innerHTML =
        '<p class="alert alert-error">Could not load publications. Please refresh the page.</p>';
    }
  },

  async renderAllReviews(container) {
    try {
      const reviews = await this.fetchReviews();
      if (!reviews.length) {
        container.innerHTML = `
          <h2>Community Reviews &amp; Ratings</h2>
          <p class="paper-meta">No reviews yet. All ratings and comments will appear here publicly.</p>`;
        return;
      }

      container.innerHTML = `
        <h2>Community Reviews &amp; Ratings</h2>
        <p class="paper-meta">All visitor reviews and star ratings are public.</p>
        <ul class="comment-list reviews-feed">${reviews
          .map((c) => this.renderCommentItem(c, { showPaperLink: true }))
          .join('')}</ul>`;
    } catch {
      container.innerHTML = '';
    }
  },

  renderFilters(bar, current = {}) {
    if (!bar || !this.meta) return;

    const categoryOptions = this.meta.categories
      .map(
        (c) =>
          `<option value="${this.escapeHtml(c)}" ${current.category === c ? 'selected' : ''}>${this.escapeHtml(c)}</option>`
      )
      .join('');

    const tagOptions = this.meta.tags
      .map(
        (t) =>
          `<option value="${this.escapeHtml(t)}" ${current.tag === t ? 'selected' : ''}>#${this.escapeHtml(t)}</option>`
      )
      .join('');

    bar.innerHTML = `
      <form id="filter-form" class="filters-bar">
        <label>
          Category
          <select name="category" id="filter-category">
            <option value="">All categories</option>
            ${categoryOptions}
          </select>
        </label>
        <label>
          Tag
          <select name="tag" id="filter-tag">
            <option value="">All tags</option>
            ${tagOptions}
          </select>
        </label>
        <button type="submit" class="btn btn-outline">Filter</button>
        <a href="/" class="btn btn-outline">Clear</a>
      </form>`;

    bar.querySelector('#filter-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const params = new URLSearchParams();
      const cat = fd.get('category');
      const tag = fd.get('tag');
      if (cat) params.set('category', cat);
      if (tag) params.set('tag', tag);
      window.location.search = params.toString();
    });
  },

  showAlert(el, message, type = 'success') {
    el.hidden = false;
    el.className = `alert alert-${type}`;
    el.textContent = message;
  },

  async initUploadForm(form, alertEl) {
    try {
      await this.loadMeta();
      const catSelect = form.querySelector('#category');
      if (catSelect && this.meta?.categories) {
        this.meta.categories.forEach((c) => {
          const opt = document.createElement('option');
          opt.value = c;
          opt.textContent = c;
          catSelect.appendChild(opt);
        });
      }
    } catch {
      /* categories optional in UI */
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('#submit-btn');
      btn.disabled = true;
      btn.textContent = 'Publishing…';
      alertEl.hidden = true;

      const formData = new FormData(form);

      try {
        const res = await fetch(this.apiUrl('/api/papers'), {
          ...this.fetchOpts(),
          method: 'POST',
          body: formData,
        });
        const data = await this.parseJsonResponse(res);

        if (!res.ok) throw new Error(data.error || 'Upload failed');

        this.showAlert(alertEl, `Published successfully on ${data.publishedAtDisplay}`, 'success');
        form.reset();

        setTimeout(() => {
          window.location.href = `/paper.html?id=${encodeURIComponent(data.id)}`;
        }, 1500);
      } catch (err) {
        this.showAlert(alertEl, err.message, 'error');
        btn.disabled = false;
        btn.textContent = 'Publish Paper';
      }
    });
  },

  async deletePaper(id) {
    const res = await fetch(this.apiUrl(`/api/papers/${id}`), {
      ...this.fetchOpts(),
      method: 'DELETE',
    });
    const data = await this.parseJsonResponse(res);
    if (!res.ok) throw new Error(data.error || 'Delete failed');
    return data;
  },

  async renderPaperDetail(container, id) {
    try {
      await this.loadMeta();
      const paper = await this.fetchPaper(id);
      const pdfUrl = this.apiUrl(`/uploads/${encodeURIComponent(paper.pdfFilename)}`);
      const comments = paper.comments || [];

      const adminDelete = this.isAdmin
        ? `<button type="button" class="btn btn-danger" id="delete-paper-btn">Delete publication (admin)</button>`
        : '';

      container.innerHTML = `
        <a href="/" class="back-link">← Back to publications</a>

        <header class="paper-header">
          <span class="published-badge">📅 Published ${this.escapeHtml(paper.publishedAtDisplay)}</span>
          <span class="category-badge">${this.escapeHtml(paper.category)}</span>
          ${this.renderTags(paper.tags)}
          <h2>${this.escapeHtml(paper.title)}</h2>
          <p class="paper-meta">${paper.authors ? `By ${this.escapeHtml(paper.authors)}` : 'Anonymous author'}</p>
          ${
            paper.averageRating
              ? `<p class="paper-meta">Average rating: <span class="rating-stars">${this.stars(Math.round(paper.averageRating))}</span> (${paper.averageRating} / 5, ${paper.reviewCount} review${paper.reviewCount === 1 ? '' : 's'})</p>`
              : `<p class="paper-meta">${paper.reviewCount} public review${paper.reviewCount === 1 ? '' : 's'}</p>`
          }
          ${paper.abstract ? `<p>${this.escapeHtml(paper.abstract)}</p>` : ''}
          <div class="paper-actions">
            <a href="${pdfUrl}" class="btn btn-outline" download>Download PDF</a>
            ${adminDelete}
          </div>
        </header>

        <section class="pdf-viewer" aria-label="PDF preview">
          <iframe src="${pdfUrl}" title="${this.escapeHtml(paper.title)} PDF"></iframe>
        </section>

        <section class="reviews-section">
          <h3>Public Reviews &amp; Ratings (${comments.length})</h3>
          <p class="paper-meta">All reviews and star ratings are visible to every visitor.</p>
          ${
            comments.length
              ? `<ul class="comment-list">${comments.map((c) => this.renderCommentItem(c)).join('')}</ul>`
              : '<p class="paper-meta">No reviews yet. Be the first to share your thoughts.</p>'
          }

          <form class="review-form" id="review-form">
            <h3>Leave a Review</h3>
            <div id="review-alert" hidden></div>

            <div class="form-group">
              <label for="review-author">Your Name</label>
              <input type="text" id="review-author" name="author" placeholder="Optional — leave blank for Anonymous">
            </div>

            <div class="form-group">
              <label for="rating">Rating (optional)</label>
              <select id="rating" name="rating">
                <option value="">No rating</option>
                <option value="5">5 — Excellent</option>
                <option value="4">4 — Strong</option>
                <option value="3">3 — Adequate</option>
                <option value="2">2 — Weak</option>
                <option value="1">1 — Poor</option>
              </select>
            </div>

            <div class="form-group">
              <label for="review">Your Review *</label>
              <textarea id="review" name="review" required placeholder="Share constructive feedback, questions, or scientific critique…"></textarea>
            </div>

            <button type="submit" class="btn btn-primary">Submit Review</button>
          </form>
        </section>`;

      const deleteBtn = document.getElementById('delete-paper-btn');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', async () => {
          if (!confirm('Permanently delete this publication and all its reviews?')) return;
          try {
            await this.deletePaper(id);
            window.location.href = '/';
          } catch (err) {
            alert(err.message);
          }
        });
      }

      const reviewForm = document.getElementById('review-form');
      const reviewAlert = document.getElementById('review-alert');

      reviewForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = reviewForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;

        const body = {
          author: reviewForm.author.value,
          review: reviewForm.review.value,
          rating: reviewForm.rating.value,
        };

        try {
          const res = await fetch(this.apiUrl(`/api/papers/${id}/comments`), {
            ...this.fetchOpts(),
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          });
          const data = await this.parseJsonResponse(res);
          if (!res.ok) throw new Error(data.error || 'Failed to submit review');

          await this.renderPaperDetail(container, id);
        } catch (err) {
          reviewAlert.hidden = false;
          reviewAlert.className = 'alert alert-error';
          reviewAlert.textContent = err.message;
          submitBtn.disabled = false;
        }
      });
    } catch {
      container.innerHTML = `
        <a href="/" class="back-link">← Back to publications</a>
        <p class="alert alert-error">Paper not found or could not be loaded.</p>`;
    }
  },

  async initAdminPage(contentEl, alertEl) {
    try {
      await this.loadMeta();
    } catch {
      /* meta optional */
    }
    await this.updateNavAdminState();

    const renderLoggedIn = () => {
      contentEl.innerHTML = `
        <div class="admin-status">
          <p class="alert alert-success">You are logged in as admin.</p>
          <p>You can delete publications from any paper page.</p>
          <button type="button" class="btn btn-outline" id="logout-btn">Log out</button>
        </div>`;
      document.getElementById('logout-btn').addEventListener('click', async () => {
        await fetch(this.apiUrl('/api/admin/logout'), { ...this.fetchOpts(), method: 'POST' });
        this.setAdminToken('');
        window.location.reload();
      });
    };

    const renderLogin = () => {
      const adminUser = this.meta?.adminUsername || 'admin';
      contentEl.innerHTML = `
        <p class="form-hint" style="margin-bottom:1rem;">Username: <strong>${this.escapeHtml(adminUser)}</strong>. After editing <code>.env</code>, restart with <code>npm start</code>.</p>
        <form id="login-form">
          <div class="form-group">
            <label for="username">Username</label>
            <input type="text" id="username" name="username" required autocomplete="username" value="${this.escapeHtml(adminUser)}">
          </div>
          <div class="form-group">
            <label for="password">Password</label>
            <input type="password" id="password" name="password" required autocomplete="current-password">
          </div>
          <button type="submit" class="btn btn-gold">Log in</button>
        </form>
        <p class="form-hint" style="margin-top:1rem;">Password = <code>ADMIN_PASSWORD</code> in your <code>.env</code> file.</p>`;

      document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
          const res = await fetch(this.apiUrl('/api/admin/login'), {
            ...this.fetchOpts(),
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              username: fd.get('username'),
              password: fd.get('password'),
            }),
          });
          const data = await this.parseJsonResponse(res);
          if (!res.ok) throw new Error(data.hint ? `${data.error} ${data.hint}` : data.error || 'Login failed');
          if (data.token) this.setAdminToken(data.token);
          this.isAdmin = true;
          renderLoggedIn();
          this.showAlert(alertEl, 'Logged in successfully.', 'success');
        } catch (err) {
          this.showAlert(alertEl, err.message, 'error');
        }
      });
    };

    try {
      const res = await fetch(this.apiUrl('/api/admin/session'), this.fetchOpts());
      const { isAdmin } = await this.parseJsonResponse(res);
      if (isAdmin) renderLoggedIn();
      else renderLogin();
    } catch {
      renderLogin();
    }
  },
};
