import {
  GrammarPoint,
  KanjiEntry,
  KanjiWord,
  QuizQuestion,
  SkillId,
  Unit,
  VocabExample,
  VocabWord,
} from '../models/content.model';
import type { MessageKey } from '../i18n/messages';
import {
  CHOICE_COUNT,
  PracticeConfig,
  PracticeDirection,
  PracticeExample,
  PracticeQuestion,
  StudyEntry,
} from '../models/practice.model';
import { splitAlternatives, withoutAnnotations } from '../utils/answer-check';
import { pickRandom, shuffle } from '../utils/random';
import { readingOfForm } from '../utils/text';

/**
 * Dựng danh sách câu hỏi cho một phiên luyện tập.
 *
 * Hai nguồn câu hỏi, khác nhau về bản chất:
 *
 *  - Từ vựng / Kanji / Ngữ pháp: câu hỏi được SINH RA từ bảng dữ liệu. Đáp án là
 *    một ô trong bảng, còn ba lựa chọn nhiễu lấy từ các mục khác cùng bài — nhiễu
 *    lấy trong bài chứ không lấy toàn khoá là có chủ ý: nhiễu quá xa thì loại trừ
 *    được mà không cần nhớ từ.
 *
 *  - Đọc / Nghe / Kiểm tra nhập môn: câu hỏi đã VIẾT SẴN trong nội dung, kèm bốn
 *    lựa chọn của đề. Ở đây chỉ chuyển sang cùng một kiểu dữ liệu để hai màn hình
 *    luyện tập và kết quả dùng chung được.
 */

/** Lấy tối đa `CHOICE_COUNT - 1` mồi nhiễu khác đáp án, rồi trộn cùng đáp án. */
function buildChoices(answer: string, pool: readonly string[]): string[] {
  const others = [...new Set(pool.filter((value) => value && value !== answer))];
  return shuffle([answer, ...pickRandom(others, CHOICE_COUNT - 1)]);
}

// ── Từ vựng ────────────────────────────────────────────────────────────────

/** Ô nào làm câu hỏi, ô nào làm đáp án, theo chiều đang chọn. */
function vocabFields(direction: PracticeDirection): {
  prompt: keyof VocabWord;
  answer: keyof VocabWord;
} {
  switch (direction) {
    case 'vi-jp':
      return { prompt: 'vietnamese', answer: 'japanese' };
    case 'jp-han':
      return { prompt: 'japanese', answer: 'hanViet' };
    case 'han-jp':
      return { prompt: 'hanViet', answer: 'japanese' };
    case 'jp-reading':
      return { prompt: 'japanese', answer: 'reading' };
    case 'jp-vi':
    default:
      return { prompt: 'japanese', answer: 'vietnamese' };
  }
}

/**
 * Mặt chữ kèm trợ từ, đúng như sách in: "(が)倒れる".
 *
 * Chỉ dùng khi từ đứng ở vị trí CÂU HỎI — trợ từ cho biết tự hay tha động từ, là một
 * phần của cách sách dạy từ đó. Ở vị trí đáp án thì không: gõ "倒れる" là đã nhớ đúng
 * từ, bắt gõ thêm "(が)" là đang chấm cách trình bày.
 */
function withParticle(word: VocabWord): string {
  return word.particle ? `(${word.particle})${word.japanese}` : word.japanese;
}

/** Ô này viết bằng chữ Nhật (font tiếng Nhật, chấm giữ nguyên dấu) hay tiếng Việt. */
function isJapaneseField(field: keyof VocabWord): boolean {
  return field !== 'vietnamese' && field !== 'hanViet';
}

/**
 * Dòng gợi ý dưới câu dẫn, tuỳ chiều hỏi.
 *
 *  - Nhật → Việt: âm Hán Việt, như trước.
 *  - Hán Việt → Nhật: NGHĨA. Một âm Hán Việt ứng với nhiều chữ — ĐẢO là cả 倒れる lẫn
 *    倒す, TỰ là 寺 mà cũng là 飼う — nên chỉ có âm thì câu hỏi có nhiều đáp án đúng.
 *    Nghĩa chỉ ra đúng từ nào, còn việc nhớ mặt chữ thì vẫn nguyên.
 *  - Các chiều còn lại: không gợi ý. Âm Hán Việt là câu hỏi hay đáp án thì không đưa
 *    nó ra làm gợi ý; Nhật → Hán Việt mà kèm nghĩa thì đoán âm từ nghĩa được.
 */
function vocabHint(word: VocabWord, direction: PracticeDirection): string {
  if (direction === 'jp-vi') return word.hanViet;
  if (direction === 'han-jp') return word.vietnamese;
  return '';
}

/**
 * Chiều này có kèm câu ví dụ để điền (`followUps`) không: chỉ khi mặt chữ Nhật là ĐÁP ÁN.
 *
 * Ở Nhật → Việt / Hán Việt / Cách đọc, từ cần điền đang in to ở đầu thẻ, nên câu điền
 * chỉ là chép lại chữ ngay phía trên. Ở Việt → Nhật và Hán Việt → Nhật thì người học
 * vừa phải tự nhớ ra mặt chữ, và câu ví dụ bắt đặt nó vào ngữ cảnh — với động từ còn
 * phải chia cho hợp câu.
 */
export function pairsWithExample(direction: PracticeDirection): boolean {
  return direction === 'vi-jp' || direction === 'han-jp';
}

/** Câu ví dụ của một từ, kèm đúng những chữ cần tô trong TỪNG câu. */
function vocabExamples(word: VocabWord): PracticeExample[] {
  return word.examples.map((example) => ({
    id: example.id,
    japanese: example.japanese,
    vietnamese: example.vietnamese,
    reading: example.reading,
    grammar: example.grammar,
    highlights: example.targets,
  }));
}

