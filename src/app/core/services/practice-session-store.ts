import { Injectable, computed, inject, signal } from '@angular/core';

import { ActivityStore } from '../activity/activity-store';
import {
  AnswerRecord,
  PracticeConfig,
  PracticeQuestion,
  QuestionResult,
  SessionSummary,
} from '../models/practice.model';
import { isAnswerCorrect, isSentenceCorrect } from '../utils/answer-check';
import { shuffle } from '../utils/random';

/**
 * Thẻ sai được hỏi lại sau bấy nhiêu thẻ khác (hoặc ở cuối hàng, nếu không còn đủ).
 *
 * Không hỏi lại NGAY thẻ kế: đáp án vừa hiện còn nằm trên màn hình trí nhớ, trả lời
 * đúng lúc đó chỉ là chép lại. Cách vài thẻ thì phải nhớ lại thật.
 */
export const RELEARN_GAP = 3;

/**
 * Phiên luyện tập đang diễn ra.
 *
 * Sống trong bộ nhớ, KHÔNG lưu xuống localStorage: mỗi lần luyện là một lần mới.
 * Ba màn hình dùng chung nó — màn hình chi tiết bài (bấm bắt đầu), màn hình luyện
 * tập (trả lời), màn hình kết quả (đọc tổng kết) — nên nó là service ở cấp gốc chứ
 * không phải state trong một component.
 *
 * Vì phiên chỉ nằm trong bộ nhớ nên F5 giữa chừng là mất. Đó là lý do có hai guard
 * ở `core/guards/session.guards.ts`: vào thẳng trang luyện tập hay trang kết quả mà
 * không có phiên của đúng bài đó thì đưa về trang của bài thay vì hiện màn hình trống.
 *
 * Mỗi học phần một bản, cấp ở route của học phần (xem app.routes.ts): guard so phiên
 * với bài theo phần học + id bài, mà hai học phần có bài trùng cả hai thứ đó.
 */
@Injectable()
export class PracticeSessionStore {
  /** Số câu đã làm hôm nay — chuỗi ngày học (core/activity). */
  private readonly activity = inject(ActivityStore);

  private readonly configRef = signal<PracticeConfig | null>(null);
  private readonly questionsRef = signal<PracticeQuestion[]>([]);
  private readonly resultsRef = signal<QuestionResult[]>([]);
  /** Kết quả các câu đã trả lời của phiên đang chạy (bộ đếm đúng / sai trên thanh tiến độ). */
  readonly results = this.resultsRef.asReadonly();
  private readonly indexRef = signal(0);
  private readonly summaryRef = signal<SessionSummary | null>(null);
  /**
   * Cùng thứ tự với `questionsRef`: thẻ ở vị trí này là lượt HỌC LẠI một thẻ đã sai trong
   * chính phiên này (xem `next`), chứ không phải lượt hỏi đầu.
   */
  private readonly relearnRef = signal<boolean[]>([]);
  /**
   * Cách dựng lại đúng phiên này: thiết lập gốc và hàm dựng bộ câu mới (trộn lại). Nút
   * "Luyện lại" ở màn kết quả dùng nó để bắt đầu ngay phiên y hệt — cùng chiều, cùng cụm,
   * cùng các chữ đã chọn — thay vì đưa về khung thiết lập bắt chọn lại từ đầu. null = phiên
   * không dựng lại được (đề kiểm tra).
   */
  private replayRef: SessionReplay | null = null;
  private startedAt = 0;

  readonly config = this.configRef.asReadonly();
  readonly questions = this.questionsRef.asReadonly();
  readonly index = this.indexRef.asReadonly();
  readonly summary = this.summaryRef.asReadonly();

  /** Thẻ đang hỏi là lượt học lại một thẻ vừa sai. */
  readonly isRelearn = computed(() => this.relearnRef()[this.indexRef()] === true);

  /** Đánh dấu học lại của từng thẻ trong hàng — màn luyện tập lọc bộ đếm đúng / sai theo nó. */
  readonly relearnFlags = this.relearnRef.asReadonly();

