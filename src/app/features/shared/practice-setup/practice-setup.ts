import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';

import { COURSE, moduleOf } from '../../../core/course/course.config';
import { LanguageStore } from '../../../core/i18n/language-store';
import { T } from '../../../core/i18n/t';
import { Unit, groupsOf } from '../../../core/models/content.model';
import {
  AnswerMode,
  DIRECTIONS,
  PracticeConfig,
  PracticeDirection,
  QUESTION_LIMITS,
} from '../../../core/models/practice.model';
import {
  KANJI_WORD_DIRECTIONS,
  buildQuestions,
  directionIsUsable,
  kanjiWordsUnit,
  pairsWithExample,
} from '../../../core/practice/build-questions';
import { PracticeSessionStore } from '../../../core/services/practice-session-store';
import { ProgressStore } from '../../../core/services/progress-store';
import { SetupMorePreference } from '../../../core/services/setup-more-preference';

/**
 * Khung thiết lập luyện tập, đặt ở đầu mọi màn hình chi tiết bài có luyện được.
 *
 * Bốn phần chi tiết (từ vựng, kanji, ngữ pháp, mimikara) dùng chung khung này. Nó
 * tự ẩn những chiều hỏi mà bài không luyện được — bài từ vựng chưa khai báo cách
 * đọc thì chiều "Nhật → Cách đọc" biến mất, thay vì cho chọn rồi hỏi một loạt câu
 * có đáp án rỗng.
 */