/**
 * Hỏi về từ; ở chiều đáp án là mặt chữ Nhật thì kèm NGAY TRÊN CÙNG THẺ một câu ví dụ
 * của chính từ đó để điền (xem `pairsWithExample`).
 *
 * Vì sao phải có câu ví dụ: viết đúng 倒れる từ nghĩa "Đổ" chưa có nghĩa là dùng được
 * nó. Câu ví dụ bắt người học đưa từ vừa nhớ vào ngữ cảnh — với động từ còn phải chia
 * cho hợp câu — mà đề 文字語彙 của kỳ thi hỏi đúng theo kiểu đó.
 *
 * Câu ví dụ nằm TRONG câu hỏi về từ (`followUps`) chứ không đứng thành câu kế tiếp: màn
 * luyện tập hiện nó ngay dưới phần vừa chấm, không phải bấm "Câu tiếp theo" giữa chừng.
 * Chọn ngẫu nhiên mỗi phiên, để lần luyện sau gặp một ngữ cảnh khác. Từ không có câu
 * nào khoét được (vài danh từ sách không cho ví dụ) thì chỉ hỏi về từ.
 */
function fromVocabulary(
  words: readonly VocabWord[],
  direction: PracticeDirection,
  withChoices: boolean,
): PracticeQuestion[] {
  const { prompt, answer } = vocabFields(direction);
  // Từ thiếu đúng ô đang hỏi thì bỏ qua, không hỏi một câu có đáp án rỗng.
  const usable = words.filter((word) => word[prompt] && word[answer]);
  // Mồi nhiễu bỏ những từ có CÙNG câu dẫn với từ đang hỏi: hỏi ĐẢO mà lựa chọn có cả
  // 倒れる lẫn 倒す thì bấm cái nào cũng đúng, chỉ một cái được chấm đúng.
  const poolFor = (word: VocabWord) =>
    usable
      .filter((other) => String(other[prompt]) !== String(word[prompt]))
      .map((other) => String(other[answer]));
  // Lấy trong đúng các từ đang luyện (đã lọc theo cụm), để mồi nhiễu của câu ví dụ
  // cũng nằm trong cụm như mồi nhiễu của câu hỏi về từ.
  const sentences = pairsWithExample(direction) ? sentenceItems(words) : [];

  return usable.map((word) => {
    const correct = String(word[answer]);
    const [follow] = pickRandom(
      sentences.filter((item) => item.word.id === word.id),
      1,
    );

    return {
      id: `${word.id}:${direction}`,
      noteId: word.id,
      skill: 'vocabulary' as SkillId,
      prompt: prompt === 'japanese' ? withParticle(word) : String(word[prompt]),
      promptIsJapanese: isJapaneseField(prompt),
      promptHighlights: [],
      promptReading: '',
      stepKey: null,
      hint: vocabHint(word, direction),
      hintIsJapanese: false,
      answer: correct,
      answerIsJapanese: isJapaneseField(answer),
      // Gõ "sự cố" khớp "SỰ CỐ", còn "su co" thì không.
      answerIsHanViet: answer === 'hanViet',
      acceptedAnswers: [correct],
      isSentence: false,
      selfGradable: false,
      choices: withChoices ? buildChoices(correct, poolFor(word)) : [],
      choiceNotes: [],
      explanation: '',
      passage: [],
      examples: vocabExamples(word),
      // Cách đọc là đáp án rồi thì không lặp lại nó thành một dòng "Cách đọc" nữa.
      reading: answer === 'reading' ? '' : word.reading,
      notes: word.notes,
      entry: entryOfWord(word),
      followUps: follow ? [sentenceQuestion(follow, sentences, withChoices, true)] : [],
    };
  });
}

// ── Từ vựng: điền từ vào câu ví dụ ─────────────────────────────────────────

/** Chỗ trống thay cho từ bị khoét khỏi câu. Ngoặc toàn chiều như đề thi thật. */
const BLANK = '（　　）';

/** Một câu ví dụ khoét được, kèm từ của nó và chữ sẽ bị khoét. */
interface SentenceItem {
  word: VocabWord;
  example: VocabExample;
  blank: string;
}

/**
 * Chữ sẽ khoét khỏi câu. Rỗng nghĩa là câu này không khoét được.
 *
 * Chỉ nhận câu có đúng MỘT chỗ đánh dấu. Câu tô hai chỗ (やる気が起きない・起こらない)
 * mà khoét một thì chỗ kia đọc lộ đáp án, khoét cả hai thì thành câu hỏi hai đáp án.
 * Câu không có chỗ nào (viết khác dạng từ điển: "引越し" cho từ "引っ越し") mà khoét
 * theo kiểu đoán thì ra câu hỏi mà đáp án đúng cũng không khớp chỗ trống.
 */
function blankOf(example: VocabExample): string {
  return example.targets.length === 1 ? example.targets[0] : '';
}

/** Mọi câu ví dụ khoét được của các từ đang luyện. */
function sentenceItems(words: readonly VocabWord[]): SentenceItem[] {
  return words.flatMap((word) =>
    word.examples
      .map((example) => ({ word, example, blank: blankOf(example) }))
      .filter((item) => item.blank.length > 0),
  );
}

/**
 * Đoán dạng chia qua đuôi chữ: て, た, たり, ない, たい, ý chí, từ điển, rồi ba đuôi của
 * tính từ: な, に, い. Chuỗi rỗng là không thuộc dạng nào — danh từ rơi hết vào đó, và
 * vẫn làm nhiễu cho nhau như cũ.
 *
 * Đuôi tính từ cần tách vì cùng lý do với động từ: chỗ trống trước 暮らす chỉ nhận đuôi
 * に, nên mồi nhiễu 健康な・悔しい loại được ngay mà không cần biết nghĩa. Ba đuôi này xét
 * SAU ない/たい, nếu không 積極的ではない rơi nhầm vào nhóm đuôi い.
 *
 * Chỉ dùng để XẾP mồi nhiễu nên đoán theo đuôi là đủ. Đoán trượt thì câu hỏi dễ đi
 * một chút chứ không sai, nên không đáng dựng cả bộ chia động từ theo nhóm.
 */