  /**
   * Thẻ đang hỏi đã chấm xong mà SAI, nên bấm "tiếp" sẽ đưa nó trở lại hàng để học lại.
   * Đọc ở kết quả cuối của thẻ (sau cả "câu của tôi cũng đúng"), nên chỉ đúng khi thẻ
   * đã chấm xong mọi phần — màn luyện tập chỉ cho sang câu khi đó.
   */
  readonly willRelearn = computed(() => {
    const results = this.resultsRef();
    const last = results[results.length - 1];
    return (
      results.length === this.indexRef() + 1 &&
      last?.question === this.current() &&
      !last.isCorrect
    );
  });

  /** Có phiên đang làm dở không — guard của trang luyện tập hỏi cái này. */
  readonly hasSession = computed(() => this.questionsRef().length > 0);

  readonly total = computed(() => this.questionsRef().length);

  readonly current = computed<PracticeQuestion | null>(
    () => this.questionsRef()[this.indexRef()] ?? null,
  );

  readonly correctCount = computed(
    () => this.resultsRef().filter((result) => result.isCorrect).length,
  );

  /** Câu hiện tại là câu cuối cùng chưa. Thẻ sai sắp được hỏi lại thì chưa phải. */
  readonly isLast = computed(
    () => this.indexRef() >= this.questionsRef().length - 1 && !this.willRelearn(),
  );

  /** Phiên này dựng lại được không (xem `replayRef`). */
  get canReplay(): boolean {
    return this.replayRef !== null;
  }

  /**
   * @param replay Cách dựng lại phiên cho nút "Luyện lại". Bỏ trống thì giữ cái đang có —
   *   lượt "Luyện lại câu sai" chạy trên vài câu, nhưng "Luyện lại" sau đó vẫn là cả bộ gốc.
   */
  start(config: PracticeConfig, questions: PracticeQuestion[], replay?: SessionReplay | null): void {
    if (replay !== undefined) this.replayRef = replay;
    this.configRef.set(config);
    this.questionsRef.set(questions);
    this.relearnRef.set(questions.map(() => false));
    this.resultsRef.set([]);
    this.indexRef.set(0);
    this.summaryRef.set(null);
    this.startedAt = Date.now();
  }

  /**
   * Chấm phần chính của câu đang hỏi và ghi lại kết quả.
   *
   * Chấm ở đây chứ không ở component: màn hình luyện tập chỉ biết người dùng vừa
   * gõ gì, còn "gõ thế có đúng không" là luật của cả ứng dụng.
   *
   * Câu có phần đi kèm (câu ví dụ, âm On / Kun) thì lúc này CHƯA biết cả câu đúng hay
   * sai: các phần đó ghi tạm là bỏ qua, chờ `answerFollowUp` điền nốt. Dừng luyện giữa
   * chừng thì chúng giữ nguyên là bỏ qua — đúng với việc người học chưa trả lời.
   */
  answer(given: string, dontKnow = false): boolean {
    const question = this.current();
    if (!question) return false;

    const main = record(question, given, dontKnow);
    const followUps = question.followUps.map(blankRecord);
    this.resultsRef.update((results) => [
      ...results,
      { question, main, followUps, isCorrect: main.isCorrect && followUps.length === 0 },
    ]);
    // Câu có phần đi kèm thì chưa xong: đếm lúc chấm phần cuối.
    if (followUps.length === 0) this.activity.recordAnswer(main.isCorrect);
    return main.isCorrect;
  }

  /**
   * Người học tự xác nhận câu dịch vừa bị chấm "chưa khớp câu mẫu" là đúng — chép theo
   * `acceptOwnAnswer` của minano_nihongo.
   *
   * Chỉ nhận khi câu cho phép tự chấm VÀ người học đã thật sự gõ gì đó: bỏ trống thì
   * không có câu nào để xác nhận.
   *
   * @returns false khi câu hiện tại không đủ điều kiện.
   */
  acceptOwnAnswer(): boolean {
    const question = this.current();
    const results = this.resultsRef();
    const last = results[results.length - 1];
    if (!question?.selfGradable || last?.question !== question) return false;
    if (last.main.isCorrect || !last.main.given.trim()) return false;

    const main: AnswerRecord = { given: last.main.given, isCorrect: true, selfGraded: true };
    this.resultsRef.set([
      ...results.slice(0, -1),
      { ...last, main, isCorrect: last.followUps.every((record) => record.isCorrect) },
    ]);
    return true;
  }

