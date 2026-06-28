/* =========================================
   analyzer.js — Main analyzer page controller
   ========================================= */

// ---- State ----
let currentFile = null;
let extractedText = '';
let currentAnalysis = null;
let currentResumeName = 'My Resume';

// ---- DOM Elements ----
const apiModal       = document.getElementById('api-modal');
const apiKeyInput    = document.getElementById('api-key-input');
const saveApiKeyBtn  = document.getElementById('save-api-key');

const tabBtns        = document.querySelectorAll('.tab-btn');
const tabContents    = { paste: document.getElementById('tab-paste'), upload: document.getElementById('tab-upload') };

const resumeTextArea = document.getElementById('resume-text');
const charCount      = document.getElementById('char-count');
const jobDesc        = document.getElementById('job-description');

const uploadZone     = document.getElementById('upload-zone');
const fileInput      = document.getElementById('file-input');
const filePreview    = document.getElementById('file-preview');
const fileName       = document.getElementById('file-name');
const fileSize       = document.getElementById('file-size');
const extractedTextEl= document.getElementById('extracted-text');
const removeFileBtn  = document.getElementById('remove-file-btn');

const clearResumeBtn = document.getElementById('clear-resume-btn');
const analyzeBtn     = document.getElementById('analyze-btn');
const analyzeBtnText = document.getElementById('analyze-btn-text');
const btnSpinner     = document.getElementById('btn-spinner');

const resultsEmpty   = document.getElementById('results-empty');
const resultsLoading = document.getElementById('results-loading');
const resultsContent = document.getElementById('results-content');

const historyToggle  = document.getElementById('history-toggle-btn');
const historySidebar = document.getElementById('history-sidebar');
const sidebarClose   = document.getElementById('sidebar-close');
const sidebarBackdrop= document.getElementById('sidebar-backdrop');
const historyList    = document.getElementById('history-list');
const clearHistoryBtn= document.getElementById('clear-history-btn');
const exportPDFBtn   = document.getElementById('export-pdf-btn');

// ---- Init ----
function init() {
  // Show API modal if no key
  if (!Gemini.hasKey()) {
    apiModal.classList.remove('hidden');
  } else {
    apiModal.classList.add('hidden');
  }
  renderHistory();
}

// ---- API Key ----
saveApiKeyBtn.addEventListener('click', () => {
  const key = apiKeyInput.value.trim();
  if (!key) { showToast('Please enter your API key', 'warning'); return; }
  Gemini.saveKey(key);
  apiModal.classList.add('hidden');
  showToast('API key saved!', 'success');
});

apiKeyInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') saveApiKeyBtn.click();
});

// ---- Tabs ----
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    Object.values(tabContents).forEach(c => c.classList.remove('active'));
    tabContents[btn.dataset.tab]?.classList.add('active');
  });
});

// ---- Textarea character count ----
resumeTextArea.addEventListener('input', () => {
  const len = resumeTextArea.value.length;
  charCount.textContent = `${len.toLocaleString()} characters`;
});

// ---- Clear Resume ----
clearResumeBtn.addEventListener('click', () => {
  resumeTextArea.value = '';
  charCount.textContent = '0 characters';
  jobDesc.value = '';
  removeFile();
  showToast('Cleared!', 'info');
});

// ---- File Upload ----
uploadZone.addEventListener('click', () => fileInput.click());

uploadZone.addEventListener('dragover', e => {
  e.preventDefault();
  uploadZone.classList.add('drag-over');
});
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
uploadZone.addEventListener('drop', e => {
  e.preventDefault();
  uploadZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) handleFile(file);
});

fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) handleFile(fileInput.files[0]);
});

async function handleFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (!['pdf', 'docx'].includes(ext)) {
    showToast('Only PDF and DOCX files are supported', 'error');
    return;
  }

  showToast('Parsing file...', 'info', 2000);
  currentFile = file;
  currentResumeName = file.name.replace(/\.(pdf|docx)$/i, '');

  fileName.textContent = file.name;
  fileSize.textContent = `${(file.size / 1024).toFixed(1)} KB`;

  try {
    extractedText = await FileParser.extract(file);
    extractedTextEl.textContent = extractedText.slice(0, 500) + (extractedText.length > 500 ? '...' : '');
    uploadZone.style.display = 'none';
    filePreview.style.display = 'block';
    showToast('File parsed successfully!', 'success');
  } catch (err) {
    showToast(err.message || 'Failed to parse file', 'error');
    currentFile = null;
    extractedText = '';
  }
}