function inflectionOf(form: string): string {
  if (/[ただ]り$/.test(form)) return 'tari';
  if (/[てで]$/.test(form)) return 'te';
  if (/[ただ]$/.test(form)) return 'ta';
  if (/ない$/.test(form)) return 'nai';
  if (/たい$/.test(form)) return 'tai';
  if (/[おこごそぞとどのぼぽもよろ]う$/.test(form)) return 'volitional';
  if (/[うくぐすつぬぶむる]$/.test(form)) return 'dictionary';
  if (/な$/.test(form)) return 'na';
  if (/に$/.test(form)) return 'ni';
  if (/い$/.test(form)) return 'i';
  return '';
}

/**
 * Lựa chọn cho câu điền từ: ưu tiên mồi nhiễu CÙNG DẠNG CHIA với đáp án.
 *
 * Chỗ trống trước しまった chỉ nhận thể て. Nếu ba mồi nhiễu là 抱く・起きた・渇いた thì
 * biết ngữ pháp là loại được hết mà không cần nhớ từ nào nghĩa là gì. Mồi nhiễu cùng
 * đuôi て (殴って・倒して・起こして) thì chỉ còn cách hiểu nghĩa — đúng thứ đang luyện.
 * Không đủ mồi cùng dạng thì lấy thêm từ phần còn lại, chứ không hỏi ít lựa chọn hơn.
 */
function buildBlankChoices(answer: string, pool: readonly string[]): string[] {
  const others = [...new Set(pool.filter((value) => value && value !== answer))];
  const form = inflectionOf(answer);
  const sameForm = others.filter((value) => inflectionOf(value) === form);
  const otherForms = others.filter((value) => inflectionOf(value) !== form);

  const picked = pickRandom(sameForm, CHOICE_COUNT - 1);
  const filler = pickRandom(otherForms, CHOICE_COUNT - 1 - picked.length);
  return shuffle([answer, ...picked, ...filler]);
}

/**
 * Cách đọc của chữ bị khoét, để gõ kana thay cho kanji vẫn tính đúng. Thử lần lượt
 * từng mặt chữ của từ: mục 起きる/起こる có hai, và câu mang dạng của một trong hai.
 */
function readingOfBlank(blank: string, word: VocabWord): string {
  const readings = splitAlternatives(word.reading);
  for (const [index, spelling] of splitAlternatives(word.japanese).entries()) {
    const reading = readingOfForm(blank, spelling, readings[index] ?? '');
    if (reading) return reading;
  }
  return '';
}

/**
 * Câu hỏi trên CÂU VÍ DỤ: khoét từ cần học ra khỏi câu rồi bắt điền lại.
 *
 * Chữ bị khoét là DẠNG của từ trong câu chứ không phải dạng từ điển: với động từ,
 * đáp án của のどが（　　）。là 渇いた — đề 文字語彙 của kỳ thi cũng in lựa chọn ở
 * đúng dạng chia hợp với câu. Với danh từ, hai thứ đó trùng nhau.
 *
 * `asFollowUp` = câu này đi kèm câu hỏi về chính từ đó, trên cùng thẻ. Khi đó nó không
 * mang danh sách câu ví dụ: thẻ hiện danh sách đúng một lần, lúc chấm xong cả hai phần.
 */
function sentenceQuestion(
  item: SentenceItem,
  all: readonly SentenceItem[],
  withChoices: boolean,
  asFollowUp: boolean,
): PracticeQuestion {
  const { word, example, blank } = item;
  // Mồi nhiễu lấy từ câu của TỪ KHÁC. Dạng khác của chính từ này (倒れた làm nhiễu
  // cho 倒れて) thì câu hỏi thành bài chia động từ, không còn là bài từ vựng.
  const pool = all.filter((other) => other.word.id !== word.id).map((other) => other.blank);
  const reading = readingOfBlank(blank, word);

  return {
    // Có cả id của từ: hai từ dùng chung một câu ví dụ (成功 và 失敗 cùng câu
    // 失敗は成功の元) thì vẫn là hai câu hỏi khác nhau.
    id: `${word.id}:${example.id}:blank`,
    // Ghi chú là của TỪ cần điền, cùng ghi chú với câu hỏi về từ đó.
    noteId: word.id,
    skill: 'vocabulary',
    prompt: example.japanese.split(blank).join(BLANK),
    promptIsJapanese: true,
    promptHighlights: [],
    // Không có nút hiện cách đọc cả câu: cách đọc đó đọc thẳng ra từ cần điền.
    promptReading: '',
    // Gợi ý là NGHĨA của từ cần điền: không có nó thì nhiều câu điền từ nào cũng
    // xuôi, nhất là khi bốn lựa chọn đều cùng loại từ.
    stepKey: null,
    hint: word.vietnamese,
    hintIsJapanese: false,
    answer: blank,
    answerIsJapanese: true,
    answerIsHanViet: false,
    // Gõ cách đọc cũng tính đúng: người học nhớ từ mà chưa gõ được kanji thì vẫn là
    // nhớ từ.
    acceptedAnswers: reading ? [blank, reading] : [blank],
    isSentence: false,
    selfGradable: false,
    choices: withChoices ? buildBlankChoices(blank, pool) : [],
    choiceNotes: [],
    explanation: '',
    passage: [],
    examples: asFollowUp ? [] : vocabExamples(word),
    // Cách đọc của ĐÚNG DẠNG trong câu (渇いた → かわいた), không phải của dạng từ điển:
    // đây là chỗ duy nhất cho biết từ vừa điền đọc thế nào khi đã chia.
    reading,
    // Đi kèm câu hỏi về từ thì phần trên đã in ghi chú rồi, không in lại lần hai.
    notes: asFollowUp ? [] : word.notes,
    entry: asFollowUp ? undefined : entryOfWord(word),
    followUps: [],
  };
}

/** Tóm tắt một từ vựng (xem `StudyEntry`). */
function entryOfWord(word: VocabWord): StudyEntry {
  return {
    japanese: word.japanese,
    reading: word.reading,
    hanViet: word.hanViet,
    meaning: word.vietnamese,
  };
}

/** Tóm tắt một chữ Hán: âm On・Kun là "cách đọc" của chữ. */
function entryOfKanji(entry: KanjiEntry): StudyEntry {
  return {
    japanese: entry.character,
    reading: [...entry.onyomi, ...entry.kunyomi].join('・'),
    hanViet: entry.hanViet,
    meaning: entry.meaning,
  };
}

