/**
 * Tìm MẪU NGỮ PHÁP trong câu ví dụ của bài ngữ pháp, để tô nó lên và để khoét nó làm câu
 * "Kiểm tra nhanh".
 *
 * Bài ngữ pháp không ghi riêng "phần nào của câu là mẫu" — chỉ có dòng công thức
 * ("Vます ＋ そうもない", "N1 から N2 にかけて"). Phần chữ Nhật của công thức (そうもない,
 * から, にかけて) chính là thứ cần nhìn thấy trong câu; ký hiệu chỗ trống (N, V, A…), tên
 * thể dính sau nó (Vます, Nの) và lời tiếng Việt thì không.
 *
 * Chép từ minano_nihongo (core/japanese/grammar-marks.ts), sửa cho dữ liệu của Riki:
 *  - câu ví dụ là chữ thường (cách đọc nằm ở dòng riêng), không có cú pháp furigana
 *    `{漢字|かな}` — nên tìm thẳng trên câu;
 *  - tên thể dính liền sau chỗ trống (`Vている ＋ ところを`) bị bỏ như ký hiệu chỗ trống;
 *  - "ところを・へ・に・で" là bốn cách nói chung một gốc: sinh đủ ところを / ところへ /
 *    ところに / ところで. Bên Minna không có cách viết này.
 *
 * File thuần — không Angular — để `npm run verify:grammar-visual` soát được.
 */

/** Một khúc liền của câu, [start, end). */
export interface MarkRange {
  start: number;
  end: number;
}

const JAPANESE = /[ぁ-ゟ゠-ヿ一-鿿々]/;
const JAPANESE_RUN = /[ぁ-ゟ゠-ヾ一-鿿々]+/g;
const SPACES = /[\s　]/;

/**
 * Ký hiệu chỗ trống kèm tên thể dính liền: "Aい", "Vます", "Vている", "Nの", "V普通形". Cùng
 * quy tắc với `SLOT_FORM` của grammar-structure.ts — tên thể chỉ tính khi sau nó không còn
 * hiragana (`Vたらいいですよ` giữ nguyên たらいいですよ).
 */
const SLOT_WITH_FORM =
  /(?<![A-Za-zÀ-ỹ])(?:N\d?|V\d?|A)(?:普通形|普|ている|ます|ない|て|た|る|い|な|の|ば)(?![ぁ-ゟ])(?![A-Za-zÀ-ỹ0-9])/g;

/**
 * Trợ từ một chữ. Một chữ kana thì câu nào cũng có, nên chỉ nhận khi nó đứng ngay trước
 * khoảng trắng hoặc dấu câu — chỗ trợ từ đứng cuối một vế.
 */
const AFTER_PARTICLE = /^[\s　、。？！?!」』）\n]|^$/;

/** Động từ viết bằng kana ở thể ます: きます, あげました. */
const KANA_VERB = /^[ぁ-ゟ]+(ます|ません|ました|ましょう)$/;

/** Mẫu mà chữ Nhật của nó chỉ là đuôi lịch sự chung — tô lên thì câu nào cũng sáng, không nói lên gì. */
const GENERIC = new Set(['です', 'ます', 'ですか', 'ますか']);

/**
 * "ところを・へ・に・で" → ところを, ところへ, ところに, ところで: các vế sau dấu ・ ngắn (một hai
 * chữ) là phần đuôi thay cho đuôi của vế đầu. Vế dài thì là cách nói riêng, giữ nguyên.
 */
function expandAlternatives(piece: string): string[] {
  const alts = piece.split('・').filter(Boolean);
  if (alts.length < 2) return [piece];
  const [first, ...rest] = alts;
  if (!rest.every((alt) => alt.length <= 2) || first.length <= 2) return alts;
  const tail = rest[0].length;
  const stem = first.slice(0, first.length - tail);
  return [first, ...rest.map((alt) => stem + alt)];
}

