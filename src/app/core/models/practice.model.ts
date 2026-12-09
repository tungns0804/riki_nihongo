import type { MessageKey } from '../i18n/messages';
import type { ModuleId, SkillId } from './content.model';

/** Cách người học trả lời. */
export type AnswerMode = 'choice' | 'typing';

/**
 * Chiều hỏi khi câu hỏi được DỰNG RA từ bảng dữ liệu (từ vựng, kanji, ngữ pháp).
 *
 * Câu hỏi có sẵn trong nội dung (đọc, nghe, kiểm tra nhập môn) không dùng tới chiều:
 * đề đã viết sẵn cả câu dẫn lẫn bốn lựa chọn.
 */
export type PracticeDirection =
  | 'jp-vi'
  | 'vi-jp'
  | 'jp-han'
  | 'han-jp'
  | 'jp-reading'
  | 'kanji-readings'
  | 'jp-sentence'
  | 'translate-jp-vi'
  | 'translate-vi-jp';

export interface DirectionInfo {
  id: PracticeDirection;
  labelKey: MessageKey;
}

export const DIRECTIONS: readonly DirectionInfo[] = [
  // Chỉ bài kanji, và là chiều chọn sẵn của bài kanji (đứng đầu hàng): nhìn chữ, chọn
  // âm Hán Việt, âm On, âm Kun — ba phần trên CÙNG một thẻ, như ba dòng đầu của thẻ
  // kanji. "Chữ → Cách đọc" gộp On với Kun làm một, còn đề 漢字読み hỏi riêng âm On
  // (人口) và âm Kun (口) của cùng một chữ.
  { id: 'kanji-readings', labelKey: 'practice.direction.kanjiReadings' },
  { id: 'jp-vi', labelKey: 'practice.direction.jpToVi' },
  { id: 'vi-jp', labelKey: 'practice.direction.viToJp' },
  // Âm Hán Việt là cầu nối riêng của người Việt tới chữ Hán: nhớ 事故 = SỰ CỐ thì gặp
  // 事 hay 故 ở từ khác cũng đoán được nghĩa, và ngược lại nghe SỰ CỐ là viết ra được
  // chữ. Hai chiều này chép theo `jp-han` / `han-jp` của minano_nihongo.
  { id: 'jp-han', labelKey: 'practice.direction.jpToHanViet' },
  { id: 'han-jp', labelKey: 'practice.direction.hanVietToJp' },
  { id: 'jp-reading', labelKey: 'practice.direction.jpToReading' },
  // Hỏi trên CÂU VÍ DỤ: khoét từ cần học khỏi câu rồi bắt điền lại. Nhớ nghĩa của
  // một từ đứng một mình khác hẳn với dùng được nó trong câu, mà đề N3 phần 文字語彙
  // hỏi đúng theo kiểu này.
  { id: 'jp-sentence', labelKey: 'practice.direction.sentence' },
  // Dịch CẢ câu ví dụ, mỗi câu một thẻ — chép theo khu Luyện dịch của minano_nihongo.
  // Điền một từ vào câu chỉ hỏi về một chữ; dịch được cả câu mới là hiểu câu, và chiều
  // Việt → Nhật bắt người học tự đặt từ vào câu chứ không chọn từ một chỗ trống có sẵn.
  { id: 'translate-jp-vi', labelKey: 'practice.direction.translateJpToVi' },
  { id: 'translate-vi-jp', labelKey: 'practice.direction.translateViToJp' },
];

/** Số lựa chọn của một câu trắc nghiệm tự dựng (1 đúng + 3 nhiễu). */
export const CHOICE_COUNT = 4;

/** Các mức "số câu" cho khung thiết lập. null = toàn bộ. */
export const QUESTION_LIMITS: readonly (number | null)[] = [10, 20, 30, null];