/**
 * Chiều "Điền từ vào câu": chỉ có câu ví dụ, mỗi câu một thẻ riêng.
 *
 * Một từ có mấy câu thì ra mấy câu hỏi: cùng một từ nhưng mỗi câu một ngữ cảnh, đó
 * chính là thứ cần luyện.
 */
function fromVocabularySentences(
  words: readonly VocabWord[],
  withChoices: boolean,
): PracticeQuestion[] {
  const items = sentenceItems(words);
  return items.map((item) => sentenceQuestion(item, items, withChoices, false));
}

// ── Từ vựng: dịch câu ví dụ ────────────────────────────────────────────────

/** Câu ví dụ đem ra dịch được: phải có đủ cả câu tiếng Nhật lẫn bản dịch. */
function translatableExamples(word: VocabWord): VocabExample[] {
  return word.examples.filter((example) => example.japanese && example.vietnamese);
}

/**
 * Chiều "Dịch câu": mỗi câu ví dụ một thẻ, dịch cả câu sang thứ tiếng kia — chép theo
 * khu Luyện dịch của minano_nihongo (`translation-questions.ts`).
 *
 * Gõ đáp án thì chấm theo câu mẫu, bỏ qua dấu câu và phần chú thích sách in kèm; chưa
 * khớp thì người học được tự xác nhận câu của mình (`selfGradable`). Trắc nghiệm thì
 * chọn bản dịch đúng trong bốn câu, ba câu nhiễu là bản dịch của câu khác cùng cụm —
 * như chiều Nhật ↔ Việt của phần Ngữ pháp.
 */
function fromVocabularyTranslations(
  words: readonly VocabWord[],
  direction: PracticeDirection,
  withChoices: boolean,
): PracticeQuestion[] {
  const toJapanese = direction === 'translate-vi-jp';
  const items = words.flatMap((word) =>
    translatableExamples(word).map((example) => ({ word, example })),
  );
  // Trắc nghiệm thì bỏ lời chú của sách khỏi đáp án và mồi nhiễu: chú thích "(≒ 語調 =
  // giọng điệu)" nhắc lại đúng chữ Nhật trong câu dẫn, nhìn là chọn được. Gõ đáp án thì
  // giữ nguyên, vì lúc đó đáp án chỉ hiện ra để đọc lại — lời chú là phần đáng đọc.
  const answerOf = (example: VocabExample) => {
    const text = toJapanese ? example.japanese : example.vietnamese;
    return withChoices ? withoutAnnotations(text) : text;
  };
  const pool = items.map(({ example }) => answerOf(example));

  return items.map(({ word, example }): PracticeQuestion => {
    const correct = answerOf(example);
    return {
      id: `${word.id}:${example.id}:${direction}`,
      // Câu dịch thì ghi chú là của CÂU: id câu ví dụ sinh từ chính câu đó, nên hai từ
      // dùng chung một câu thì cũng dùng chung một ghi chú.
      noteId: example.id,
      skill: 'vocabulary',
      prompt: toJapanese ? example.vietnamese : example.japanese,
      promptIsJapanese: !toJapanese,
      // Từ đang học tô trong câu tiếng Nhật, như chữ in đỏ của giáo trình.
      promptHighlights: toJapanese ? [] : example.targets,
      promptReading: toJapanese ? '' : example.reading,
      // Dịch sang tiếng Nhật thì gợi ý TỪ phải dùng: câu nằm trong bài từ vựng để luyện
      // đúng từ đó, mà một ý tiếng Việt thường nói được bằng vài từ khác nhau.
      stepKey: null,
      hint: toJapanese ? withParticle(word) : '',
      hintIsJapanese: toJapanese,
      answer: correct,
      answerIsJapanese: toJapanese,
      answerIsHanViet: false,
      // Gõ toàn kana cũng tính đúng, như câu điền từ.
      acceptedAnswers: toJapanese && example.reading ? [correct, example.reading] : [correct],
      isSentence: true,
      selfGradable: !withChoices,
      choices: withChoices ? buildChoices(correct, pool) : [],
      choiceNotes: [],
      explanation: '',
      passage: [],
      examples: [],
      // Cách đọc của câu tiếng Nhật vừa viết ra. Chiều ngược lại thì cách đọc thuộc về
      // câu dẫn, đã có nút riêng (`promptReading`).
      reading: toJapanese ? example.reading : '',
      // Mẫu ngữ pháp của câu: tài liệu 文字語彙 chỉ dạy từ, nên câu ví dụ hay dùng mẫu
      // người học chưa gặp — dịch sai vì mẫu đó thì phải biết là mẫu đó.
      notes: example.grammar ? [{ label: '文法', text: example.grammar }] : [],
      followUps: [],
    };
  });
}

// ── Kanji ──────────────────────────────────────────────────────────────────

/** Mọi cách đọc của một chữ, gộp On và Kun. */
function readingsOf(entry: KanjiEntry): string[] {
  return [...entry.onyomi, ...entry.kunyomi].filter((value) => value.length > 0);
}

/**
 * Phần "tiếng Việt" của một chữ ở hai chiều Nhật ↔ Việt: nghĩa, hoặc âm Hán Việt khi
 * nguồn không ghi nghĩa.
 *
 * Thẻ kanji của BTVN chỉ có âm Hán Việt (任 = NHIỆM) chứ không có nghĩa riêng của chữ.
 * Chỉ nhận `meaning` thì hai chiều đó vẫn hiện trong khung thiết lập mà bấm vào ra 0 câu.
 * Với người Việt, nhớ 任 là NHIỆM cũng chính là nhớ nghĩa của chữ.
 */
function meaningOf(entry: KanjiEntry): string {
  return entry.meaning || entry.hanViet;
}

