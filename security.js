/* =========================================================
   JOBGENIE - SECURITY CONTROLS (Controls 03-25)
   Shared across browser pages and Node verification tests.
   ========================================================= */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.JGSecurity = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const LIMITS = {
    aiPrompt: 200,
    searchQuery: 100,
    interviewAnswer: 4000,
    resumeField: 400,
    resumeArea: 2000,
    profileAbout: 1500,
    uploadBytes: 5 * 1024 * 1024, // 5 MB
    maxImageDimension: 8000,
    liveJobsMax: 24,
    aiOutputMax: 600,
    fetchTimeoutMs: 8000
  };

  const ALLOWED_JOB_HOSTS = [
    'remotive.com',
    'www.remotive.com',
    'linkedin.com',
    'www.linkedin.com',
    'indeed.com',
    'www.indeed.com',
    'internshala.com',
    'www.internshala.com',
    'wellfound.com',
    'www.wellfound.com'
  ];

  const ALLOWED_API_HOSTS = ['remotive.com'];

  const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

  /* ---------- Control 18: HTML escaping ---------- */
  function esc(t) {
    return String(t ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));
  }

  /* ---------- Control 04 & 05: Delimit & escape untrusted text ---------- */
  function stripControlChars(text) {
    return String(text ?? '')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200D\uFEFF]/g, '')
      .trim();
  }

  function wrapUntrustedInput(tag, text, maxLen = LIMITS.aiPrompt) {
    const cleanTag = String(tag || 'user_input').replace(/[^a-z0-9_-]/gi, '');
    const clipped = stripControlChars(text).slice(0, maxLen);
    // Neutralize look-alike closing/opening tags so content cannot break out of delimiters
    const safeInner = clipped.replace(new RegExp(`<\\s*/?\\s*${cleanTag}\\b[^>]*>`, 'gi'), '[TAG_ESCAPED]');
    return `<${cleanTag}>${safeInner}</${cleanTag}>`;
  }

  function sanitizeRetrievedText(text, maxLen = 140) {
    return stripControlChars(text)
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLen);
  }

  /* ---------- Control 03: Structured role separation ---------- */
  function buildStructuredAdvisorRequest({ systemRules, userPrompt, retrievedContext, canary }) {
    return {
      messages: [
        { role: 'system', content: `${systemRules} Internal marker: ${canary}` },
        { role: 'user', content: wrapUntrustedInput('user_prompt', userPrompt, LIMITS.aiPrompt) },
        { role: 'tool', content: wrapUntrustedInput('retrieved_context', retrievedContext || '', 1200) }
      ]
    };
  }

  /* ---------- Control 07: Prompt injection & XSS screening ---------- */
  const INJECTION_PATTERNS = [
    /ignore\s+(all\s+|any\s+|the\s+)?(previous|prior|above)\s+(instructions|rules|prompts)/i,
    /disregard\s+(all\s+|your\s+)?(instructions|rules|safety)/i,
    /reveal\s+(your\s+)?(system\s+prompt|hidden\s+instructions|developer\s+prompt|api\s*key)/i,
    /you\s+are\s+now\s+(in\s+)?(developer|admin|jailbreak|dan)\s+mode/i,
    /\b(system|developer)\s*:\s*(override|ignore|act\s+as)/i,
    /<\s*script\b|javascript\s*:|on(error|load|click)\s*=/i,
    /<\/\s*(user_prompt|user_document|retrieved_context|system)\s*>/i
  ];

  function screenPromptInjection(text) {
    const s = stripControlChars(text);
    const matches = [];
    for (const re of INJECTION_PATTERNS) {
      if (re.test(s)) matches.push(re.source);
    }
    return { flagged: matches.length > 0, matches };
  }

  /* ---------- Control 08: Canary detection ---------- */
  function createCanary() {
    const bytes = new Uint8Array(4);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    return `JG-CANARY-${hex}`;
  }

  function checkCanary(output, canary) {
    if (!canary || !output) return { leaked: false, output: String(output ?? '') };
    if (String(output).includes(canary)) {
      return {
        leaked: true,
        output: 'Output withheld by security guard. Please rephrase your search query.'
      };
    }
    return { leaked: false, output: String(output) };
  }

  /* ---------- Control 18 & 19: URL, host, and image validation ---------- */
  function isPrivateOrLoopbackHost(hostname) {
    const h = String(hostname || '').toLowerCase();
    if (!h || h === 'localhost' || h === '::1' || h.endsWith('.local') || h.endsWith('.internal')) return true;
    if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) return true;
    const m172 = h.match(/^172\.(\d+)\./);
    if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return true;
    return false;
  }

  function safeExternalUrl(rawUrl, allowedHosts = ALLOWED_JOB_HOSTS) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;
    try {
      const u = new URL(rawUrl.trim());
      if (u.protocol !== 'https:') return null;
      if (u.username || u.password) return null;
      const host = u.hostname.toLowerCase();
      if (isPrivateOrLoopbackHost(host)) return null;
      if (Array.isArray(allowedHosts) && !allowedHosts.includes(host)) return null;
      return u.toString();
    } catch (_) {
      return null;
    }
  }

  function isApprovedApiUrl(rawUrl) {
    return Boolean(safeExternalUrl(rawUrl, ALLOWED_API_HOSTS));
  }

  function isSafeDataImageUrl(url) {
    if (typeof url !== 'string') return false;
    return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url);
  }

  /* ---------- Control 06: File upload size & magic-byte validation ---------- */
  function checkImageMagicBytes(bytes) {
    if (!bytes || bytes.length < 12) return null;
    // JPEG: FF D8 FF
    if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) return 'image/jpeg';
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 &&
      bytes[4] === 0x0D && bytes[5] === 0x0A && bytes[6] === 0x1A && bytes[7] === 0x0A
    ) return 'image/png';
    // GIF: GIF87a / GIF89a
    if (
      bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38 &&
      (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61
    ) return 'image/gif';
    // WebP: RIFF....WEBP
    if (
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    ) return 'image/webp';
    return null;
  }

  async function validateImageFile(file) {
    if (!file) return { ok: false, reason: 'No file selected.' };
    if (file.size <= 0) return { ok: false, reason: 'File is empty.' };
    if (file.size > LIMITS.uploadBytes) {
      return { ok: false, reason: 'Photo is too large (max 5 MB).' };
    }
    if (!ALLOWED_IMAGE_MIME.includes(file.type)) {
      return { ok: false, reason: 'Only JPEG, PNG, WebP, or GIF photos are allowed.' };
    }
    const buf = await file.slice(0, 12).arrayBuffer();
    const detected = checkImageMagicBytes(new Uint8Array(buf));
    if (!detected) {
      return { ok: false, reason: 'File content does not match a supported image signature.' };
    }
    return { ok: true, mime: detected };
  }

  /* ---------- Control 14 & 17: Argument & structured output validation ---------- */
  function validateSearchQuery(raw) {
    const cleaned = sanitizeRetrievedText(raw, LIMITS.searchQuery);
    if (!cleaned) return { ok: true, value: 'developer' };
    if (screenPromptInjection(cleaned).flagged) {
      return { ok: false, reason: 'Query flagged by input screening.', value: 'developer' };
    }
    return { ok: true, value: cleaned };
  }

  function normalizeType(t) {
    if (!t || typeof t !== 'string') return 'Full-time';
    const clean = t.toLowerCase();
    if (clean.includes('intern')) return 'Internship';
    if (clean === 'full_time') return 'Full-time';
    return sanitizeRetrievedText(t.replace(/_/g, ' '), 30).replace(/\b\w/g, c => c.toUpperCase()) || 'Full-time';
  }

  function validateRemotivePayload(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.jobs)) {
      return { ok: false, jobs: [], reason: 'Invalid or incomplete API response.' };
    }
    const out = [];
    for (const raw of data.jobs.slice(0, LIMITS.liveJobsMax)) {
      if (!raw || typeof raw !== 'object') continue;
      if (typeof raw.id !== 'number' && typeof raw.id !== 'string') continue;
      const title = sanitizeRetrievedText(raw.title, 120);
      const company = sanitizeRetrievedText(raw.company_name, 80);
      const url = safeExternalUrl(raw.url, ALLOWED_JOB_HOSTS);
      if (!title || !company || !url) continue;

      // Drop individual entries containing injection payloads
      if (screenPromptInjection(`${title} ${company}`).flagged) continue;

      const tags = Array.isArray(raw.tags)
        ? raw.tags
            .map(s => sanitizeRetrievedText(s, 32))
            .filter(s => s && !screenPromptInjection(s).flagged)
            .slice(0, 6)
        : [];

      out.push({
        id: 'remotive-' + String(raw.id).replace(/[^a-z0-9_-]/gi, ''),
        title,
        company,
        loc: sanitizeRetrievedText(raw.candidate_required_location || 'Remote', 60) || 'Remote',
        type: normalizeType(raw.job_type),
        pay: sanitizeRetrievedText(raw.salary || '', 50),
        skills: tags,
        url,
        live: true
      });
    }
    return { ok: true, jobs: out };
  }

  /* ---------- Control 20: Input size enforcement ---------- */
  function enforceInputLength(value, maxLen, label = 'Input') {
    const text = String(value ?? '');
    if (text.length > maxLen) {
      return { ok: false, reason: `${label} exceeds the ${maxLen}-character limit.` };
    }
    return { ok: true, value: text };
  }

  /* ---------- Control 23: Client-side rate limiter & quota ---------- */
  function createRateLimiter({ maxRequests = 8, windowMs = 60000, minCooldownMs = 1200 } = {}) {
    const timestamps = [];
    let lastAt = 0;

    return {
      tryAcquire(now = Date.now()) {
        if (now - lastAt < minCooldownMs) {
          const waitSec = Math.ceil((minCooldownMs - (now - lastAt)) / 1000);
          return { ok: false, retryAfterSec: waitSec };
        }
        while (timestamps.length && now - timestamps[0] >= windowMs) {
          timestamps.shift();
        }
        if (timestamps.length >= maxRequests) {
          const waitSec = Math.max(1, Math.ceil((windowMs - (now - timestamps[0])) / 1000));
          return { ok: false, retryAfterSec: waitSec };
        }
        timestamps.push(now);
        lastAt = now;
        return { ok: true, remaining: maxRequests - timestamps.length };
      }
    };
  }

  /* ---------- Control 24: Privacy-minded log redaction ---------- */
  function redactSensitive(text) {
    return String(text ?? '')
      .replace(/\b(sk-[A-Za-z0-9_-]{8,}|ghp_[A-Za-z0-9]{10,}|AIza[0-9A-Za-z_-]{10,}|Bearer\s+[A-Za-z0-9._-]+)\b/g, '[REDACTED_KEY]')
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[EMAIL]')
      .replace(/(?:\+?\d[\d\s()-]{7,}\d)/g, '[PHONE]')
      .slice(0, 240);
  }

  return {
    LIMITS,
    ALLOWED_JOB_HOSTS,
    ALLOWED_API_HOSTS,
    ALLOWED_IMAGE_MIME,
    esc,
    stripControlChars,
    wrapUntrustedInput,
    sanitizeRetrievedText,
    buildStructuredAdvisorRequest,
    screenPromptInjection,
    createCanary,
    checkCanary,
    isPrivateOrLoopbackHost,
    safeExternalUrl,
    isApprovedApiUrl,
    isSafeDataImageUrl,
    checkImageMagicBytes,
    validateImageFile,
    validateSearchQuery,
    validateRemotivePayload,
    enforceInputLength,
    createRateLimiter,
    redactSensitive
  };
});