/**
 * Các đoạn chữ Nhật của công thức, dài trước ngắn sau.
 *
 * "Vます ＋ そうに（も）ない" → ["そうにもない", "そうにない", "そうに", "ない"…]: đoạn ghép đứng
 * trước, từng mảnh đứng sau làm dự phòng. Phần trong ngoặc mà có chữ Nhật ("（も）",
 * "（より）") là chữ tuỳ chọn của mẫu: sinh cả hai cách, có và không có nó. Ngoặc chỉ có lời
 * tiếng Việt ("(thể thông thường)") thì bỏ.
 */
export function structureCores(structures: readonly string[]): string[] {
  const cores = new Set<string>();
  const kanaStems = new Set<string>();
  for (const structure of structures) {
    const variants = new Set<string>();
    // Chữ tuỳ chọn trong ngoặc: một bản có, một bản không.
    variants.add(structure.replace(/[（(]([ぁ-ゟ゠-ヿ一-鿿]+)[）)]/g, '$1'));
    variants.add(structure.replace(/[（(][ぁ-ゟ゠-ヿ一-鿿]+[）)]/g, ''));
    for (const variant of variants) {
      const clean = variant
        .replace(/[（(][^）)]*[）)]/g, ' ')
        .replace(SLOT_WITH_FORM, ' ')
        .replace(/～|〜/g, ' ');
      // Mỗi vế tách bởi ／ + → là một cách nói riêng.
      for (const side of clean.split(/[／/＋+→、。？！?!]/)) {
        const pieces = [...side.matchAll(/[ぁ-ゟ゠-ヾ一-鿿々]+(?:[\s　]+[ぁ-ゟ゠-ヾ一-鿿々]+)*/g)].map((m) => m[0]);
        for (const piece of pieces) {
          const whole = piece.replace(/[\s　]+/g, '');
          const words = piece.match(JAPANESE_RUN) ?? [];
          for (const core of [...expandAlternatives(whole), ...words.flatMap(expandAlternatives)]) {
            if (!core || core.includes('・')) continue;
            cores.add(core);
            // Công thức ghi thể ます, câu ví dụ hay ở quá khứ / nghi vấn. Gốc phải còn từ hai
            // chữ, kẻo "ます" → "".
            const stem = core.replace(/(ます|ません|ました|ましょう)$/, '');
            if (stem !== core && stem.length >= 2) {
              cores.add(stem);
              if (/^[ぁ-ゟ]+$/.test(stem)) kanaStems.add(stem);
            }
            // Riki ghi mẫu ở thể từ điển, câu ví dụ thì đã chia: 始める → 始めた, ことにしている
            // → ことにしています, だらけだ → だらけになった. Thêm phần gốc (bỏ đuôi động từ / だ)
            // làm dự phòng; nó ngắn hơn nên chỉ được dùng khi dạng đủ không có trong câu.
            // Gốc một chữ kana ("がる" → "が") thì bỏ: câu nào cũng có.
            const root = core.replace(/[うくぐすつぬぶむるだ]$/, '');
            if (root !== core && (root.length >= 2 || /[一-鿿]/.test(root))) {
              cores.add(root);
              // Gốc của だ (だらけだ → だらけ) không phải động từ: 泥だらけ là đúng chỗ của nó.
              if (/^[ぁ-ゟ]+$/.test(root) && !core.endsWith('だ')) kanaStems.add(root);
            }
          }
        }
      }
    }
  }
  const list = [...cores].sort((a, b) => b.length - a.length);
  STEMS.set(list, kanaStems);
  return list;
}

/** Gốc động từ kana mà `structureCores` cắt ra cho từng danh sách (なり, あげ). */
const STEMS = new WeakMap<readonly string[], ReadonlySet<string>>();

function isKanaVerb(core: string, cores: readonly string[]): boolean {
  return KANA_VERB.test(core) || (STEMS.get(cores)?.has(core) ?? false);
}