function removeFile() {
  currentFile = null;
  extractedText = '';
  fileInput.value = '';
  uploadZone.style.display = 'block';
  filePreview.style.display = 'none';
  extractedTextEl.textContent = '';
  currentResumeName = 'My Resume';
}

removeFileBtn.addEventListener('click', () => {
  removeFile();
  showToast('File removed', 'info');
});

// ---- Analyze ----
analyzeBtn.addEventListener('click', async () => {
  if (!Gemini.hasKey()) {
    apiModal.classList.remove('hidden');
    return;
  }

  // Get resume text
  const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
  let resumeText = '';

  if (activeTab === 'paste') {
    resumeText = resumeTextArea.value.trim();
  } else {
    resumeText = extractedText.trim();
  }

  if (!resumeText) {
    showToast('Please paste your resume or upload a file first', 'warning');
    return;
  }

  if (resumeText.length < 50) {
    showToast('Resume text seems too short. Please check your input.', 'warning');
    return;
  }

  // If name unknown, try to extract from first line
  if (activeTab === 'paste' && resumeText) {
    const firstLine = resumeText.split('\n')[0].trim();
    if (firstLine && firstLine.length < 60) currentResumeName = firstLine;
  }

  const jdText = jobDesc.value.trim();
  startAnalysis(resumeText, jdText);
});

async function startAnalysis(resumeText, jdText) {
  setLoading(true);
  showResults('loading');

  // Animate loading steps
  const steps = ['ls-1', 'ls-2', 'ls-3', 'ls-4'];
  const stepDurations = [800, 600, 1200, 500];
  let stepIndex = 0;

  const stepInterval = setInterval(() => {
    if (stepIndex > 0) {
      document.getElementById(steps[stepIndex - 1])?.classList.remove('active');
      document.getElementById(steps[stepIndex - 1])?.classList.add('done');
    }
    if (stepIndex < steps.length) {
      document.getElementById(steps[stepIndex])?.classList.add('active');
    }
    stepIndex++;
    if (stepIndex >= steps.length) clearInterval(stepInterval);
  }, stepDurations[stepIndex] || 800);

  try {
    const result = await Gemini.analyze(resumeText, jdText);
    clearInterval(stepInterval);
    currentAnalysis = result;

    // Save to history
    const entry = Storage.buildEntry(currentResumeName, result);
    Storage.save(entry);
    renderHistory();

    displayResults(result);
    showToast('Analysis complete!', 'success');
  } catch (err) {
    clearInterval(stepInterval);
    console.error(err);
    showResults('empty');
    showToast(err.message || 'Analysis failed. Please try again.', 'error');

    // If API key error, show modal
    if (err.message?.includes('API_KEY') || err.message?.includes('401') || err.message?.includes('403')) {
      apiModal.classList.remove('hidden');
    }
  } finally {
    setLoading(false);
  }
}

function setLoading(isLoading) {
  analyzeBtn.disabled = isLoading;
  analyzeBtnText.style.display = isLoading ? 'none' : 'inline';
  btnSpinner.style.display = isLoading ? 'block' : 'none';
}

function showResults(state) {
  resultsEmpty.style.display   = state === 'empty'   ? 'flex' : 'none';
  resultsLoading.style.display = state === 'loading' ? 'flex' : 'none';
  resultsContent.style.display = state === 'results' ? 'block' : 'none';

  // Reset loading steps
  if (state === 'loading') {
    ['ls-1','ls-2','ls-3','ls-4'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.classList.remove('active', 'done'); }
    });
  }
}

