/**
 * Tách một dòng công thức ngữ pháp ("Vます ＋ そうもない", "N1 から N2 にかけて") thành các
 * mảnh để tô màu: chỗ trống danh từ / động từ / tính từ mỗi loại một màu, phần chữ Nhật
 * của mẫu (thứ phải nhớ) đậm màu nhấn — cùng màu với phần được tô trong câu ví dụ — còn
 * lời chú thích tiếng Việt và dấu nối thì nhạt đi.
 *
 * Nhìn màu là thấy khung câu trước khi đọc chữ: "đỏ ＋ そうもない", "xanh から xanh にかけて".
 *
 * Chép từ minano_nihongo (core/japanese/grammar-structure.ts), thêm một điều cho cách viết
 * của Riki: tên thể dính liền sau ký hiệu chỗ trống (`Vます`, `Vている`, `Nの`, `V普通形`) là
 * MỘT chỗ trống — "động từ thể ます" — chứ không phải chữ của mẫu, nên tô chung một màu với
 * ký hiệu. Sách Minna viết cách ra (`V て ください`) nên bên kia không cần điều này.
 *
 * File thuần — không Angular — để `npm run verify:grammar-visual` soát được.
 */

export type StructureTokenKind = 'noun' | 'verb' | 'adj' | 'jp' | 'note' | 'sym' | 'space';

export interface StructureToken {
  text: string;
  kind: StructureTokenKind;
}

/**
 * Tên thể viết liền sau ký hiệu chỗ trống. Chỉ nhận khi sau nó KHÔNG còn hiragana:
 * `Vたらいいですよ` là chỗ trống V + mẫu たらいいですよ, không phải "V thể た" + らいい….
 */
export const SLOT_FORM = /^(?:N\d?|V\d?|A)(?:普通形|普|ている|ます|ない|て|た|る|い|な|の|ば)?(?![ぁ-ゟ])(?![A-Za-zÀ-ỹ0-9])/;

const RULES: readonly (readonly [RegExp, StructureTokenKind | 'slot'])[] = [
  // Chú thích trong ngoặc: "（nơi chốn）", "(thể thông thường)" — cả cụm là lời giải thích.
  // Ngoặc chứa chữ Nhật thì là một phần của mẫu: "そうに（も）ない", "（より）ほかない".
  [/^[（(][^）)ぁ-ゟ゠-ヿ一-鿿]*[）)]/, 'note'],
  [/^\[[^\]]*\]/, 'note'],
  // Ký hiệu chỗ trống (kèm tên thể dính liền), không dính chữ Latin phía sau: N, N1, V2,
  // Aい, Vます, Nの — "Nhóm", "Hỏi" thì không.
  [SLOT_FORM, 'slot'],
  [/^[ぁ-ゟ゠-ヿ一-鿿々「」『』。、？！（）()]+/, 'jp'],
  [/^[＋+→／/;；~～〜…—–=:：]+/, 'sym'],
  [/^[\s　]+/, 'space'],
];

const SLOT_KIND: Record<string, StructureTokenKind> = { N: 'noun', V: 'verb', A: 'adj' };

export function structureTokens(structure: string): StructureToken[] {
  const tokens: StructureToken[] = [];
  const push = (text: string, kind: StructureTokenKind) => {
    const last = tokens.at(-1);
    // Lời tiếng Việt chạy liền thành một mảnh, kể cả khoảng trắng giữa các chữ.
    if (last && last.kind === kind && (kind === 'note' || kind === 'space')) last.text += text;
    else tokens.push({ text, kind });
  };

  let rest = structure;
  let prevLatin = false;
  while (rest) {
    let matched = false;
    for (const [rule, kind] of RULES) {
      const m = rule.exec(rest);
      if (!m) continue;
      // Ký hiệu chỗ trống phải đứng riêng: "Nhóm" bắt đầu bằng N nhưng là chữ.
      if (kind === 'slot' && prevLatin) continue;
      const text = m[0];
      push(text, kind === 'slot' ? SLOT_KIND[text[0]] : kind);
      rest = rest.slice(text.length);
      prevLatin = false;
      matched = true;
      break;
    }
    if (!matched) {
      const ch = rest[0];
      push(ch, 'note');
      prevLatin = /[A-Za-zÀ-ỹ0-9]/.test(ch);
      rest = rest.slice(1);
    }
  }
  // Khoảng trắng nằm giữa hai mảnh chú thích là một phần của câu chú thích: gộp lại để
  // "số lượng" là một mảnh, không phải ba.
  const merged: StructureToken[] = [];
  tokens.forEach((token, i) => {
    const between = token.kind === 'space' && tokens[i - 1]?.kind === 'note' && tokens[i + 1]?.kind === 'note';
    const kind = between ? 'note' : token.kind;
    const last = merged.at(-1);
    if (last && kind === 'note' && last.kind === 'note') last.text += token.text;
    else merged.push({ text: token.text, kind });
  });
  return merged;
}

/** Công thức có ít nhất một chỗ trống tô màu — dùng để biết có cần hiện chú giải màu không. */
export function hasSlots(structures: readonly string[]): boolean {
  return structures.some((s) => structureTokens(s).some((t) => t.kind === 'noun' || t.kind === 'verb' || t.kind === 'adj'));
}