function fromKanji(
  entries: readonly KanjiEntry[],
  direction: PracticeDirection,
  withChoices: boolean,
): PracticeQuestion[] {
  const usable = entries.filter((entry) => {
    if (direction === 'jp-reading') return readingsOf(entry).length > 0;
    return meaningOf(entry).length > 0;
  });

  const pool = usable.map((entry) =>
    direction === 'jp-reading' ? readingsOf(entry)[0] : meaningOf(entry),
  );

  return usable.map((entry) => {
    const readings = readingsOf(entry);
    const isReadingQuestion = direction === 'jp-reading';
    const askForCharacter = direction === 'vi-jp';
    const correct = isReadingQuestion ? readings[0] : askForCharacter ? entry.character : meaningOf(entry);
    // Đáp án đã là âm Hán Việt thì không được đưa chính nó ra làm gợi ý.
    const hanVietIsAnswer = !entry.meaning && !isReadingQuestion;

    return {
      id: `${entry.id}:${direction}`,
      noteId: entry.id,
      skill: 'kanji' as SkillId,
      prompt: askForCharacter ? meaningOf(entry) : entry.character,
      promptIsJapanese: !askForCharacter,
      promptHighlights: [],
      promptReading: '',
      stepKey: null,
      hint: askForCharacter || hanVietIsAnswer ? '' : entry.hanViet,
      hintIsJapanese: false,
      answer: correct,
      answerIsJapanese: isReadingQuestion || askForCharacter,
      // Thẻ kanji không ghi nghĩa thì đáp án Nhật → Việt chính là âm Hán Việt (任 =
      // NHIỆM), nên cũng phải gõ đúng dấu như chiều Nhật → Hán Việt của từ vựng.
      answerIsHanViet: hanVietIsAnswer && !askForCharacter,
      // Chữ có nhiều âm On/Kun thì gõ đúng MỘT âm là đủ.
      acceptedAnswers: isReadingQuestion ? readings : [correct],
      isSentence: false,
      selfGradable: false,
      choices: withChoices
        ? buildChoices(
            correct,
            askForCharacter ? usable.map((item) => item.character) : pool,
          )
        : [],
      choiceNotes: [],
      explanation: '',
      passage: [],
      examples: entry.words.map((word) => ({
        id: word.id,
        japanese: word.reading ? `${word.japanese}（${word.reading}）` : word.japanese,
        vietnamese: word.vietnamese,
        // Từ ghép của thẻ kanji đã in kèm cách đọc ngay trong `japanese`, và không có
        // ngữ pháp nào để chú: đây là từ đứng một mình chứ không phải câu.
        reading: '',
        grammar: '',
        highlights: [entry.character],
      })),
      // Phần Kanji chưa dùng hai dòng này: cách đọc On/Kun là một chiều hỏi riêng,
      // còn ghi chú thì thẻ kanji không có.
      reading: '',
      notes: [],
      entry: entryOfKanji(entry),
      followUps: [],
    };
  });
}

// ── Kanji: Hán Việt · âm On · âm Kun ──────────────────────────────────────

/**
 * Các cách viết được chấp nhận cho một nhóm âm đọc: cả nhóm như thẻ in (セイ・ショウ),
 * từng âm một, và âm Kun bỏ dấu ngắt đuôi (た.りる → たりる) — người học gõ "たりる"
 * chứ không ai gõ dấu chấm.
 */
function readingAnswers(readings: readonly string[]): string[] {
  const forms = [readings.join('・'), ...readings, ...readings.map((value) => value.replace(/\./g, ''))];
  return [...new Set(forms.filter((value) => value.length > 0))];
}

/** Một phần của thẻ "Hán Việt · On · Kun": câu dẫn luôn là chính chữ Hán. */
function kanjiPart(
  entry: KanjiEntry,
  part: 'hanViet' | 'onyomi' | 'kunyomi',
  pool: readonly string[],
  withChoices: boolean,
): PracticeQuestion {
  const isHanViet = part === 'hanViet';
  const answer = isHanViet ? entry.hanViet : entry[part].join('・');
  const stepKey: MessageKey = isHanViet
    ? 'kanji.hanViet'
    : part === 'onyomi'
      ? 'kanji.onyomi'
      : 'kanji.kunyomi';

  return {
    id: `${entry.id}:kanji-readings:${part}`,
    noteId: entry.id,
    skill: 'kanji' as SkillId,
    prompt: entry.character,
    promptIsJapanese: true,
    promptHighlights: [],
    promptReading: '',
    stepKey,
    hint: '',
    hintIsJapanese: false,
    answer,
    answerIsJapanese: !isHanViet,
    // Âm Hán Việt phải gõ đúng dấu: TỰ (自), TỪ (辞), TỨ (四) bỏ dấu đều thành "tu".
    answerIsHanViet: isHanViet,
    acceptedAnswers: isHanViet ? [answer] : readingAnswers(entry[part]),
    isSentence: false,
    selfGradable: false,
    choices: withChoices ? buildChoices(answer, pool) : [],
    choiceNotes: [],
    explanation: '',
    passage: [],
    examples: [],
    reading: '',
    // Chấm xong âm Hán Việt thì hiện luôn nghĩa: nối âm vừa nhớ với nghĩa của chữ.
    notes:
      isHanViet && entry.meaning ? [{ label: entry.character, text: entry.meaning }] : [],
    followUps: [],
  };
}

/**
 * Nhìn chữ, chọn lần lượt âm Hán Việt, âm On, âm Kun — ba phần trên CÙNG một thẻ, đếm
 * là một câu, đúng cả ba mới tính đúng.
 *
 * Chữ không có âm On (耳 chỉ in みみ) hay không có âm Kun thì bỏ phần đó chứ không hỏi
 * "không có": thẻ in để trống là vì giáo trình không dạy âm đó, không phải chữ không có.
 * Mồi nhiễu lấy từ các chữ khác cùng bài, cùng loại âm.
 */