// ---- Display Results ----
function displayResults(result) {
  showResults('results');

  // ATS Score animation
  const scoreNum = document.getElementById('ats-score-num');
  const scoreCircle = document.getElementById('score-circle');
  const badge = document.getElementById('score-badge');
  const scoreDesc = document.getElementById('score-desc');

  const score = Math.min(100, Math.max(0, result.atsScore || 0));
  const circumference = 364;
  const offset = circumference - (score / 100) * circumference;

  // Animate number
  let current = 0;
  const duration = 1200;
  const step = score / (duration / 16);
  const numInterval = setInterval(() => {
    current = Math.min(current + step, score);
    scoreNum.textContent = Math.round(current);
    if (current >= score) clearInterval(numInterval);
  }, 16);

  // Animate circle
  setTimeout(() => {
    scoreCircle.style.transition = 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)';
    scoreCircle.setAttribute('stroke-dashoffset', offset);
  }, 50);

  // Badge
  if (score >= 80) {
    badge.className = 'score-badge excellent';
    badge.textContent = '🌟 Excellent';
    scoreDesc.textContent = 'Your resume is highly optimized for ATS systems. Excellent formatting and keyword density.';
  } else if (score >= 60) {
    badge.className = 'score-badge good';
    badge.textContent = '👍 Good';
    scoreDesc.textContent = 'Your resume performs well but has room for improvement. Review the suggestions below.';
  } else if (score >= 40) {
    badge.className = 'score-badge average';
    badge.textContent = '⚠️ Average';
    scoreDesc.textContent = 'Your resume needs several improvements to pass ATS screening. Follow the recommendations below.';
  } else {
    badge.className = 'score-badge poor';
    badge.textContent = '❌ Needs Work';
    scoreDesc.textContent = 'Your resume has significant issues that may prevent it from passing ATS filters. Major rework needed.';
  }

  // Summary
  document.getElementById('summary-text').textContent = result.summary || 'No summary available.';

  // Strengths
  renderList('strengths-list', result.strengths, 'No strengths identified.');

  // Weaknesses
  renderList('weaknesses-list', result.weaknesses, 'No weaknesses identified.');

  // Missing Keywords
  const keywordContainer = document.getElementById('keywords-list');
  keywordContainer.innerHTML = '';
  if (result.missingKeywords?.length) {
    result.missingKeywords.forEach(kw => {
      const chip = document.createElement('span');
      chip.className = 'keyword-chip';
      chip.textContent = kw;
      keywordContainer.appendChild(chip);
    });
  } else {
    keywordContainer.innerHTML = '<span style="color:var(--success);font-size:0.875rem">✅ No critical missing keywords!</span>';
  }

  // Grammar
  renderList('grammar-list', result.grammar, '✅ No major grammar issues found!');

  // Suggestions
  const suggList = document.getElementById('suggestions-list');
  suggList.innerHTML = '';
  if (result.suggestions?.length) {
    result.suggestions.forEach(s => {
      const li = document.createElement('li');
      li.textContent = s;
      suggList.appendChild(li);
    });
  } else {
    suggList.innerHTML = '<li>No specific suggestions — your resume looks great!</li>';
  }

  // Recommendation
  document.getElementById('recommendation-text').textContent = result.recommendation || 'No recommendation available.';

  // Scroll to results
  resultsContent.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderList(id, items, emptyMsg) {
  const el = document.getElementById(id);
  el.innerHTML = '';
  if (items?.length) {
    items.forEach(item => {
      const li = document.createElement('li');
      li.textContent = item;
      el.appendChild(li);
    });
  } else {
    const li = document.createElement('li');
    li.textContent = emptyMsg;
    el.appendChild(li);
  }
}

// ---- PDF Export ----
exportPDFBtn.addEventListener('click', () => {
  if (!currentAnalysis) { showToast('No analysis to export', 'warning'); return; }
  PDFExport.export(currentAnalysis, currentResumeName);
  showToast('Opening print dialog...', 'info');
});

// ---- History Sidebar ----
historyToggle.addEventListener('click', () => {
  historySidebar.classList.add('open');
  sidebarBackdrop.classList.add('show');
});
sidebarClose.addEventListener('click', closeHistory);
sidebarBackdrop.addEventListener('click', closeHistory);

function closeHistory() {
  historySidebar.classList.remove('open');
  sidebarBackdrop.classList.remove('show');
}

function renderHistory() {
  const entries = Storage.getAll();
  historyList.innerHTML = '';

  if (!entries.length) {
    historyList.innerHTML = '<div class="history-empty">No analyses yet. Analyze a resume to see history here.</div>';
    return;
  }

  entries.forEach(entry => {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `
      <div class="history-item-header">
        <span class="history-name">${escapeHtml(entry.resumeName)}</span>
        <button class="history-delete" data-id="${entry.id}" title="Delete">🗑</button>
      </div>
      <div class="history-meta">
        <span class="history-score">${entry.atsScore}/100</span>
        <span class="history-date">${entry.date}</span>
      </div>
    `;

    // Click to restore
    item.addEventListener('click', (e) => {
      if (e.target.closest('.history-delete')) return;
      currentAnalysis = entry;
      currentResumeName = entry.resumeName;
      displayResults(entry);
      closeHistory();
      showToast(`Loaded: ${entry.resumeName}`, 'info');
    });

    // Delete
    item.querySelector('.history-delete').addEventListener('click', (e) => {
      e.stopPropagation();
      Storage.delete(entry.id);
      renderHistory();
      showToast('Deleted', 'info');
    });

    historyList.appendChild(item);
  });
}

clearHistoryBtn.addEventListener('click', () => {
  if (!confirm('Clear all analysis history?')) return;
  Storage.clearAll();
  renderHistory();
  showToast('History cleared', 'info');
});

// ---- Utility ----
function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

// ---- Run ----
init();
