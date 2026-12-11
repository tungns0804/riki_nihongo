#!/usr/bin/env node
/**
 * Kiểm tra phần "đọc nhanh" của trang bài ngữ pháp trên MỌI bài ngữ pháp và Mimikara đã
 * sinh ra trong public/content (chép từ verify:grammar-visual của minano_nihongo):
 *
 *  - công thức tô màu (`core/grammar/grammar-structure.ts`): ghép các mảnh lại phải ra
 *    đúng công thức gốc — mất chữ là mất nội dung bài;
 *  - phần mẫu tô trong câu ví dụ (`core/grammar/grammar-marks.ts`): khúc tô nằm trong câu,
 *    không tô nhầm vào đuôi một động từ khác (きます trong 行きます), và đủ nhiều câu được tô;
 *  - "Kiểm tra nhanh" (`core/grammar/grammar-check.ts`): đáp án có trong lựa chọn, lựa
 *    chọn không trùng nhau, không có cặp dùng thay nhau được (に / へ, しかない / ほかない).
 *
 * Chạy: npm run verify:grammar-visual (cần chạy `npm run generate` trước nếu vừa sửa nguồn).
 */

import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Mã Angular viết `import … from './grammar-marks'` không đuôi; Node cần đuôi .ts.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (!specifier.startsWith('.')) throw error;
      return nextResolve(`${specifier}.ts`, context);
    }
  },
});

const USE_COLOR = process.stdout.isTTY === true && !process.env['NO_COLOR'];
const ESC = String.fromCharCode(27);
const ansi = (code) => (USE_COLOR ? `${ESC}[${code}m` : '');
const c = { reset: ansi(0), red: ansi(31), green: ansi(32), bold: ansi(1) };
const print = (msg = '') => process.stdout.write(`${msg}\n`);

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const CORE = join(ROOT, 'src', 'app', 'core', 'grammar');
const load = (file) => import(pathToFileURL(join(CORE, file)).href);
const { structureTokens } = await load('grammar-structure.ts');
const { grammarMarks, blankOut } = await load('grammar-marks.ts');
const { grammarCheck } = await load('grammar-check.ts');

/**
 * Tỉ lệ câu ví dụ tối thiểu phải tô được mẫu. Câu không tô được phần lớn là câu hội thoại
 * mở đầu (A：…) hay mẫu chỉ có chỗ trống, không có chữ Nhật nào để tìm (bài số đếm).
 */
const MIN_MARKED = 0.75;

const problems = [];
const fail = (where, message) => problems.push(`${where}: ${message}`);

const CONTENT = join(ROOT, 'public', 'content');
const lessons = [];
for (const course of readdirSync(CONTENT)) {
  for (const module of ['grammar', 'mimikara']) {
    const dir = join(CONTENT, course, module);
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
      const unit = JSON.parse(readFileSync(join(dir, file), 'utf8'));
      if ((unit.points ?? []).length > 0) lessons.push({ id: `${course}/${module}/${unit.id}`, points: unit.points });
    }
  }
}

let examples = 0;
let marked = 0;
let checks = 0;
let checkPoints = 0;
let points = 0;
const order = (items) => [...items];

for (const { id, points: lessonPoints } of lessons) {
  for (const point of lessonPoints) {
    points++;
    const where = `${id} · ${point.title}`;

    for (const structure of point.structures) {
      const joined = structureTokens(structure).map((token) => token.text).join('');
      if (joined !== structure) fail(where, `tô màu công thức làm mất chữ: "${structure}" → "${joined}"`);
    }

    for (const usage of point.usages) {
      for (const example of usage.examples) {
        examples++;
        const text = example.japanese;
        const ranges = grammarMarks(text, point.structures);
        if (ranges.length > 0) marked++;
        for (const { start, end } of ranges) {
          if (start < 0 || end > text.length || start >= end) fail(where, `khúc tô ngoài câu: ${start}-${end} trong "${text}"`);
          const piece = text.slice(start, end);
          if (/^[ぁ-ゟ]+(ます|ません|ました)$/.test(piece) && /[一-鿿々]/.test(text[start - 1] ?? '')) {
            fail(where, `tô nhầm đuôi động từ "${piece}" trong "${text}"`);
          }
        }
        const blank = blankOut(text, point.structures);
        if (blank && blank.before + text.slice(blank.before.length, text.length - blank.after.length) + blank.after !== text) {
          fail(where, `câu khoét không ghép lại được câu gốc: "${blank.prompt}"`);
        }
      }
    }

    const questions = grammarCheck(point, lessonPoints, order);
    if (questions.length > 0) checkPoints++;
    for (const question of questions) {
      checks++;
      if (!question.choices.includes(question.answer)) fail(where, `đáp án "${question.answer}" không có trong lựa chọn`);
      if (new Set(question.choices).size !== question.choices.length) fail(where, `lựa chọn trùng: ${question.choices.join(' / ')}`);
      if (question.choices.includes('に') && question.choices.includes('へ')) fail(where, 'に và へ cùng một câu hỏi');
    }
  }
}

const ratio = examples ? marked / examples : 0;
if (ratio < MIN_MARKED) {
  fail('tô mẫu', `chỉ ${marked}/${examples} câu ví dụ tô được mẫu (${(ratio * 100).toFixed(1)}%, cần ≥ ${MIN_MARKED * 100}%)`);
}

print(`${c.bold}Kiem tra phan doc nhanh cua bai ngu phap${c.reset}`);
if (problems.length > 0) {
  for (const problem of problems.slice(0, 60)) print(`${c.red}[LOI] ${problem}${c.reset}`);
  print(`${c.red}${problems.length} loi.${c.reset}`);
  process.exitCode = 1;
} else {
  print(`${c.green}OK: ${lessons.length} bai, ${points} mau.${c.reset}`);
  print(`Cau vi du to duoc mau: ${marked}/${examples} (${(ratio * 100).toFixed(1)}%)`);
  print(`Mau co "Kiem tra nhanh": ${checkPoints}/${points} (${checks} cau)`);
}
