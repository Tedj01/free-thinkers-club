const CATEGORIES = [
  'Physics',
  'Biology',
  'Life Science',
  'Chemistry',
  'Mathematics',
  'Computer Science',
  'Social Science',
  'Philosophy',
  'Psychology',
  'Interdisciplinary',
  'Other',
];

function parseTags(raw) {
  if (!raw || typeof raw !== 'string') return [];
  return [...new Set(raw.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))];
}

function formatPublicationDate(iso) {
  return new Date(iso).toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  });
}

function averageRating(comments) {
  const rated = (comments || []).filter((c) => c.rating);
  if (!rated.length) return null;
  const sum = rated.reduce((acc, c) => acc + c.rating, 0);
  return Math.round((sum / rated.length) * 10) / 10;
}

function collectAllReviews(papers) {
  const reviews = [];
  for (const paper of papers) {
    for (const comment of paper.comments || []) {
      reviews.push({
        ...comment,
        paperId: paper.id,
        paperTitle: paper.title,
      });
    }
  }
  return reviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function filterPapers(papers, { category, tag }) {
  let result = [...papers];
  if (category) {
    result = result.filter((p) => p.category === category);
  }
  if (tag) {
    const t = tag.toLowerCase();
    result = result.filter((p) => (p.tags || []).includes(t));
  }
  return result.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
}

module.exports = {
  CATEGORIES,
  parseTags,
  formatPublicationDate,
  averageRating,
  collectAllReviews,
  filterPapers,
};