  /**
   * Chấm phần đi kèm thứ `step` (đếm từ 0) của câu đang hỏi. Chỉ có nghĩa sau khi đã gọi
   * `answer`; màn hình hỏi các phần theo đúng thứ tự.
   */
  answerFollowUp(step: number, given: string, dontKnow = false): boolean {
    const question = this.current();
    const results = this.resultsRef();
    const last = results[results.length - 1];
    const part = question?.followUps[step];
    if (!part || last?.question !== question) return false;

    const answer = record(part, given, dontKnow);
    const followUps = last.followUps.map((item, index) => (index === step ? answer : item));
    const isCorrect = last.main.isCorrect && followUps.every((item) => item.isCorrect);
    this.resultsRef.set([...results.slice(0, -1), { ...last, followUps, isCorrect }]);
    // Cả thẻ là một câu: chuỗi ngày học đếm một lần, lúc chấm phần cuối.
    if (step === followUps.length - 1) this.activity.recordAnswer(isCorrect);
    return answer.isCorrect;
  }

  /**
   * Nộp CẢ BÀI một lượt rồi chấm, thay cho `answer` từng câu.
   *
   * Đề kiểm tra khác luyện tập ở chỗ người làm trả lời theo thứ tự nào cũng được,
   * sửa lại câu đã chọn được, và chỉ biết đúng sai sau khi nộp — nên không có thời
   * điểm nào để gọi `answer` cho một "câu đang hỏi".
   *
   * Nhận map theo ID CÂU chứ không theo thứ tự: màn hình làm đề xếp câu theo phần và
   * theo bài đọc, còn phiên giữ một danh sách phẳng. Khớp bằng thứ tự thì chỉ cần
   * thêm một phần vào đề là lệch hết đáp án mà không có gì báo.
   *
   * Câu không có trong map là chưa trả lời: ghi là bỏ qua, tính sai.
   */
  submitAll(givenById: ReadonlyMap<string, string>): SessionSummary | null {
    const questions = this.questionsRef();
    if (questions.length === 0) return null;

    const results = questions.map((question): QuestionResult => {
      const given = givenById.get(question.id) ?? '';
      const isCorrect = given.length > 0 && grade(question, given);
      return { question, main: { given, isCorrect }, followUps: [], isCorrect };
    });
    this.resultsRef.set(results);

    // Chuỗi ngày học chỉ đếm câu đã chọn đáp án: nộp một đề bỏ trống không phải là học.
    for (const result of results) {
      if (result.main.given) this.activity.recordAnswer(result.isCorrect);
    }

    return this.finish();
  }

  /**
   * Sang câu tiếp theo. Trả về false khi đã hết câu.
   *
   * Thẻ vừa làm sai thì được chèn lại vào hàng, cách `RELEARN_GAP` thẻ: học lại ngay
   * trong phiên, tới khi trả lời đúng mới thôi — không đợi tới màn kết quả mới có nút
   * "Luyện lại câu sai". Bản chèn lại là một bản sao trộn lại thứ tự lựa chọn, để
   * không nhớ đáp án theo vị trí ô.
   */
  next(): boolean {
    if (this.willRelearn()) {
      const question = this.current();
      if (question) {
        const at = Math.min(this.indexRef() + 1 + RELEARN_GAP, this.questionsRef().length);
        this.questionsRef.update((list) => insertAt(list, at, reshuffled(question)));
        this.relearnRef.update((flags) => insertAt(flags, at, true));
      }
    }
    if (this.isLast()) return false;
    this.indexRef.update((value) => value + 1);
    return true;
  }

