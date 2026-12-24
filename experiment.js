const key = 'portfolio-study-v1';
const mode = document.body.dataset.mode;

function readStudy() {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function saveStudy(study) {
  try {
    localStorage.setItem(key, JSON.stringify(study));
  } catch {
    // Visitors with storage disabled can still open either page.
  }
}

if (mode === 'test') {
  const study = readStudy() || { theme: Math.random() < 0.5 ? 'a' : 'b' };
  saveStudy(study);
  location.replace(study.theme === 'a' ? '../a/?study' : '../b/?study');
}

if (mode === 'compare') {
  const observer = new ResizeObserver(entries => {
    for (const entry of entries) {
      entry.target.querySelector('iframe').style.transform = 'scale(' + entry.contentRect.width / 1280 + ')';
    }
  });
  document.querySelectorAll('.preview').forEach(preview => observer.observe(preview));
  window.addEventListener('pageshow', () => {
    const study = readStudy();
    const result = document.querySelector('#result');
    if (!study) return;
    const outcome = study.first ? study.first + ' opened in ' + study.seconds + 's' : 'no case opened yet';
    result.textContent = 'This browser · ' + study.theme.toUpperCase() + ' · ' + outcome;
  });
}

if (location.search === '?study' && window.top === window) {
  const study = readStudy();
  if (study && study.theme === document.body.dataset.theme && !study.first) {
    const start = performance.now();
    for (const detail of document.querySelectorAll('.cases details')) {
      detail.addEventListener('toggle', () => {
        if (!detail.open || study.first || readStudy()?.first) return;
        study.first = detail.closest('article').querySelector('h3').textContent;
        study.seconds = Math.round((performance.now() - start) / 100) / 10;
        saveStudy(study);
      });
    }
  }
}