export interface PracticeConfig {
  moduleId: ModuleId;
  unitId: string;
  unitName: string;
  answerMode: AnswerMode;
  direction: PracticeDirection;
  /** null = lấy hết mục trong bài. */
  questionLimit: number | null;
  /**
   * Chỉ luyện các từ thuộc cụm này. null = cả bài.
   *
   * Có mặt vì bài từ vựng gom tới 120 từ, còn buổi học thì chỉ 10 từ: luyện xong
   * cụm hôm nay là mục đích thường gặp nhất, không phải luyện cả bài.
   */
  group: string | null;
  /**
   * Lượt "Luyện lại câu sai" mở từ màn kết quả: chỉ gồm những câu vừa sai. Không ghi vào
   * tiến độ của bài — làm lại 3 câu vừa sai mà đúng cả 3 thì không phải là "đạt 100% bài".
   */
  retryWrong?: boolean;
  /**
   * Chỉ hỏi những từ có id này; null / thiếu = mọi từ (sau khi đã lọc theo cụm).
   *
   * Dùng cho "luyện từ ghép của MỘT chữ" trong bài kanji. Khác `group` ở chỗ chỉ lọc CÂU
   * HỎI, còn mồi nhiễu vẫn lấy trong cả bài: một chữ thường chỉ có hai ba từ ghép, lấy
   * mồi nhiễu trong số đó thì không đủ bốn lựa chọn.
   */
  wordIds?: readonly string[] | null;
}

/**
 * Một câu hỏi đã sẵn sàng để hỏi.
 *
 * Cố tình phẳng và không tham chiếu ngược về dữ liệu gốc: màn hình luyện tập và
 * màn hình kết quả chỉ cần đọc, không cần biết câu này dựng từ từ vựng hay lấy
 * nguyên từ đề thi.
 */