@Component({
  selector: 'app-practice-setup',
  imports: [T],
  templateUrl: './practice-setup.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PracticeSetup {
  private readonly session = inject(PracticeSessionStore);
  private readonly progress = inject(ProgressStore);
  private readonly course = inject(COURSE);
  private readonly router = inject(Router);
  private readonly lang = inject(LanguageStore);

  /** "Tuỳ chỉnh thêm" (kiểu trả lời, số câu) đang mở hay gập — nhớ chung cho mọi bài. */
  protected readonly more = inject(SetupMorePreference);

  protected readonly t = this.lang.t.bind(this.lang);

  readonly unit = input.required<Unit>();

  /**
   * Bài kanji luyện CHỮ hay luyện TỪ GHÉP của các thẻ ('words'). Bài loại khác bỏ qua.
   *
   * Từ ghép là nửa còn lại của việc học chữ: nhớ 賃 là NHẪM mà gặp 家賃 không đọc được
   * thì vẫn chưa dùng được chữ đó. Luyện từ thì dùng nguyên các chiều của phần Từ vựng
   * (xem `kanjiWordsUnit`), kể cả câu ví dụ đi kèm để điền từ.
   */
  readonly target = model<'kanji' | 'words'>('kanji');

  /**
   * Khi luyện từ ghép: chỉ luyện từ của chữ này (mặt chữ, ví dụ 賃); null = cả bài.
   *
   * Là `model` để nút "Luyện từ của chữ này" trên từng thẻ chữ của trang bài chọn sẵn
   * được, như bảng tóm tắt của trang từ vựng chọn sẵn cụm.
   */
  readonly kanjiChar = model<string | null>(null);

  /** Các chữ của bài có từ ghép — mỗi chữ một nút ở hàng "Chữ". */
  protected readonly charsWithWords = computed(() =>
    this.unit().kind === 'kanji'
      ? this.unit().kanji.filter((entry) => entry.words.length > 0)
      : [],
  );

  /** Thẻ chữ đang chọn, khi đang luyện từ ghép của một chữ. */
  private readonly selectedEntry = computed(() => {
    const char = this.kanjiChar();
    if (!this.practicingWords() || char === null) return null;
    return this.charsWithWords().find((entry) => entry.character === char) ?? null;
  });

  /** Bài kanji nhìn như bài từ vựng gồm các từ ghép; null với bài loại khác. */
  private readonly wordsUnit = computed(() =>
    this.unit().kind === 'kanji' ? kanjiWordsUnit(this.unit()) : null,
  );

  /** Số từ ghép của bài kanji — 0 thì không hiện lựa chọn luyện từ. */
  protected readonly wordCount = computed(() => this.wordsUnit()?.words.length ?? 0);

  /** Bài đem đi dựng câu hỏi: chính bài đang mở, hoặc bản từ ghép của bài kanji. */
  private readonly practiceUnit = computed(() => {
    const words = this.wordsUnit();
    return this.target() === 'words' && words && words.words.length > 0 ? words : this.unit();
  });

  private readonly practicingWords = computed(() => this.practiceUnit() !== this.unit());

  /**
   * Cụm từ đang luyện; null = cả bài.
   *
   * Là `model` (ràng buộc hai chiều) chứ không phải input: chọn cụm ở đây thì danh
   * sách từ bên dưới lọc theo luôn. Một màn hình chỉ nên có MỘT chỗ chọn cụm —
   * hai chỗ thì người học không biết chỗ nào ăn chỗ nào.
   */
  readonly group = model<string | null>(null);

  /** Các cụm của bài, ví dụ 01–10, 11–20… Rỗng nghĩa là bài không chia cụm. */
  protected readonly groups = computed(() => groupsOf(this.practiceUnit().words));

  /**
   * Số lần đã luyện bài này, đếm trong trình duyệt (ProgressStore). Hiện ngay trên đầu
   * khung: mở bài ra là biết đã ôn nó mấy lượt, không phải sang trang Thống kê.
   *
   * Đếm cả BÀI, gồm mọi phiên dù luyện theo chiều nào, theo cụm nào hay luyện từ ghép
   * của bài kanji — số lần của từng cụm đã có trên bảng tóm tắt của trang từ vựng.
   */
  protected readonly attempts = computed(() => this.progress.of(this.unit().id)?.attempts ?? 0);

  protected readonly answerMode = signal<AnswerMode>('choice');

  /**
   * Số câu. Chọn cụm thì tự nhảy về "Tất cả", bỏ cụm thì về 20.
   *
   * Vì chọn "cụm 11–20" nghĩa là muốn học đúng mười từ đó, chứ không phải học một
   * nửa số đó rồi bỏ dở — mà nếu để nguyên "20 câu" thì nút vẫn hiện 20 trong khi
   * chỉ dựng được 10, trông như hụt mất câu.
   *
   * `linkedSignal` chứ không đặt lại trong hàm chọn cụm: cụm còn đổi được từ bên ngoài
   * khung này (bảng "Tóm tắt bài" của trang từ vựng), đổi từ đâu số câu cũng phải theo.
   */
  protected readonly limit = linkedSignal<number | null>(() =>
    this.group() === null && this.selectedEntry() === null ? 20 : null,
  );
  protected readonly limits = QUESTION_LIMITS;

  /** Chiều người học đã bấm chọn; null = chưa chọn, dùng chiều mặc định của bài. */
  private readonly directionRef = signal<PracticeDirection | null>(null);

  /** Các chiều luyện được với bài đang mở. */
  protected readonly directions = computed(() =>
    DIRECTIONS.filter(
      (info) =>
        directionIsUsable(this.practiceUnit(), info.id) &&
        (!this.practicingWords() || KANJI_WORD_DIRECTIONS.includes(info.id)),
    ),
  );

  /**
   * Chiều đang có hiệu lực. Chọn một chiều rồi chuyển sang bài không có cách đọc thì
   * quay về chiều đầu tiên còn dùng được, chứ không giữ một lựa chọn đã vô nghĩa.
   */
  protected readonly direction = computed<PracticeDirection>(() => {
    const usable = this.directions();
    const current = this.directionRef() ?? defaultDirection(usable);
    return usable.some((info) => info.id === current) ? current : usable[0]?.id ?? 'jp-vi';
  });

  /**
   * Bài từ vựng đang kèm một câu ví dụ để điền vào mỗi câu hỏi về từ — chỉ ở chiều đáp
   * án là mặt chữ Nhật (xem `pairsWithExample`). Nói ra ngay trong khung thiết lập, để
   * người học biết trước là mỗi câu có hai phần trên cùng một thẻ.
   */
  protected readonly pairsWithExample = computed(
    () =>
      this.practiceUnit().kind === 'vocabulary' &&
      pairsWithExample(this.direction()) &&
      directionIsUsable(this.practiceUnit(), 'jp-sentence'),
  );

  /** Số câu thực sự dựng được — hiện ngay trên nút bắt đầu để không hứa suông. */
  protected readonly available = computed(
    () =>
      buildQuestions(this.practiceUnit(), {
        ...this.config(),
        questionLimit: null,
      }).length,
  );

  /**
   * Số câu sẽ thực sự hỏi: số câu đã chọn, không quá số câu dựng được. Hiện cạnh nút bắt
   * đầu thay cho tổng số câu, vì lựa chọn số câu giờ nằm gập trong "Tuỳ chỉnh thêm" — dòng
   * tóm tắt phải nói được phiên sắp tới dài bao nhiêu mà không phải mở ra xem.
   */
  protected readonly plannedCount = computed(() => {
    const limit = this.limit();
    return limit === null ? this.available() : Math.min(limit, this.available());
  });

  private config(): PracticeConfig {
    const unit = this.unit();
    const entry = this.selectedEntry();
    return {
      moduleId: unit.moduleId,
      unitId: unit.id,
      // Tên phiên nói rõ đang luyện từ của chữ nào — nhãn trên thanh tiến độ, màn kết quả.
      unitName: entry ? `${unit.name} · ${entry.character}` : unit.name,
      answerMode: this.answerMode(),
      direction: this.direction(),
      questionLimit: this.limit(),
      group: this.group(),
      wordIds: entry ? entry.words.map((word) => word.id) : null,
    };
  }

  protected onMoreToggle(event: Event): void {
    this.more.set((event.target as HTMLDetailsElement).open);
  }

  protected setTarget(target: 'kanji' | 'words'): void {
    this.target.set(target);
  }

  protected setKanjiChar(char: string | null): void {
    this.kanjiChar.set(char);
  }

  protected setMode(mode: AnswerMode): void {
    this.answerMode.set(mode);
  }

  protected setDirection(direction: PracticeDirection): void {
    this.directionRef.set(direction);
  }

  protected setLimit(limit: number | null): void {
    this.limit.set(limit);
  }

  /** Số câu tự đổi theo cụm — xem `limit`. */
  protected setGroup(group: string | null): void {
    this.group.set(group);
  }

  protected start(): void {
    const config = this.config();
    const questions = buildQuestions(this.practiceUnit(), config);
    if (questions.length === 0) return;

    this.session.start(config, questions);
    // Địa chỉ nói rõ đang luyện phần nào, bài nào — xem các route luyện tập trong
    // app.routes.ts.
    void this.router.navigate([
      '/',
      this.course.id,
      moduleOf(config.moduleId).path,
      config.unitId,
      'practice',
    ]);
  }
}

/**
 * Chiều chọn sẵn khi mở bài: bài chữ Hán thì "Chữ → Hán Việt · On · Kun" — nhìn chữ nhớ
 * đủ âm Hán Việt, âm On, âm Kun là việc chính của một bài kanji. Bài khác (và luyện từ
 * ghép của bài kanji) thì Nhật → Việt như trước.
 */
function defaultDirection(usable: readonly { id: PracticeDirection }[]): PracticeDirection {
  return usable.some((info) => info.id === 'kanji-readings') ? 'kanji-readings' : 'jp-vi';
}