/**
 * Các khúc của câu là mẫu ngữ pháp.
 *
 * Tìm trên chữ đã bỏ khoảng trắng (công thức viết "から N2 にかけて", câu viết liền), rồi quy
 * vị trí về câu gốc. Mỗi đoạn lấy chỗ xuất hiện ĐẦU TIÊN, không chồng lên khúc đã chọn;
 * đoạn dài xét trước nên "そうにない" thắng "ない". Đoạn một chữ kana chỉ nhận ở chỗ trợ từ.
 * Đoạn chung chung (です, ます) chỉ tô khi công thức không có gì khác để tô.
 */
export function markRanges(text: string, cores: readonly string[]): MarkRange[] {
  // compact[i] là chữ thứ i bỏ khoảng trắng; at[i] là vị trí của nó trong câu gốc.
  let compact = '';
  const at: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (SPACES.test(text[i])) continue;
    compact += text[i];
    at.push(i);
  }

  const specific = cores.filter((core) => !GENERIC.has(core));
  const ranges: MarkRange[] = [];
  const overlaps = (start: number, end: number) => ranges.some((r) => start < r.end && end > r.start);

  const take = (list: readonly string[]) => {
    for (const core of list) {
      if (!JAPANESE.test(core)) continue;
      let from = 0;
      while (from <= compact.length - core.length) {
        const found = compact.indexOf(core, from);
        if (found < 0) break;
        from = found + 1;
        const start = at[found];
        const end = at[found + core.length - 1] + 1;
        if (overlaps(start, end)) continue;
        if (core.length === 1 && !/[一-鿿]/.test(core) && !AFTER_PARTICLE.test(text.slice(end, end + 1))) continue;
        // Động từ công thức viết bằng kana mà đứng sát sau chữ Hán là đuôi của một động từ
        // khác: "きます" trong 「行きます」 không phải 来ます.
        if (isKanaVerb(core, cores) && start > 0 && /[一-鿿々]/.test(text[start - 1])) continue;
        ranges.push({ start, end });
        break;
      }
    }
  };

  take(specific);
  if (ranges.length === 0) take(cores.filter((core) => GENERIC.has(core)));
  return ranges.sort((a, b) => a.start - b.start);
}

/** Khúc mẫu ngữ pháp của một câu. */
export function grammarMarks(text: string, structures: readonly string[]): MarkRange[] {
  return markRanges(text, structureCores(structures));
}

/** Câu cắt thành các mảnh tô / không tô, để template vẽ <mark> quanh phần mẫu. */
export function markedParts(text: string, structures: readonly string[]): { text: string; hit: boolean }[] {
  const ranges = grammarMarks(text, structures);
  const parts: { text: string; hit: boolean }[] = [];
  let at = 0;
  for (const { start, end } of ranges) {
    if (start > at) parts.push({ text: text.slice(at, start), hit: false });
    parts.push({ text: text.slice(start, end), hit: true });
    at = end;
  }
  if (at < text.length) parts.push({ text: text.slice(at), hit: false });
  return parts;
}

/** Chỗ trống của câu "Kiểm tra nhanh". */
export const BLANK = '（　　）';

/**
 * Câu ví dụ đã khoét khúc mẫu DÀI NHẤT thành（　　）, cho câu "Kiểm tra nhanh".
 *
 * Trả về câu có chỗ trống, câu chia ba mảnh quanh đáp án (để tô đáp án sau khi trả lời) và
 * chữ của khúc khoét. null khi câu không có khúc nào.
 */
export function blankOut(
  text: string,
  structures: readonly string[],
): { prompt: string; before: string; after: string; answer: string } | null {
  const ranges = grammarMarks(text, structures);
  if (ranges.length === 0) return null;
  const target = ranges.reduce((best, r) => (r.end - r.start > best.end - best.start ? r : best));
  const before = text.slice(0, target.start);
  const after = text.slice(target.end);
  return {
    prompt: `${before}${BLANK}${after}`,
    before,
    after,
    answer: text.slice(target.start, target.end).replace(/[\s　]+/g, ' ').trim(),
  };
}
