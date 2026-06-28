/* =========================================
   storage.js — LocalStorage management
   ========================================= */

const STORAGE_KEY = 'resumeiq_history';

const Storage = {
  /**
   * Get all analysis history entries
   * @returns {Array}
   */
  getAll() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  },

  /**
   * Save a new analysis entry
   * @param {Object} entry
   */
  save(entry) {
    const all = this.getAll();
    all.unshift(entry); // newest first
    // Keep max 20 entries
    if (all.length > 20) all.pop();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  },

  /**
   * Delete an entry by id
   * @param {string} id
   */
  delete(id) {
    const filtered = this.getAll().filter(e => e.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  },

  /**
   * Clear all history
   */
  clearAll() {
    localStorage.removeItem(STORAGE_KEY);
  },

  /**
   * Build an entry object from analysis result
   */
  buildEntry(resumeName, result) {
    return {
      id: Date.now().toString(),
      date: new Date().toLocaleString(),
      resumeName: resumeName || 'Untitled Resume',
      atsScore: result.atsScore,
      summary: result.summary,
      strengths: result.strengths,
      weaknesses: result.weaknesses,
      missingKeywords: result.missingKeywords,
      suggestions: result.suggestions,
      grammar: result.grammar,
      recommendation: result.recommendation,
    };
  }
};

window.Storage = Storage;
