(function () {
  const WORDS_PER_MINUTE = 220;

  function wordCount(text) {
    return (text || '').trim().split(/\s+/).filter(Boolean).length;
  }

  function formatReadTime(words) {
    return `${Math.max(1, Math.ceil(words / WORDS_PER_MINUTE))} min read`;
  }

  function textFromDocument(doc) {
    const article = doc.querySelector('[data-resource-article]');
    if (!article) return '';
    const copy = article.cloneNode(true);
    copy.querySelectorAll('.published-date, script, style').forEach(node => node.remove());
    return copy.textContent;
  }

  function renderCurrentPageReadTime() {
    const mounts = document.querySelectorAll('[data-read-time]:not([data-resource-url])');
    if (!mounts.length) return;
    const text = textFromDocument(document);
    const label = formatReadTime(wordCount(text));
    mounts.forEach(mount => {
      mount.textContent = label;
    });
  }

  async function renderHubReadTimes() {
    const mounts = document.querySelectorAll('[data-read-time][data-resource-url]');
    await Promise.all([...mounts].map(async mount => {
      try {
        const response = await fetch(mount.dataset.resourceUrl, { cache: 'force-cache' });
        if (!response.ok) return;
        const html = await response.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const label = formatReadTime(wordCount(textFromDocument(doc)));
        mount.textContent = label;
      } catch {}
    }));
  }

  function init() {
    renderCurrentPageReadTime();
    renderHubReadTimes();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