export interface PracticeQuestion {
  id: string;
  /**
   * Khoá của ô "Ghi chú của tôi" trên thẻ: id của TỪ, CHỮ HÁN hay CÂU VÍ DỤ đang hỏi,
   * không phải id câu hỏi.
   *
   * Câu hỏi tự dựng đổi id theo chiều hỏi (家賃 hỏi Nhật → Việt và hỏi cách đọc là hai
   * câu), và mỗi phiên trộn một bộ câu khác. Ghi chú gắn vào câu hỏi thì lần sau gặp
   * lại đúng từ đó ở chiều khác sẽ không thấy. Gắn vào từ thì luyện chiều nào, phiên nào
   * cũng mở ra đúng ghi chú đã viết. Câu viết sẵn trong đề thì là chính id câu hỏi —
   * cùng khoá với ghi chú trên màn hình làm đề.
   */
  noteId: string;
  skill: SkillId;
  /** Câu dẫn. Với câu tự dựng thì đây chính là từ/chữ được hỏi. */
  prompt: string;
  /** Vẽ câu dẫn bằng font tiếng Nhật hay font giao diện. */
  promptIsJapanese: boolean;
  /**
   * Chữ cần tô trong câu dẫn — từ đang học trong câu ví dụ đem ra dịch, đúng như chữ
   * in đỏ của giáo trình. Rỗng nghĩa là không tô.
   */
  promptHighlights: string[];
  /**
   * Cách đọc kana của CÂU DẪN tiếng Nhật, nằm sau nút hiện / ẩn ngay dưới câu dẫn.
   * Rỗng nghĩa là không có nút.
   *
   * Chỉ câu đem ra dịch mới có: đọc được chữ Hán là một nửa của việc dịch, nên mở cách
   * đọc sớm hay không là quyết định của người học — mặc định ẩn, bấm lại là ẩn đi. Khác
   * `reading` (hiện sau khi chấm), vì đây là cách đọc của đề chứ không của đáp án.
   */
  promptReading: string;
  /**
   * Nhãn của phần này trên thẻ ("Âm Hán Việt", "Âm On"…), khi thẻ hỏi nhiều thứ về cùng
   * một câu dẫn. null = không có nhãn; với phần đi kèm thì null là "điền vào câu ví dụ".
   */
  stepKey: MessageKey | null;
  /**
   * Một dòng nói rõ câu này đang hỏi gì ("Nghĩa tiếng Việt là gì?"), đứng trên câu dẫn.
   * Thiếu nó thì thẻ chỉ có một chữ to và một ô trống — người học phải tự đoán phải gõ
   * nghĩa, cách đọc hay âm Hán Việt. Không có = câu viết sẵn trong đề (tự nói lên câu hỏi),
   * hoặc thẻ đã có nhãn từng phần (`stepKey`).
   */
  askKey?: MessageKey;
  /** Dòng phụ dưới câu dẫn (âm Hán Việt, tên mẫu ngữ pháp…). Rỗng nghĩa là không có. */
  hint: string;
  /** Dòng phụ là chữ Nhật (tên mẫu ngữ pháp, từ phải dùng khi dịch sang tiếng Nhật). */
  hintIsJapanese: boolean;
  /** Đáp án đúng, dạng hiển thị. */
  answer: string;
  answerIsJapanese: boolean;
  /**
   * Đáp án là âm Hán Việt: gõ tay thì phải đúng DẤU (hoa thường vẫn không tính).
   *
   * Nghĩa tiếng Việt được bỏ qua dấu vì gõ dấu trên bàn phím Nhật rất cực, mà sai dấu
   * hiếm khi đổi nghĩa. Âm Hán Việt thì ngược lại: dấu chính là chỗ phân biệt chữ —
   * TỰ (自), TỪ (辞), TỨ (四) bỏ dấu ra đều thành "tu". Bỏ qua dấu ở đây là chấm đúng
   * cả khi người học chưa nhớ âm.
   */
  answerIsHanViet: boolean;
  /** Mọi cách viết được chấp nhận khi gõ tay. Luôn chứa `answer`. */
  acceptedAnswers: string[];
  /**
   * Đáp án là CẢ MỘT CÂU (dịch câu ví dụ): gõ vào ô nhiều dòng, và chấm bỏ qua mọi dấu
   * câu, khoảng trắng lẫn phần chú thích sách in kèm câu (xem `isSentenceCorrect`).
   */
  isSentence: boolean;
  /**
   * Gõ sai thì người học được TỰ xác nhận "câu của tôi cũng đúng" — chép theo khu Luyện
   * dịch của minano_nihongo.
   *
   * Chỉ có ở câu dịch: một ý nói được nhiều cách, máy chỉ so được với một câu mẫu, còn
   * người học — đã thấy câu mẫu — mới biết câu mình lệch ở cách chọn từ hay sai nghĩa.
   */
  selfGradable: boolean;
  /** Lựa chọn cho chế độ trắc nghiệm, đã trộn. Rỗng ở chế độ gõ. */
  choices: string[];
  /**
   * Vì sao từng lựa chọn đúng / sai, cùng thứ tự với `choices`. Rỗng nghĩa là không có.
   *
   * Chỉ câu hỏi VIẾT SẴN trong đề mới có: ba mồi nhiễu ở đó do người ra đề chọn, mỗi
   * cái nhắm vào một chỗ dễ lẫn, nên giải thích được từng cái. Câu tự dựng từ bảng từ
   * vựng thì mồi nhiễu là ba từ lấy ngẫu nhiên trong cùng cụm — không có gì để nói
   * ngoài "từ này nghĩa khác".
   */
  choiceNotes: string[];
  /** Giải thích hiện sau khi chấm. Rỗng nghĩa là không có. */
  explanation: string;
  /**
   * Bài đọc hiện TRÊN câu dẫn, tách theo đoạn. Chỉ câu hỏi viết sẵn trong đề kiểm
   * tra mới có — câu tự dựng từ bài học thì rỗng.
   */
  passage: string[];
  /**
   * Các phần hỏi tiếp NGAY TRÊN CÙNG THẺ, lần lượt, sau khi đã chấm câu này. Rỗng nghĩa
   * là thẻ chỉ có một phần.
   *
   * Thẻ kanji ở chiều "Hán Việt · On · Kun" có hai phần đi kèm (âm On, âm Kun); thẻ từ
   * vựng có tối đa một (câu ví dụ).
   *
   * Bài từ vựng hỏi về từ, rồi bắt điền chính từ đó vào một câu ví dụ của nó. Hai phần
   * là MỘT câu chứ không phải hai câu nối nhau: tách thành câu riêng thì phải bấm "Câu
   * tiếp theo" giữa chừng mới tới câu ví dụ, thanh tiến độ đếm gấp đôi số từ, và người
   * học tưởng chỗ trống là một từ mới. Lồng vào đây thì câu ví dụ cũng không bao giờ bị
   * trộn lệch hay bị cắt rời khỏi từ của nó khi giới hạn số câu.
   *
   * Chỉ có ở chiều mà mặt chữ Nhật là ĐÁP ÁN (Việt → Nhật, Hán Việt → Nhật). Ở chiều hỏi
   * bằng chính mặt chữ (Nhật → Việt, Nhật → Hán Việt, Nhật → Cách đọc), từ cần điền
   * đang in to ở đầu thẻ — điền vào chỉ là chép lại, không luyện được gì.
   */
  followUps: PracticeQuestion[];
  /**
   * Câu ví dụ của mục đang hỏi, hiện SAU KHI chấm xong cả thẻ — tức là sau cả câu ví
   * dụ đi kèm, nếu có: hiện sớm hơn thì câu điền chỉ còn là chép lại chỗ vừa đọc.
   *
   * Hiện cả danh sách chứ không một câu: câu ví dụ là chỗ duy nhất cho thấy từ này
   * đi với trợ từ nào, đứng ở vị trí nào trong câu — mà đúng lúc vừa trả lời xong
   * là lúc người học chịu đọc nhất.
   */
  examples: PracticeExample[];
  /**
   * Cách đọc kana của mục đang hỏi, hiện NGAY khi chấm xong phần này. Với câu dịch thì
   * là cách đọc cả câu tiếng Nhật.
   *
   * Rỗng khi từ vốn đã là kana (katakana, ごちそう), và khi chính cách đọc là đáp án —
   * chiều Nhật → Cách đọc thì dòng này chỉ lặp lại đáp án vừa hiện.
   *
   * Hiện ngay chứ không đợi chấm xong cả thẻ: chọn đúng "先輩 = Tiền bối" mà không
   * biết đọc せんぱい thì vào phòng thi phần chọn cách đọc vẫn trượt, và lúc vừa trả
   * lời xong là lúc người học chịu đọc nhất.
   */
  reading: string;
  /**
   * Ghi chú của giáo trình đi theo mục đang hỏi (合 / 対 / 関 / 使い分け…), hiện cùng
   * chỗ với cách đọc. Rỗng nghĩa là sách không ghi chú gì cho mục này.
   *
   * Trước đây chúng chỉ nằm ở bảng từ của trang bài, tức là chỗ người học lướt qua
   * TRƯỚC khi luyện — còn 対: 後輩 hay 使い分け: 出身 / 故郷 thì đúng lúc vừa trả lời
   * xong mới là lúc đáng đọc.
   */
  notes: PracticeNote[];
  /** Tóm tắt mục đang hỏi, hiện sau khi chấm. Thiếu = câu viết sẵn trong đề, câu dịch. */
  entry?: StudyEntry;
}

