/**
 * "Kiểm tra nhanh" ngay dưới mỗi mẫu ngữ pháp: ba câu ví dụ của chính mẫu đó, khoét phần
 * mẫu thành（　　）, chọn phần còn thiếu trong vài lựa chọn. Đọc xong một mẫu là biết
 * mình đã nắm chưa, không phải đợi tới phiên luyện tập.
 *
 * Không lưu gì, không tính vào tiến độ hay chuỗi ngày: đây là bước tự soát khi đang đọc,
 * phiên luyện tập mới là chỗ luyện thật.
 *
 * Chép từ minano_nihongo (core/lessons/grammar-check.ts). File thuần để
 * `npm run verify:grammar-visual` soát được: mọi câu phải có đáp án trong các lựa chọn.
 */

import type { GrammarExample, GrammarPoint } from '../models/content.model';
import { blankOut } from './grammar-marks';

export interface GrammarCheckQuestion {
  example: GrammarExample;
  /** Câu có chỗ trống. */
  prompt: string;
  /** Câu quanh đáp án — sau khi trả lời thì hiện lại câu đủ, đáp án được tô. */
  before: string;
  after: string;
  answer: string;
  choices: string[];
}

/** Số câu mỗi lần kiểm tra — đủ để biết đã nắm chưa, ngắn để không ngắt mạch đọc. */
export const CHECK_SIZE = 3;

const CHOICE_COUNT = 4;

/**
 * Các cặp dùng thay nhau được trong nhiều câu: đặt chung một câu hỏi thì có hai đáp án
 * đúng (京都へ / 京都に 行きます, ～しかない / ～ほかない).
 */
const INTERCHANGEABLE: readonly (readonly string[])[] = [
  ['に', 'へ'],
  ['て', 'で'],
  ['ても', 'でも'],
  ['たら', 'ば', 'と', 'なら'],
  ['から', 'ので'],
  ['じゃ', 'では'],
  ['しかない', 'ほかない', 'よりほかない'],
  ['そうもない', 'そうにない', 'そうにもない'],
  ['だけでなく', 'ばかりでなく'],
];

/**
 * Từ chỉ định こ・そ・あ・ど: đứng trong câu nào cũng thay nhau được về ngữ pháp — chỉ ngữ
 * cảnh mới phân biệt.
 */
const DEMONSTRATIVE = /あそこ|[こそあど](?:の|れ|こ|ちら)/g;

function clash(a: string, b: string): boolean {
  if (a === b) return true;
  if (INTERCHANGEABLE.some((group) => group.includes(a) && group.includes(b))) return true;
  const plain = (text: string) => text.replace(DEMONSTRATIVE, '＊');
  return plain(a) !== a && plain(a) === plain(b);
}

/** Cùng ba chữ đầu: hai biến thể của một mẫu (ところを / ところで, ことにしている / ことにしてい). */
function sameStem(a: string, b: string): boolean {
  return a.length >= 3 && b.length >= 3 && a.slice(0, 3) === b.slice(0, 3);
}

/** Đáp án (phần khoét) của mọi câu ví dụ trong một mẫu. */
function answersOf(point: GrammarPoint): string[] {
  return point.usages.flatMap((usage) =>
    usage.examples.flatMap((example) => blankOut(example.japanese, point.structures)?.answer ?? []),
  );
}

/**
 * Lựa chọn nhiễu: phần mẫu khoét từ câu của các mẫu KHÁC trong cùng bài — chính những thứ
 * người học vừa đọc và dễ lẫn nhất. Ưu tiên độ dài gần với đáp án đúng, để không đoán
 * được bằng cách nhìn lựa chọn nào dài nhất.
 */
function distractors(answer: string, pool: readonly string[], shuffle: <T>(items: readonly T[]) => T[]): string[] {
  const unique = [...new Set(pool)].filter(
    (other) => !clash(other, answer) && !other.includes(answer) && !answer.includes(other),
  );
  const ranked = shuffle(unique).sort(
    (a, b) => Math.abs(a.length - answer.length) - Math.abs(b.length - answer.length),
  );
  const picked: string[] = [];
  for (const other of ranked) {
    // Hai lựa chọn nhiễu cùng gốc (ところを / ところに) là một mẫu chiếm hai chỗ — mỗi mẫu
    // khác của bài chỉ góp một lựa chọn.
    if (picked.some((p) => clash(p, other) || sameStem(p, other))) continue;
    picked.push(other);
    if (picked.length === CHOICE_COUNT - 1) break;
  }
  return picked;
}

/**
 * Tối đa `CHECK_SIZE` câu cho một mẫu. Câu nào không khoét được hoặc không có lựa chọn
 * nhiễu thì bỏ. `shuffle` truyền vào để script kiểm được mà không phụ thuộc ngẫu nhiên.
 */
export function grammarCheck(
  point: GrammarPoint,
  lessonPoints: readonly GrammarPoint[],
  shuffle: <T>(items: readonly T[]) => T[],
): GrammarCheckQuestion[] {
  const pool = lessonPoints.filter((other) => other.id !== point.id).flatMap(answersOf);
  const candidates = point.usages.flatMap((usage) =>
    usage.examples.flatMap((example) => {
      const blank = blankOut(example.japanese, point.structures);
      if (!blank || !blank.answer) return [];
      const others = distractors(blank.answer, pool, shuffle);
      if (others.length === 0) return [];
      return [{ example, ...blank, choices: shuffle([blank.answer, ...others]) }];
    }),
  );
  return shuffle(candidates).slice(0, CHECK_SIZE);
}
