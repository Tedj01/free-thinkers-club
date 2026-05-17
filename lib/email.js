const nodemailer = require('nodemailer');

let transporter = null;

function isConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      process.env.ADMIN_EMAIL
  );
}

function getTransporter() {
  if (!isConfigured()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

function siteUrl() {
  return (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
}

async function sendMail({ subject, html, text }) {
  const transport = getTransporter();
  if (!transport) {
    console.log('[email] Skipped (SMTP not configured):', subject);
    return { sent: false, reason: 'not_configured' };
  }

  try {
    await transport.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: process.env.ADMIN_EMAIL,
      subject,
      html,
      text,
    });
    return { sent: true };
  } catch (err) {
    console.error('[email] Failed:', err.message);
    return { sent: false, reason: err.message };
  }
}

async function notifyNewPaper(paper) {
  const url = `${siteUrl()}/paper.html?id=${paper.id}`;
  return sendMail({
    subject: `[Free Thinkers Club] New publication: ${paper.title}`,
    text: `A new paper was published.\n\nTitle: ${paper.title}\nAuthors: ${paper.authors || 'N/A'}\nCategory: ${paper.category}\nPublished: ${paper.publishedAtDisplay}\n\nView: ${url}`,
    html: `
      <h2>New publication on Free Thinkers Club</h2>
      <p><strong>${paper.title}</strong></p>
      <p>Authors: ${paper.authors || 'N/A'}<br>
      Category: ${paper.category}<br>
      Published: ${paper.publishedAtDisplay}</p>
      <p><a href="${url}">View paper</a></p>
    `,
  });
}

async function notifyNewReview(paper, comment) {
  const url = `${siteUrl()}/paper.html?id=${paper.id}`;
  const ratingText = comment.rating ? `${comment.rating}/5 stars` : 'No rating';
  return sendMail({
    subject: `[Free Thinkers Club] New review on: ${paper.title}`,
    text: `New review by ${comment.author}\nRating: ${ratingText}\n\n${comment.review}\n\nPaper: ${url}`,
    html: `
      <h2>New review on "${paper.title}"</h2>
      <p><strong>${comment.author}</strong> — ${ratingText}</p>
      <p>${comment.review}</p>
      <p><a href="${url}">View paper and all reviews</a></p>
    `,
  });
}

module.exports = {
  isConfigured,
  notifyNewPaper,
  notifyNewReview,
};