/**
 * Tóm tắt mục đang hỏi — mặt chữ, cách đọc, âm Hán Việt, nghĩa — hiện sau khi chấm, dù
 * đúng hay sai. Trả lời đúng một chiều (chọn đúng cách đọc) chưa phải đã nắm cả từ: lúc
 * vừa trả lời xong là lúc đáng đọc đủ cả bốn thứ.
 */
export interface StudyEntry {
  japanese: string;
  /** Cách đọc kana (từ), hoặc âm On・Kun (chữ). Rỗng = không có / từ vốn là kana. */
  reading: string;
  /** Rỗng = chưa có; màn luyện tập tự ghép từ âm của từng chữ nếu tra được. */
  hanViet: string;
  meaning: string;
}

/** Một dòng ghi chú của giáo trình, giữ nguyên nhãn như trang bài. */
export interface PracticeNote {
  label: string;
  text: string;
}

export interface PracticeExample {
  id: string;
  japanese: string;
  vietnamese: string;
  /** Cách đọc cả câu bằng kana. Rỗng nghĩa là chưa có. */
  reading: string;
  /** Mẫu ngữ pháp dùng trong câu, một dòng. Rỗng nghĩa là câu không có mẫu đáng chú. */
  grammar: string;
  /**
   * Chữ cần tô đậm trong câu. Rỗng nghĩa là không tô.
   *
   * Nằm ở TỪNG CÂU chứ không ở cấp câu hỏi: với động từ, mỗi câu mang một dạng chia
   * khác nhau của cùng một từ (叩く, 叩いた), nên không có một chữ chung để tô cho cả
   * danh sách. Cũng không tự suy từ đáp án: ở chiều điền từ, đáp án là dạng trong
   * MỘT câu, còn các câu khác của từ đó mang dạng khác.
   */
  highlights: string[];
}

