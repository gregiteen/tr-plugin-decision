import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Validates a decision_questions frontmatter payload
 */
export function validateQuestionSet(obj) {
  if (!obj || typeof obj !== 'object') {
    return { ok: false, error: 'Question set must be an object' };
  }
  const required = ['type', 'id', 'questions', 'gates', 'fallback', 'owner'];
  for (const field of required) {
    if (obj[field] === undefined || obj[field] === null) {
      return { ok: false, error: `Missing required field: ${field}` };
    }
  }
  if (obj.type !== 'decision_questions') {
    return { ok: false, error: `Invalid type "${obj.type}", expected "decision_questions"` };
  }
  if (typeof obj.questions !== 'object') {
    return { ok: false, error: 'questions must be a map of question definitions' };
  }
  if (typeof obj.gates !== 'object') {
    return { ok: false, error: 'gates must be a map of confidence thresholds' };
  }
  return { ok: true };
}

/**
 * Serializes question set to SSSS Markdown with YAML frontmatter
 */
export function serializeQuestionSet(data, body = '') {
  const validation = validateQuestionSet(data);
  if (!validation.ok) throw new Error(validation.error);

  const lines = ['---'];
  for (const [key, val] of Object.entries(data)) {
    if (typeof val === 'object' && val !== null) {
      lines.push(`${key}: ${JSON.stringify(val)}`);
    } else {
      lines.push(`${key}: ${JSON.stringify(val)}`);
    }
  }
  lines.push('---');
  if (body) {
    lines.push('');
    lines.push(body.trim());
  }
  return lines.join('\n') + '\n';
}

/**
 * Parses SSSS Markdown document containing YAML frontmatter
 */
export function parseQuestionSet(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n([\s\S]*))?$/);
  if (!match) return { ok: false, error: 'Invalid SSSS markdown document format' };

  const yamlStr = match[1];
  const body = (match[2] || '').trim();
  const data = {};

  for (const line of yamlStr.split('\n')) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const rawVal = line.slice(colonIdx + 1).trim();
    try {
      data[key] = JSON.parse(rawVal);
    } catch {
      data[key] = rawVal;
    }
  }

  const validation = validateQuestionSet(data);
  if (!validation.ok) return validation;

  return { ok: true, data, body };
}

/**
 * Records an immutable decision_made audit event in the events log
 */
export function recordDecisionEvent(vaultDir, eventData) {
  const eventsDir = path.join(vaultDir, '.events');
  fs.mkdirSync(eventsDir, { recursive: true });
  const eventFile = path.join(eventsDir, 'decisions.jsonl');

  const record = {
    type: 'decision_made',
    event_id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    ...eventData,
  };

  fs.appendFileSync(eventFile, JSON.stringify(record) + '\n', 'utf8');
  return record;
}