function fromKanjiReadings(
  entries: readonly KanjiEntry[],
  withChoices: boolean,
): PracticeQuestion[] {
  const usable = entries.filter(
    (entry) => entry.hanViet && (entry.onyomi.length > 0 || entry.kunyomi.length > 0),
  );
  const hanVietPool = usable.map((entry) => entry.hanViet);
  const onPool = usable.filter((e) => e.onyomi.length > 0).map((e) => e.onyomi.join('・'));
  const kunPool = usable.filter((e) => e.kunyomi.length > 0).map((e) => e.kunyomi.join('・'));

  return usable.map((entry) => {
    const main = kanjiPart(entry, 'hanViet', hanVietPool, withChoices);
    const followUps: PracticeQuestion[] = [];
    if (entry.onyomi.length > 0) followUps.push(kanjiPart(entry, 'onyomi', onPool, withChoices));
    if (entry.kunyomi.length > 0) followUps.push(kanjiPart(entry, 'kunyomi', kunPool, withChoices));

    return {
      ...main,
      id: `${entry.id}:kanji-readings`,
      followUps,
      entry: entryOfKanji(entry),
      // Từ ghép của chữ hiện sau khi chấm xong cả thẻ, như chiều hỏi chữ khác.
      examples: entry.words.map((word) => ({
        id: word.id,
        japanese: word.reading ? `${word.japanese}（${word.reading}）` : word.japanese,
        vietnamese: word.vietnamese,
        reading: '',
        grammar: '',
        highlights: [entry.character],
      })),
    };
  });
}

// ── Kanji: luyện từ ghép ───────────────────────────────────────────────────

/**
 * Các chiều luyện được với từ ghép của bài kanji.
 *
 * Không có Hán Việt ↔ Nhật: từ ghép không ghi âm Hán Việt, mà ghép từ âm của từng chữ
 * thì chỉ được những từ có đủ mọi chữ trong bài (家賃 thì 家 không thuộc bài nào). Không
 * có hai chiều dịch câu: một câu ví dụ thường chứa hai ba từ ghép (毎月食費、交通費を…),
 * dịch theo từng từ thì cùng một câu ra hai ba lần.
 */
export const KANJI_WORD_DIRECTIONS: readonly PracticeDirection[] = [
  'jp-vi',
  'vi-jp',
  'jp-reading',
  'jp-sentence',
];

/**
 * Từ ghép của các thẻ trong một bài kanji, dựng thành TỪ VỰNG để luyện bằng đúng các
 * chiều của phần Từ vựng — học chữ 賃 mà không đọc được 家賃 thì vào phòng thi phần 漢字
 * 読み vẫn trượt.
 *
 * Một từ nằm dưới hai chữ (賃貸 có cả 賃 lẫn 貸) chỉ hỏi một lần: id của từ ghép sinh từ
 * mặt chữ và cách đọc, nên hai thẻ cho ra cùng một id.
 *
 * Câu ví dụ lấy từ MỌI thẻ của bài chứ không riêng thẻ chứa từ: 賃貸 đứng dưới thẻ 貸 mà
 * câu có nó có thể nằm ở thẻ khác. Từ chỉ được tô và khoét khi câu chứa đúng mặt chữ của
 * nó — 貸す trong 貸した thì không, vì đoán sai chỗ dừng của đuôi chia còn tệ hơn không
 * khoét (xem `blankOf`). Câu đó vẫn hiện ở danh sách ví dụ của chữ trên trang bài.
 */
export function kanjiWords(entries: readonly KanjiEntry[]): VocabWord[] {
  const words = new Map<string, KanjiWord>();
  for (const word of entries.flatMap((entry) => entry.words)) {
    const seen = words.get(word.id);
    if (!seen) words.set(word.id, word);
    // Thẻ trước để trống nghĩa thì lấy của thẻ sau.
    else if (!seen.vietnamese && word.vietnamese) words.set(word.id, word);
  }

  const examples = [
    ...new Map(entries.flatMap((entry) => entry.examples).map((item) => [item.id, item])).values(),
  ];
  const spellings = [...words.values()].map((word) => word.japanese);
  const kanjiByChar = new Map(entries.map((entry) => [entry.character, entry]));

  return [...words.values()].map((word) => ({
    id: word.id,
    number: 0,
    group: '',
    particle: '',
    japanese: word.japanese,
    reading: word.reading,
    hanViet: '',
    vietnamese: word.vietnamese,
    examples: examples
      .filter((example) => containsWord(example.japanese, word.japanese, spellings))
      .map((example) => ({
        id: example.id,
        japanese: example.japanese,
        vietnamese: example.vietnamese,
        reading: example.reading,
        grammar: '',
        targets: [word.japanese],
      })),
    // Chữ Hán của bài có trong từ, hiện sau khi chấm: nối từ vừa học về đúng thẻ chữ.
    notes: [...new Set(word.japanese)]
      .map((char) => kanjiByChar.get(char))
      .filter((entry): entry is KanjiEntry => entry !== undefined)
      .map((entry) => ({
        label: entry.character,
        text: [entry.hanViet, entry.meaning].filter(Boolean).join(' · '),
      })),
  }));
}

/**
 * Câu có chứa từ này như một từ đứng riêng không. Không, khi nó chỉ xuất hiện bên trong
 * một từ ghép dài hơn của bài cũng có mặt trong câu: câu 東京都の最低賃金は… là câu của
 * 最低賃金 — tính nó cho cả 賃金 thì khoét ra "最低（　　）", chỗ trống đứng giữa một từ.
 */
function containsWord(sentence: string, word: string, spellings: readonly string[]): boolean {
  if (!sentence.includes(word)) return false;
  return !spellings.some(
    (other) => other.length > word.length && other.includes(word) && sentence.includes(other),
  );
}

/**
 * Bài kanji nhìn như một bài từ vựng gồm các từ ghép của nó — khung thiết lập đưa bài
 * này vào `buildQuestions` khi người học chọn luyện từ vựng thay vì luyện chữ.
 *
 * Giữ nguyên id và phần học của bài: phiên luyện vẫn thuộc về bài kanji đó, tiến độ ghi
 * vào bài đó, và "Luyện lại" quay về đúng trang bài kanji.
 */
export function kanjiWordsUnit(unit: Unit): Unit {
  return { ...unit, kind: 'vocabulary', words: kanjiWords(unit.kanji), kanji: [] };
}

// ── Ngữ pháp (và Mimikara Oboeru) ──────────────────────────────────────────

