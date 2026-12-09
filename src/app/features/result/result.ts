import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { ActivityStore } from '../../core/activity/activity-store';
import { COURSE, MODULES, moduleOf } from '../../core/course/course.config';
import { LanguageStore } from '../../core/i18n/language-store';
import type { MessageKey } from '../../core/i18n/messages';
import { T } from '../../core/i18n/t';
import { isAnswered, scoreBySkill } from '../../core/models/practice.model';
import { PracticeSessionStore } from '../../core/services/practice-session-store';
import { shuffle } from '../../core/utils/random';
import { ProgressStore } from '../../core/services/progress-store';
import { Icon } from '../shared/icon/icon';
import { QuestionNote } from '../shared/question-note/question-note';

/** Nhãn của một kỹ năng lấy luôn từ tên phần học tương ứng. */
const SKILL_LABEL_KEY: Record<string, MessageKey> = Object.fromEntries(
  MODULES.map((module) => [module.id, module.shortKey]),
);

/**
 * Màn hình kết quả của một phiên.
 *
 * Hai phần: con số tổng, và danh sách từng câu để xem lại. Phần điểm theo kỹ năng
 * chỉ hiện khi phiên có nhiều hơn một kỹ năng — tức là gần như chỉ với bài kiểm tra
 * nhập môn, vì luyện một bài từ vựng thì cả phiên chỉ có một kỹ năng.
 */
@Component({
  selector: 'app-result',
  imports: [Icon, QuestionNote, RouterLink, T],
  templateUrl: './result.html',
  styleUrl: './result.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Result {
  private readonly session = inject(PracticeSessionStore);
  private readonly router = inject(Router);
  private readonly progress = inject(ProgressStore);
  private readonly lang = inject(LanguageStore);

  protected readonly t = this.lang.t.bind(this.lang);

  /** Trang của học phần (`/n3-junbi`): "Về trang học phần" dẫn về đây, không về trang gốc chọn học phần. */
  private readonly course = inject(COURSE);
  protected readonly courseHome = ['/', this.course.id];

  protected readonly summary = this.session.summary;

  protected readonly activity = inject(ActivityStore);

  /**
   * Phiên này vừa đưa hôm nay chạm mục tiêu — chụp lại một lần lúc mở màn hình rồi báo
   * kho là đã chúc mừng (xem constructor), để các phiên sau trong ngày không chúc lại.
   */
  private readonly justMetGoal = this.activity.justMet();

  protected readonly streakTone = computed(() =>
    this.justMetGoal ? 'celebrate' : this.activity.today().met ? 'done' : 'pending',
  );

  /** Một dòng về chuỗi ngày: chúc mừng, đã giữ chuỗi, hay còn bao nhiêu câu nữa. */
  protected readonly streakMessage = computed(() => {
    const today = this.activity.today();
    const count = this.activity.streak().current;
    if (this.justMetGoal) return this.t('result.streak.met', { count });
    if (today.met) return this.t('result.streak.done', { answered: today.answered, count });
    return this.t('result.streak.remaining', {
      answered: today.answered,
      goal: this.activity.goal(),
      remaining: this.activity.remaining(),
    });
  });

  constructor() {
    this.activity.acknowledgeGoal();
  }

  protected readonly percent = computed(() => {
    const data = this.summary();
    if (!data || data.total === 0) return 0;
    return Math.round((data.correctCount / data.total) * 100);
  });

  /** Phần học của phiên vừa rồi — dùng để dựng đường quay lại đúng chỗ. */
  protected readonly module = computed(() => {
    const data = this.summary();
    return data ? moduleOf(data.config.moduleId) : null;
  });

  /**
   * Đường "luyện lại": về đúng bài vừa luyện, nơi có khung thiết lập. Riêng bài
   * kiểm tra nhập môn không có màn hình chi tiết nên về thẳng danh sách đề.
   */
  /**
   * Các câu (thẻ) đã TRẢ LỜI mà sai. Câu "bỏ qua" vì bấm Dừng sớm không tính: đó là câu
   * chưa làm tới, chứ không phải câu làm sai — gộp vào thì dừng ở câu 3 là phải "luyện
   * lại" cả 17 câu chưa gặp.
   */
  protected readonly wrongQuestions = computed(
    () =>
      this.summary()
        ?.results.filter(
          (result) =>
            !result.isCorrect &&
            (isAnswered(result.main) || result.followUps.some(isAnswered)),
        )
        .map((result) => result.question) ?? [],
  );

  /** Danh sách xem lại: câu sai lên trước, rồi tới câu đúng — mỗi nhóm giữ thứ tự đã hỏi. */
  protected readonly reviewItems = computed(() => {
    const results = this.summary()?.results ?? [];
    return [...results.filter((item) => !item.isCorrect), ...results.filter((item) => item.isCorrect)];
  });

  /**
   * "Luyện lại": bắt đầu ngay một phiên y hệt phiên vừa rồi (cùng chiều, cùng cụm, cùng
   * các chữ đã chọn), câu trộn lại. Phiên không dựng lại được (đề) thì về trang bài như cũ.
   */
  protected again(): void {
    const data = this.summary();
    const module = this.module();
    if (data && module && this.session.replay()) {
      void this.router.navigate(['/', this.course.id, module.path, data.config.unitId, 'practice']);
      return;
    }
    void this.router.navigate(this.retryLink());
  }

  /** Phiên đang xem là một lượt luyện lại câu sai. */
  protected readonly isRetry = computed(() => this.summary()?.config.retryWrong === true);

  /**
   * Học lại NGAY những câu vừa sai: một phiên mới chỉ gồm các câu đó, trộn lại thứ tự,
   * trên đúng màn hình luyện tập. Sai tiếp thì màn kết quả lại có nút này — lặp tới khi
   * đúng hết. Không ghi vào tiến độ của bài (xem `retryWrong`).
   */
  protected retryWrong(): void {
    const data = this.summary();
    const questions = this.wrongQuestions();
    const module = this.module();
    if (!data || !module || questions.length === 0) return;
    this.session.start({ ...data.config, retryWrong: true, questionLimit: null }, shuffle(questions));
    void this.router.navigate(['/', this.course.id, module.path, data.config.unitId, 'practice']);
  }

  protected readonly retryLink = computed<string[]>(() => {
    const data = this.summary();
    const module = this.module();
    if (!data || !module) return this.courseHome;
    const list = ['/', this.course.id, module.path];
    return module.kind === 'test' ? list : [...list, data.config.unitId];
  });

  /**
   * Phiên vừa xong là lần luyện thứ mấy của bài. Đọc SAU khi màn luyện tập đã ghi tiến
   * độ (xem `Practice.finish`), nên con số đã gồm cả lần này.
   */
  protected readonly attempts = computed(() => {
    const unitId = this.summary()?.config.unitId;
    return unitId ? (this.progress.of(unitId)?.attempts ?? 0) : 0;
  });

  protected readonly skillScores = computed(() => {
    const data = this.summary();
    if (!data) return [];
    const scores = scoreBySkill(data.results);
    // Một kỹ năng duy nhất thì bảng này chỉ chép lại con số tổng ở trên.
    return scores.length > 1 ? scores : [];
  });

  protected skillLabelKey(skill: string): MessageKey {
    return SKILL_LABEL_KEY[skill] ?? 'module.grammar.short';
  }

  protected percentOf(correct: number, total: number): number {
    return total === 0 ? 0 : Math.round((correct / total) * 100);
  }
}