  /**
   * Kết thúc phiên và dựng bản tổng kết cho màn hình kết quả.
   *
   * Câu chưa trả lời (bấm dừng giữa chừng) được ghi là bỏ qua chứ không bị lờ đi:
   * "8/10 đúng" khi mới làm 8 câu là một con số nói dối.
   */
  finish(): SessionSummary | null {
    const config = this.configRef();
    if (!config) return null;

    // Điểm chỉ tính LƯỢT ĐẦU của mỗi thẻ: sai rồi học lại cho đúng thì vẫn là đã sai —
    // "10/10" sau ba lần học lại một từ là con số nói dối. Lượt học lại chỉ đếm riêng.
    const flags = this.relearnRef();
    const all = this.resultsRef();
    const answered = all.filter((_, index) => !flags[index]);
    const relearnedCount = all.filter((result, index) => flags[index] && result.isCorrect).length;
    const skipped: QuestionResult[] = this.questionsRef()
      .slice(all.length)
      .filter((_, offset) => !flags[all.length + offset])
      .map((question) => ({
        question,
        main: { given: '', isCorrect: false },
        followUps: question.followUps.map(blankRecord),
        isCorrect: false,
      }));

    const results = [...answered, ...skipped];
    const correctCount = results.filter((result) => result.isCorrect).length;

    const summary: SessionSummary = {
      config,
      total: results.length,
      correctCount,
      wrongCount: results.length - correctCount,
      durationMs: Date.now() - this.startedAt,
      results,
      relearnedCount,
    };

    this.summaryRef.set(summary);
    this.questionsRef.set([]);
    this.relearnRef.set([]);
    this.resultsRef.set([]);
    this.indexRef.set(0);
    return summary;
  }

  /** Bắt đầu lại đúng phiên gốc với một bộ câu mới trộn lại. false = không dựng lại được. */
  replay(): boolean {
    const replay = this.replayRef;
    if (!replay) return false;
    const questions = replay.build();
    if (questions.length === 0) return false;
    this.start(replay.config, questions);
    return true;
  }

  /** Xoá sạch, kể cả bản tổng kết — dùng khi rời hẳn khu luyện tập. */
  clear(): void {
    this.replayRef = null;
    this.configRef.set(null);
    this.questionsRef.set([]);
    this.relearnRef.set([]);
    this.resultsRef.set([]);
    this.indexRef.set(0);
    this.summaryRef.set(null);
  }
}

/** Thiết lập gốc của một phiên và cách dựng lại bộ câu của nó. */
export interface SessionReplay {
  config: PracticeConfig;
  build: () => PracticeQuestion[];
}

/** Chấm một chuỗi trả lời cho một câu hỏi. */
function grade(question: PracticeQuestion, given: string): boolean {
  const check = question.isSentence ? isSentenceCorrect : isAnswerCorrect;
  return check(given, question.acceptedAnswers, {
    // Đáp án tiếng Nhật thì không có dấu tiếng Việt để mà bỏ qua; đáp án tiếng
    // Việt thì bỏ qua dấu, vì gõ tiếng Việt có dấu trên bàn phím Nhật rất cực — trừ
    // âm Hán Việt, nơi dấu là chỗ phân biệt chữ (xem `answerIsHanViet`).
    ignoreDiacritics: !question.answerIsJapanese && !question.answerIsHanViet,
  });
}

/** Ghi câu trả lời cho một phần: "Không biết" thì tính sai, không cần chấm. */
function record(question: PracticeQuestion, given: string, dontKnow: boolean): AnswerRecord {
  if (dontKnow) return { given: '', isCorrect: false, dontKnow: true };
  return { given, isCorrect: grade(question, given) };
}

/** Phần chưa trả lời: ghi là bỏ qua. */
function blankRecord(): AnswerRecord {
  return { given: '', isCorrect: false };
}

function insertAt<T>(items: readonly T[], at: number, item: T): T[] {
  return [...items.slice(0, at), item, ...items.slice(at)];
}

/**
 * Bản sao của một thẻ để hỏi lại: lựa chọn trộn lại (kéo theo lời giải thích của từng
 * lựa chọn), các phần đi kèm cũng vậy. Là object MỚI chứ không dùng lại thẻ cũ: màn
 * luyện tập làm mới trạng thái từng phần theo danh sách phần đi kèm của thẻ, cùng một
 * object thì thẻ hỏi lại liền kề sẽ mở ra với các phần đã chấm sẵn.
 */
function reshuffled(question: PracticeQuestion): PracticeQuestion {
  const order = shuffle(question.choices.map((_, index) => index));
  return {
    ...question,
    choices: order.map((index) => question.choices[index]),
    choiceNotes:
      question.choiceNotes.length === question.choices.length
        ? order.map((index) => question.choiceNotes[index])
        : question.choiceNotes,
    followUps: question.followUps.map(reshuffled),
  };
}