/**
 * Hỏi trên CÂU VÍ DỤ chứ không trên tên mẫu.
 *
 * Nhớ được "～きり nghĩa là chỉ, duy nhất" mà không đặt được câu thì vào phòng thi
 * vẫn không chọn được đáp án. Câu ví dụ bắt người học đọc cả ngữ cảnh, còn tên mẫu
 * thì hiện làm gợi ý để biết câu này đang luyện mẫu nào.
 */
function fromGrammar(
  points: readonly GrammarPoint[],
  direction: PracticeDirection,
  withChoices: boolean,
): PracticeQuestion[] {
  const pairs = points.flatMap((point) =>
    point.usages.flatMap((usage) =>
      usage.examples
        .filter((example) => example.japanese && example.vietnamese)
        .map((example) => ({ point, example })),
    ),
  );

  const askForJapanese = direction === 'vi-jp';
  const pool = pairs.map(({ example }) => (askForJapanese ? example.japanese : example.vietnamese));

  return pairs.map(({ point, example }) => {
    const correct = askForJapanese ? example.japanese : example.vietnamese;
    return {
      id: `${example.id}:${direction}`,
      noteId: example.id,
      skill: 'grammar' as SkillId,
      prompt: askForJapanese ? example.vietnamese : example.japanese,
      promptIsJapanese: !askForJapanese,
      promptHighlights: [],
      // Câu dẫn tiếng Nhật thì cách đọc cả câu nằm sau nút hiện / ẩn dưới câu, như câu
      // dịch của phần Từ vựng — không đợi chấm xong mới hiện.
      promptReading: askForJapanese ? '' : example.reading,
      stepKey: null,
      hint: point.title,
      hintIsJapanese: true,
      answer: correct,
      answerIsJapanese: askForJapanese,
      answerIsHanViet: false,
      acceptedAnswers: askForJapanese && example.reading ? [correct, example.reading] : [correct],
      // Hai chiều của phần Ngữ pháp vốn là dịch cả câu ví dụ, nên chấm và tự xác nhận
      // như chiều "Dịch câu" của Từ vựng.
      isSentence: true,
      selfGradable: !withChoices,
      choices: withChoices ? buildChoices(correct, pool) : [],
      choiceNotes: [],
      explanation: example.note,
      passage: [],
      // Chiều Việt → Nhật: cách đọc của câu vừa viết ra, hiện sau khi chấm. Chiều ngược
      // lại đã có nút cách đọc ngay dưới câu dẫn.
      examples: askForJapanese && example.reading
        ? [
            {
              id: `${example.id}:r`,
              japanese: example.reading,
              vietnamese: '',
              // Dòng này CHÍNH LÀ cách đọc cả câu của phần Ngữ pháp, nên không lồng
              // thêm một cách đọc nữa vào trong nó.
              reading: '',
              grammar: '',
              highlights: [point.title.replace(/[～〜]/g, '')],
            },
          ]
        : [],
      // Ngữ pháp đã có chỗ riêng cho cả hai: cách đọc cả câu đi trong `examples` ở
      // trên, còn phần giải thích thì nằm ở `explanation`.
      reading: '',
      notes: [],
      followUps: [],
    };
  });
}

// ── Câu hỏi viết sẵn trong đề ──────────────────────────────────────────────

/**
 * Đề đã có đủ bốn lựa chọn nên KHÔNG dựng lựa chọn mới, kể cả khi người học chọn
 * chế độ gõ đáp án: mồi nhiễu của đề là một phần của việc ra đề, thay bằng mồi tự
 * sinh thì câu hỏi không còn là câu hỏi đó nữa.
 */
export function fromQuizQuestions(questions: readonly QuizQuestion[]): PracticeQuestion[] {
  return questions.flatMap((question): PracticeQuestion[] => {
    const answer = question.choices.find((choice) => choice.id === question.answerId);
    if (!answer) return [];

    return [
      {
        id: question.id,
        noteId: question.id,
        skill: question.skill,
        prompt: question.promptJapanese || question.prompt,
        promptIsJapanese: question.promptJapanese.length > 0,
        promptHighlights: [],
        promptReading: '',
        stepKey: null,
        hint: question.promptJapanese ? question.prompt : '',
        hintIsJapanese: false,
        answer: answer.text,
        answerIsJapanese: true,
        answerIsHanViet: false,
        acceptedAnswers: [answer.text],
        isSentence: false,
        selfGradable: false,
        choices: question.choices.map((choice) => choice.text),
        choiceNotes: question.choices.map((choice) => choice.note),
        explanation: question.explanation,
        // Bài đọc của phần đọc hiểu trong đề: đi theo từng câu vì mỗi câu một thẻ.
        passage: question.passage,
        examples: [],
        // Đề chỉ có đúng những gì người ra đề viết: không tự thêm cách đọc hay ghi chú
        // vào một câu hỏi của đề thi.
        reading: '',
        notes: [],
        followUps: [],
      },
    ];
  });
}

// ── Cửa vào chung ──────────────────────────────────────────────────────────

/**
 * Cấu hình phiên của một bài dạng ĐỀ.
 *
 * Đề không đi qua khung thiết lập luyện tập vì không có gì để đặt: làm cả bài, giữ
 * nguyên thứ tự đề, và trả lời bằng chính bốn lựa chọn của đề. Viết một lần ở đây
 * để danh sách đề kiểm tra và trang một bài đề trong phần Ngữ pháp mở bài theo cùng
 * một cách.
 */
export function testConfig(unit: Unit): PracticeConfig {
  return {
    moduleId: unit.moduleId,
    unitId: unit.id,
    unitName: unit.name,
    answerMode: 'choice',
    direction: 'jp-vi',
    questionLimit: null,
    group: null,
  };
}

