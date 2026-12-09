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
  private startedAt = 0;

  readonly config = this.configRef.asReadonly();
  readonly questions = this.questionsRef.asReadonly();
  readonly index = this.indexRef.asReadonly();
  readonly summary = this.summaryRef.asReadonly();

  /** Có phiên đang làm dở không — guard của trang luyện tập hỏi cái này. */
  readonly hasSession = computed(() => this.questionsRef().length > 0);

  readonly total = computed(() => this.questionsRef().length);

  readonly current = computed<PracticeQuestion | null>(
    () => this.questionsRef()[this.indexRef()] ?? null,
  );

  readonly correctCount = computed(
    () => this.resultsRef().filter((result) => result.isCorrect).length,
  );

  /** Câu hiện tại là câu cuối cùng chưa. */
  readonly isLast = computed(() => this.indexRef() >= this.questionsRef().length - 1);

  start(config: PracticeConfig, questions: PracticeQuestion[]): void {
    this.configRef.set(config);
    this.questionsRef.set(questions);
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
  answer(given: string): boolean {
    const question = this.current();
    if (!question) return false;

    const main: AnswerRecord = { given, isCorrect: grade(question, given) };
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
  answerFollowUp(step: number, given: string): boolean {
    const question = this.current();
    const results = this.resultsRef();
    const last = results[results.length - 1];
    const part = question?.followUps[step];
    if (!part || last?.question !== question) return false;

    const record: AnswerRecord = { given, isCorrect: grade(part, given) };
    const followUps = last.followUps.map((item, index) => (index === step ? record : item));
    const isCorrect = last.main.isCorrect && followUps.every((item) => item.isCorrect);
    this.resultsRef.set([...results.slice(0, -1), { ...last, followUps, isCorrect }]);
    // Cả thẻ là một câu: chuỗi ngày học đếm một lần, lúc chấm phần cuối.
    if (step === followUps.length - 1) this.activity.recordAnswer(isCorrect);
    return record.isCorrect;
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

  /** Sang câu tiếp theo. Trả về false khi đã hết câu. */
  next(): boolean {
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

    const answered = this.resultsRef();
    const skipped: QuestionResult[] = this.questionsRef()
      .slice(answered.length)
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
    };

    this.summaryRef.set(summary);
    this.questionsRef.set([]);
    this.resultsRef.set([]);
    this.indexRef.set(0);
    return summary;
  }

  /** Xoá sạch, kể cả bản tổng kết — dùng khi rời hẳn khu luyện tập. */
  clear(): void {
    this.configRef.set(null);
    this.questionsRef.set([]);
    this.resultsRef.set([]);
    this.indexRef.set(0);
    this.summaryRef.set(null);
  }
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

/** Phần chưa trả lời: ghi là bỏ qua. */
function blankRecord(): AnswerRecord {
  return { given: '', isCorrect: false };
}