/** Câu trả lời cho MỘT phần của thẻ. */
export interface AnswerRecord {
  /** Chuỗi người học đã trả lời. Rỗng nghĩa là bỏ qua. */
  given: string;
  isCorrect: boolean;
  /** Đúng là do người học tự xác nhận chứ không phải máy chấm (xem `selfGradable`). */
  selfGraded?: boolean;
  /**
   * Người học bấm "Không biết": tính sai và xem đáp án luôn. Khác bỏ qua (dừng sớm, chưa
   * gặp tới): đã gặp câu này và đã nói là chưa nắm, nên nó vào danh sách câu sai để học lại.
   */
  dontKnow?: boolean;
}

/** Phần này đã được trả lời — chọn / gõ một đáp án, hoặc bấm "Không biết". */
export function isAnswered(record: AnswerRecord): boolean {
  return record.given !== '' || record.dontKnow === true;
}

export interface QuestionResult {
  question: PracticeQuestion;
  /** Phần chính của thẻ: câu hỏi về từ, hoặc câu hỏi duy nhất của thẻ. */
  main: AnswerRecord;
  /** Các phần đi kèm, cùng thứ tự với `question.followUps`. Chưa trả lời = `given` rỗng. */
  followUps: AnswerRecord[];
  /**
   * Cả thẻ đúng: phần chính đúng VÀ mọi phần đi kèm (nếu có) cũng đúng.
   *
   * Tính gộp chứ không đếm hai phần thành hai câu, để "8/10 câu đúng" ở màn kết quả
   * khớp với "Câu 10/10" lúc làm bài. Nhớ nghĩa mà không đặt được từ vào câu thì cũng
   * chưa phải đã thuộc từ đó; phần nào sai thì danh sách xem lại chỉ ra đúng phần ấy.
   */
  isCorrect: boolean;
}

export interface SessionSummary {
  config: PracticeConfig;
  total: number;
  correctCount: number;
  wrongCount: number;
  /** Thời gian làm bài, tính bằng mili giây. */
  durationMs: number;
  /** Kết quả LƯỢT ĐẦU của từng thẻ — lượt học lại trong phiên không nằm ở đây. */
  results: QuestionResult[];
  /** Số thẻ đã sai ở lượt đầu rồi được học lại cho đúng ngay trong phiên. */
  relearnedCount?: number;
}

/** Điểm theo từng kỹ năng — màn hình kết quả của bài kiểm tra nhập môn cần con số này. */
export interface SkillScore {
  skill: SkillId;
  correct: number;
  total: number;
}

export function scoreBySkill(results: readonly QuestionResult[]): SkillScore[] {
  const bySkill = new Map<SkillId, SkillScore>();

  for (const result of results) {
    const skill = result.question.skill;
    const current = bySkill.get(skill) ?? { skill, correct: 0, total: 0 };
    current.total += 1;
    if (result.isCorrect) current.correct += 1;
    bySkill.set(skill, current);
  }

  return [...bySkill.values()];
}
