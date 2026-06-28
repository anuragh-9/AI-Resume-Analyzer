/* =========================================
   pdf.js — File parsing (PDF/DOCX) + PDF export
   ========================================= */

const FileParser = {
  /**
   * Extract text from uploaded file
   * @param {File} file
   * @returns {Promise<string>}
   */
  async extract(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (ext === 'pdf') return this.extractPDF(file);
    if (ext === 'docx') return this.extractDOCX(file);
    throw new Error('Unsupported file type. Please upload PDF or DOCX.');
  },

  /**
   * Extract text from PDF using PDF.js CDN
   */
  async extractPDF(file) {
    // Load PDF.js dynamically
    if (!window.pdfjsLib) {
      await this._loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items.map(item => item.str).join(' ');
      fullText += pageText + '\n';
    }

    return fullText.trim();
  },

  /**
   * Extract text from DOCX using mammoth.js CDN
   */
  async extractDOCX(file) {
    if (!window.mammoth) {
      await this._loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');
    }

    const arrayBuffer = await file.arrayBuffer();
    const result = await window.mammoth.extractRawText({ arrayBuffer });
    return result.value.trim();
  },

  /**
   * Dynamically load a script
   */
  _loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`Failed to load: ${src}`));
      document.head.appendChild(script);
    });
  }
};

/**
 * PDF Export — generates a printable report
 * Uses the browser's print API with a custom print stylesheet
 */
const PDFExport = {
  export(analysisData, resumeName) {
    const win = window.open('', '_blank');
    if (!win) {
      showToast('Popup blocked. Please allow popups for PDF export.', 'warning');
      return;
    }

    const { atsScore, summary, strengths, weaknesses, missingKeywords,
            suggestions, grammar, recommendation } = analysisData;

    const scoreColor = atsScore >= 80 ? '#22C55E' : atsScore >= 60 ? '#4F46E5' : atsScore >= 40 ? '#F59E0B' : '#EF4444';
    const scoreLabel = atsScore >= 80 ? 'Excellent' : atsScore >= 60 ? 'Good' : atsScore >= 40 ? 'Average' : 'Needs Work';

    const listItems = (arr) => (arr || []).map(i => `<li>${i}</li>`).join('');
    const chips = (arr) => (arr || []).map(k => `<span class="chip">${k}</span>`).join('');

    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>ResumeIQ Report — ${resumeName}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', Arial, sans-serif; color: #1e293b; background: #fff; padding: 40px; font-size: 13px; }
    h1 { font-size: 22px; font-weight: 800; color: #0f172a; }
    h2 { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; margin-bottom: 10px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 24px; }
    .brand { font-size: 14px; font-weight: 800; color: #4F46E5; }
    .score-wrap { text-align: center; }
    .score-big { font-size: 52px; font-weight: 900; color: ${scoreColor}; line-height: 1; }
    .score-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: ${scoreColor}; font-weight: 700; }
    .score-badge { background: ${scoreColor}20; color: ${scoreColor}; padding: 3px 10px; border-radius: 100px; font-size: 11px; font-weight: 700; display: inline-block; margin-top: 6px; }
    .section { margin-bottom: 22px; }
    .section p { color: #475569; line-height: 1.7; }
    ul { padding-left: 0; list-style: none; }
    ul li { padding: 5px 0 5px 18px; position: relative; color: #475569; line-height: 1.5; }
    ul li::before { content: '•'; position: absolute; left: 0; }
    .green li::before { color: #22C55E; }
    .red li::before { color: #EF4444; }
    .yellow li::before { color: #F59E0B; }
    .chip { display: inline-block; background: #fee2e2; color: #ef4444; padding: 3px 10px; border-radius: 100px; font-size: 11px; font-weight: 600; margin: 3px; }
    ol { padding-left: 20px; }
    ol li { color: #475569; line-height: 1.6; margin-bottom: 6px; }
    .rec { background: #f0f0ff; border-left: 4px solid #4F46E5; padding: 14px 18px; border-radius: 0 8px 8px 0; color: #1e293b; line-height: 1.7; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .footer { margin-top: 36px; border-top: 1px solid #e2e8f0; padding-top: 14px; color: #94a3b8; font-size: 11px; text-align: center; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
<div class="header">
  <div>
    <div class="brand">⚡ ResumeIQ</div>
    <h1 style="margin-top:6px">${resumeName}</h1>
    <p style="color:#64748b;font-size:12px;margin-top:4px">Generated on ${new Date().toLocaleString()}</p>
  </div>
  <div class="score-wrap">
    <div class="score-big">${atsScore}</div>
    <div class="score-label">ATS Score</div>
    <div class="score-badge">${scoreLabel}</div>
  </div>
</div>

<div class="section">
  <h2>Resume Summary</h2>
  <p>${summary}</p>
</div>

<div class="grid">
  <div class="section">
    <h2>Strengths</h2>
    <ul class="green">${listItems(strengths)}</ul>
  </div>
  <div class="section">
    <h2>Weaknesses</h2>
    <ul class="red">${listItems(weaknesses)}</ul>
  </div>
</div>

<div class="section">
  <h2>Missing Keywords</h2>
  <div>${chips(missingKeywords)}</div>
</div>

<div class="section">
  <h2>Grammar / Tone Issues</h2>
  <ul class="yellow">${listItems(grammar)}</ul>
</div>

<div class="section">
  <h2>Improvement Suggestions</h2>
  <ol>${listItems(suggestions)}</ol>
</div>

<div class="section">
  <h2>Final Recommendation</h2>
  <div class="rec">${recommendation}</div>
</div>

<div class="footer">Generated by ResumeIQ · AI-powered resume analysis · For personal use only</div>

<script>window.onload = () => { window.print(); }<\/script>
</body></html>`);
    win.document.close();
  }
};

window.FileParser = FileParser;
window.PDFExport = PDFExport;