/** Phần này có luyện được theo chiều đó không (bài thiếu cách đọc thì không). */
export function directionIsUsable(unit: Unit, direction: PracticeDirection): boolean {
  if (direction === 'translate-jp-vi' || direction === 'translate-vi-jp') {
    // Chỉ bài từ vựng có câu ví dụ đã dịch. Phần Ngữ pháp không cần hai chiều này: hai
    // chiều Nhật ↔ Việt của nó đã là dịch câu ví dụ.
    return (
      unit.kind === 'vocabulary' &&
      unit.words.some((word) => translatableExamples(word).length > 0)
    );
  }

  if (direction === 'kanji-readings') {
    return (
      unit.kind === 'kanji' &&
      unit.kanji.some(
        (entry) => entry.hanViet && (entry.onyomi.length > 0 || entry.kunyomi.length > 0),
      )
    );
  }

  if (direction === 'jp-sentence') {
    // Chỉ bài từ vựng mới khoét câu được, và chỉ khi có câu khoét được (xem blankOf).
    return (
      unit.kind === 'vocabulary' &&
      unit.words.some((word) => word.examples.some((example) => blankOf(example).length > 0))
    );
  }

  if (direction === 'jp-han' || direction === 'han-jp') {
    // Chỉ bài từ vựng: thẻ kanji đã hỏi âm Hán Việt ở chiều Nhật ↔ Việt khi không ghi
    // nghĩa (xem meaningOf), còn ngữ pháp thì không có âm Hán Việt. Bài toàn từ katakana
    // thì chiều này tự ẩn.
    return unit.kind === 'vocabulary' && unit.words.some((word) => word.hanViet.length > 0);
  }

  if (direction !== 'jp-reading') {
    return unit.kind !== 'kanji' || unit.kanji.some((entry) => meaningOf(entry).length > 0);
  }
  if (unit.kind === 'vocabulary') return unit.words.some((word) => word.reading.length > 0);
  if (unit.kind === 'kanji') return unit.kanji.some((entry) => readingsOf(entry).length > 0);
  // Ngữ pháp không có "cách đọc" để hỏi riêng.
  return false;
}

/**
 * Dựng câu hỏi cho cả phiên: chọn nguồn theo loại bài, trộn, rồi cắt theo số câu
 * đã đặt. Trộn TRƯỚC khi cắt, nếu không thì "10 câu" luôn là đúng mười mục đầu bài.
 *
 * Số câu đếm theo THẺ: câu hỏi về từ cùng câu ví dụ đi kèm của nó là MỘT câu, nên
 * "10 câu" là 10 từ, và cắt số câu không bao giờ tách câu ví dụ khỏi từ của nó.
 */
export function buildQuestions(unit: Unit, config: PracticeConfig): PracticeQuestion[] {
  const withChoices = config.answerMode === 'choice';

  // Lọc theo cụm TRƯỚC khi dựng câu hỏi: mồi nhiễu cũng phải lấy trong cụm đang
  // luyện, nếu không thì ba lựa chọn sai đến từ những từ chưa học bao giờ và chọn
  // đúng chỉ nhờ loại trừ.
  const words = config.group
    ? unit.words.filter((word) => word.group === config.group)
    : unit.words;

  const all = (() => {
    switch (unit.kind) {
      case 'vocabulary':
        switch (config.direction) {
          case 'jp-sentence':
            return fromVocabularySentences(words, withChoices);
          case 'translate-jp-vi':
          case 'translate-vi-jp':
            return fromVocabularyTranslations(words, config.direction, withChoices);
          default:
            return fromVocabulary(words, config.direction, withChoices);
        }
      case 'kanji':
        return config.direction === 'kanji-readings'
          ? fromKanjiReadings(unit.kanji, withChoices)
          : fromKanji(unit.kanji, config.direction, withChoices);
      case 'grammar':
        return fromGrammar(unit.points, config.direction, withChoices);
      case 'reading':
        return fromQuizQuestions(unit.passages.flatMap((passage) => passage.questions));
      case 'listening':
        return fromQuizQuestions(unit.tracks.flatMap((track) => track.questions));
      case 'test':
        return fromQuizQuestions(unit.sections.flatMap((section) => section.questions));
    }
  })();

  // Chỉ hỏi những từ đã chọn (từ ghép của một chữ) — lọc SAU khi dựng, để mồi nhiễu và
  // câu ví dụ vẫn lấy trong cả bài (xem `wordIds`).
  if (config.wordIds) {
    const keep = new Set(config.wordIds);
    all.splice(0, all.length, ...all.filter((question) => keep.has(question.noteId)));
  }

  // Dòng "đang hỏi gì" cho câu tự dựng từ bảng dữ liệu (xem `askKey`).
  if (unit.kind === 'vocabulary' || unit.kind === 'kanji' || unit.kind === 'grammar') {
    const askKey = askKeyOf(unit.kind, config.direction);
    if (askKey) for (const question of all) if (!question.stepKey) question.askKey = askKey;
  }

  // Đề kiểm tra giữ nguyên thứ tự: các phần đi từ từ vựng tới nghe hiểu, trộn lên
  // thì người làm phải nhảy qua nhảy lại giữa năm kiểu câu hỏi suốt cả bài.
  const ordered = unit.kind === 'test' ? all : shuffle(all);
  return config.questionLimit === null ? ordered : ordered.slice(0, config.questionLimit);
}

/** Dòng "đang hỏi gì" theo loại bài và chiều hỏi. */
function askKeyOf(kind: 'vocabulary' | 'kanji' | 'grammar', direction: PracticeDirection): MessageKey | null {
  if (kind === 'grammar') {
    return direction === 'vi-jp' ? 'practice.ask.translateJp' : 'practice.ask.translateVi';
  }
  switch (direction) {
    case 'jp-vi':
      return kind === 'kanji' ? 'practice.ask.kanjiMeaning' : 'practice.ask.meaning';
    case 'vi-jp':
      return kind === 'kanji' ? 'practice.ask.kanji' : 'practice.ask.japanese';
    case 'jp-han':
      return 'practice.ask.hanViet';
    case 'han-jp':
      return 'practice.ask.japanese';
    case 'jp-reading':
      return 'practice.ask.reading';
    case 'jp-sentence':
      return 'practice.ask.fill';
    case 'translate-jp-vi':
      return 'practice.ask.translateVi';
    case 'translate-vi-jp':
      return 'practice.ask.translateJp';
    default:
      return null;
  }
}
