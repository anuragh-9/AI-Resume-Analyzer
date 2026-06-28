/* =========================================
   gemini.js — Google Gemini API integration
   ========================================= */

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent';
const API_KEY_STORAGE = 'resumeiq_api_key';

const Gemini = {
  /**
   * Get stored API key
   */
  getKey() {
    return localStorage.getItem(API_KEY_STORAGE) || '';
  },

  /**
   * Save API key
   */
  saveKey(key) {
    localStorage.setItem(API_KEY_STORAGE, key.trim());
  },

  /**
   * Check if API key is set
   */
  hasKey() {
    return !!this.getKey();
  },

  /**
   * Build the analysis prompt
   * @param {string} resumeText
   * @param {string} jobDescription optional
   */
  buildPrompt(resumeText, jobDescription = '') {
    const jdSection = jobDescription
      ? `\n\nJOB DESCRIPTION (use this for targeted keyword analysis):\n${jobDescription}`
      : '';

    return `You are an expert ATS (Applicant Tracking System) analyst and career coach. Analyze the following resume and return ONLY a valid JSON object — no markdown, no backticks, no explanation outside the JSON.

RESUME:
${resumeText}${jdSection}

Return this exact JSON structure:
{
  "atsScore": <integer 0-100>,
  "summary": "<2-3 sentence professional summary of the candidate>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "weaknesses": ["<weakness 1>", "<weakness 2>"],
  "missingKeywords": ["<keyword 1>", "<keyword 2>", "<keyword 3>", "<keyword 4>", "<keyword 5>"],
  "suggestions": ["<actionable improvement 1>", "<actionable improvement 2>", "<actionable improvement 3>", "<actionable improvement 4>", "<actionable improvement 5>"],
  "grammar": ["<grammar/tone issue 1>", "<grammar/tone issue 2>"],
  "recommendation": "<1-2 sentence overall recommendation and next steps>"
}

Scoring guide:
- 90-100: Excellent ATS compatibility
- 75-89: Good, minor improvements needed
- 60-74: Average, several improvements needed
- Below 60: Poor, significant rework required

Be specific, actionable, and honest. Focus on what will actually help pass ATS and impress recruiters.`;
  },

  /**
   * Analyze resume using Gemini API
   * @param {string} resumeText
   * @param {string} jobDescription
   * @returns {Promise<Object>} parsed analysis result
   */
  async analyze(resumeText, jobDescription = '') {
    const apiKey = this.getKey();
    if (!apiKey) throw new Error('API key not set');

    const prompt = this.buildPrompt(resumeText, jobDescription);

    const response = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 2048,
        }
      })
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      const msg = err?.error?.message || `API error (${response.status})`;
      throw new Error(msg);
    }

    const data = await response.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Strip any markdown fences if model adds them
    const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();

    try {
      return JSON.parse(cleaned);
    } catch {
      console.error('Raw Gemini response:', raw);
      throw new Error('Failed to parse AI response. Please try again.');
    }
  }
};

window.Gemini = Gemini;