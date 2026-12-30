const fs = require('fs');
const pdfParse = require('pdf-parse');

const SKILL_ALIASES = {
  js: ['javascript', 'es6'],
  javascript: ['js', 'es6'],
  ts: ['typescript'],
  typescript: ['ts'],
  react: ['reactjs', 'react.js', 'next.js', 'nextjs'],
  'next.js': ['nextjs', 'react'],
  node: ['nodejs', 'node.js', 'express', 'expressjs'],
  'node.js': ['nodejs', 'node', 'express'],
  postgres: ['postgresql', 'psql', 'sql'],
  postgresql: ['postgres', 'psql', 'sql'],
  sql: ['postgresql', 'mysql', 'sqlite', 'rdbms'],
  python: ['py', 'pandas', 'numpy'],
  aws: ['amazon web services', 'ec2', 's3', 'lambda'],
  docker: ['containers', 'kubernetes'],
  ml: ['machine learning', 'ai', 'llm'],
  'machine learning': ['ml', 'ai', 'deep learning'],
};

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9.+#/\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasSkillInText(normalizedText, skill) {
  const cleanSkill = normalizeText(skill);
  if (!cleanSkill) return false;

  const variants = new Set([cleanSkill, ...(SKILL_ALIASES[cleanSkill] || [])]);
  for (const variant of variants) {
    const pattern = new RegExp(`(^|[^a-z0-9+#])${escapeRegex(variant)}([^a-z0-9+#]|$)`, 'i');
    if (pattern.test(normalizedText)) {
      return true;
    }
  }
  return false;
}

function extractKeywordsFromDescription(description) {
  const stopWords = new Set([
    'and', 'the', 'for', 'with', 'are', 'you', 'will', 'work', 'team', 'role',
    'intern', 'internship', 'build', 'using', 'have', 'this', 'that', 'from',
    'experience', 'skills', 'strong', 'knowledge', 'good', 'able', 'years',
  ]);
  const tokens = normalizeText(description)
    .split(/[^a-z0-9.+#]+/)
    .filter((t) => t.length >= 3 && !stopWords.has(t));
  return [...new Set(tokens)].slice(0, 10);
}

async function calculateMatchScore(filePath, requiredSkills = [], jobDescription = '') {
  const buffer = fs.readFileSync(filePath);
  const parsed = await pdfParse(buffer);
  const rawText = parsed?.text || '';
  const normalizedText = normalizeText(rawText);

  if (!normalizedText || normalizedText.length < 25) {
    return {
      matchScore: 15,
      matchedSkills: [],
      missingSkills: Array.isArray(requiredSkills) ? requiredSkills : [],
      extractionMethod: 'scanned-or-empty-pdf',
      textLength: normalizedText.length,
    };
  }

  const skillsList =
    Array.isArray(requiredSkills) && requiredSkills.length > 0
      ? requiredSkills.map((s) => String(s).trim()).filter(Boolean)
      : extractKeywordsFromDescription(jobDescription);

  const matchedSkills = [];
  const missingSkills = [];

  for (const skill of skillsList) {
    if (hasSkillInText(normalizedText, skill)) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const skillRatio = skillsList.length > 0 ? matchedSkills.length / skillsList.length : 0.5;
  let score = Math.round(skillRatio * 85);

  // Resume depth bonuses (projects, internships, impact metrics, links)
  if (/\b(intern|internship|experience|worked)\b/i.test(normalizedText)) score += 5;
  if (/\b(project|projects|built|developed|deployed)\b/i.test(normalizedText)) score += 4;
  if (/\b\d+%|\b\d+\+\b|github\.com|linkedin\.com/i.test(normalizedText)) score += 4;
  if (normalizedText.length > 600) score += 2;

  const matchScore = Math.max(5, Math.min(99, score));

  return {
    matchScore,
    matchedSkills,
    missingSkills,
    extractionMethod: 'pdf-text',
    textLength: normalizedText.length,
  };
}

module.exports = { calculateMatchScore };