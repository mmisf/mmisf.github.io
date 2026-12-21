#!/usr/bin/env node
/**
 * Membuat fungsi validasi Firestore untuk konten halaman dari src/config/pageContent.schema.json
 * dan menuliskannya ke firestore.rules di antara penanda <generated:page-content>.
 *
 *   node scripts/generate-content-rules.mjs          → perbarui firestore.rules
 *   node scripts/generate-content-rules.mjs --check  → gagal bila firestore.rules belum sinkron
 *
 * Jalankan setiap kali pageContent.schema.json diubah.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const schemaPath = resolve(root, 'src/config/pageContent.schema.json');
const rulesPath = resolve(root, 'firestore.rules');
const START = '    // <generated:page-content> — JANGAN DIEDIT MANUAL, jalankan: npm run rules:generate';
const END = '    // </generated:page-content>';

export function buildRulesBlock(schema) {
  const lines = [START];
  const ids = [];
  for (const page of schema.pages) {
    if (!/^[a-z][a-zA-Z0-9]*$/.test(page.id)) throw new Error(`ID halaman tidak valid: ${page.id}`);
    ids.push(page.id);
    const fields = page.groups.flatMap((g) => g.fields);
    const keys = fields.map((f) => `'${f.key}'`).concat(`'updatedAt'`);
    lines.push(`    function isValidPageContent_${page.id}(data) {`);
    lines.push(`      return data.keys().hasAll(['updatedAt'])`);
    lines.push(`        && data.keys().hasOnly([${keys.join(', ')}])`);
    lines.push(`        && isValidString(data.updatedAt, 10, 40)`);
    fields.forEach((f, i) => {
      const check =
        f.type === 'image' || f.type === 'url'
          ? `isOptionalSafeUrl(data, '${f.key}', ${f.max})`
          : f.type === 'toggle'
            ? `(!('${f.key}' in data) || data.${f.key} in ['true', 'false'])`
            : `isOptionalString(data, '${f.key}', ${f.max})`;
      lines.push(`        && ${check}${i === fields.length - 1 ? ';' : ''}`);
    });
    lines.push('    }', '');
  }
  lines.push('    function isValidPageContent(docId, data) {');
  lines.push('      return ' + ids.map((id) => `(docId == '${id}' && isValidPageContent_${id}(data))`).join('\n        || ') + ';');
  lines.push('    }');
  lines.push(END);
  return lines.join('\n');
}

export function applyToRules(rulesText, block) {
  const a = rulesText.indexOf(START);
  const b = rulesText.indexOf(END);
  if (a === -1 || b === -1 || b < a) throw new Error('Penanda <generated:page-content> tidak ditemukan di firestore.rules.');
  return rulesText.slice(0, a) + block + rulesText.slice(b + END.length);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
  const rules = readFileSync(rulesPath, 'utf8');
  const next = applyToRules(rules, buildRulesBlock(schema));
  if (process.argv.includes('--check')) {
    if (next !== rules) {
      console.error('firestore.rules belum sinkron dengan pageContent.schema.json. Jalankan: npm run rules:generate');
      process.exit(1);
    }
    console.log('firestore.rules sinkron.');
  } else {
    writeFileSync(rulesPath, next);
    console.log('firestore.rules diperbarui.');
  }
}
