import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { COURSE, moduleOf } from '../../core/course/course.config';
import { LanguageStore } from '../../core/i18n/language-store';
import type { MessageKey } from '../../core/i18n/messages';
import { T } from '../../core/i18n/t';
import {
  PracticeExample,
  PracticeQuestion,
  StudyEntry,
  isAnswered,
} from '../../core/models/practice.model';
import { KanjiDictionary, isKanji } from '../../core/services/kanji-dictionary';
import { FeedbackSound } from '../../core/services/feedback-sound';
import { PracticeSessionStore } from '../../core/services/practice-session-store';
import { ProgressStore } from '../../core/services/progress-store';
import { splitAround } from '../../core/utils/text';
import { QuestionNote } from '../shared/question-note/question-note';

/**
 * Màn hình làm bài: mỗi lúc một câu.
 *
 * Hai nhịp cho mỗi câu — trả lời rồi mới sang câu sau — chứ không tự nhảy ngay khi
 * chọn đúng: khoảnh khắc học được nhiều nhất là lúc nhìn đáp án đúng bên cạnh câu
 * mình vừa trả lời, và nhịp đó phải do người học quyết định lúc nào kết thúc.
 *
 * Một câu có thể có NHIỀU phần trên cùng một thẻ: câu hỏi về từ rồi câu ví dụ đi kèm,
 * hay âm Hán Việt rồi âm On, âm Kun của một chữ (`followUps`). Mỗi phần hiện ngay khi
 * phần trước vừa chấm xong, và nút "Câu tiếp theo" chỉ hiện khi đã chấm xong tất cả.
 *
 * Phiên luyện chỉ nằm trong bộ nhớ (xem PracticeSessionStore), nên F5 giữa chừng là
 * mất — `practiceGuard` đưa về trang của bài thay vì hiện một màn hình trống.
 */
@Component({
  selector: 'app-practice',
  imports: [FormsModule, NgTemplateOutlet, QuestionNote, T],
  templateUrl: './practice.html',
  styleUrl: './practice.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKey($event)' },
})
export class Practice {
  private readonly session = inject(PracticeSessionStore);
  private readonly progress = inject(ProgressStore);
  private readonly sound = inject(FeedbackSound);
  private readonly router = inject(Router);
  private readonly lang = inject(LanguageStore);
  private readonly injector = inject(Injector);
  private readonly course = inject(COURSE);
  private readonly dict = inject(KanjiDictionary);

  protected readonly t = this.lang.t.bind(this.lang);

  constructor() {
    // Từ điển chữ Hán để ghép âm Hán Việt cho từ không ghi sẵn (xem `hanVietOf`).
    void this.dict.load();
  }

  /**
   * Âm Hán Việt của mục đang hỏi: có sẵn thì dùng, không thì ghép từ âm của từng chữ Hán
   * trong từ (信用 → TÍN DỤNG) theo từ điển chữ của cả trang. Từ ghép của bài kanji không
   * ghi âm Hán Việt. Chữ nào chưa có trong từ điển thì thôi không ghép — một âm thiếu giữa
   * chừng còn dễ nhớ nhầm hơn không có.
   */
  protected hanVietOf(entry: StudyEntry): string {
    if (entry.hanViet) return entry.hanViet;
    const chars = [...entry.japanese].filter(isKanji);
    if (chars.length === 0) return '';
    // 々 lặp lại chữ đứng trước (人々 = NHÂN NHÂN), không tra như một chữ riêng.
    const parts: string[] = [];
    for (const char of chars) {
      parts.push(char === '々' ? (parts.at(-1) ?? '') : (this.dict.lookup(char)?.hanViet ?? ''));
    }
    return parts.every(Boolean) ? parts.join(' ').toUpperCase() : '';
  }

  protected readonly config = this.session.config;
  protected readonly question = this.session.current;
  protected readonly total = this.session.total;
  protected readonly isLast = this.session.isLast;
  /** Thẻ đang hỏi là lượt học lại một thẻ vừa sai trong phiên này. */
  protected readonly isRelearn = this.session.isRelearn;
  /** Thẻ vừa chấm xong mà sai: sang câu sau thì nó quay lại hàng để học lại. */
  protected readonly willRelearn = this.session.willRelearn;

  /**
   * Số thẻ đã xong tính tới giờ, đúng và sai. Thẻ còn đang làm dở (mới chấm phần đầu)
   * chưa tính, để con số không nhảy sai rồi nhảy đúng trong cùng một thẻ.
   *
   * Chỉ đếm lượt đầu của mỗi thẻ, khớp với điểm ở màn kết quả: lượt học lại đúng không
   * xoá được lần đã sai.
   */
  protected readonly tally = computed(() => {
    let correct = 0;
    let wrong = 0;
    const relearn = this.session.relearnFlags();
    for (const [index, result] of this.session.results().entries()) {
      if (relearn[index]) continue;
      if (!result.followUps.every(isAnswered)) continue;
      if (result.isCorrect) correct++;
      else wrong++;
    }
    return { correct, wrong };
  });

  /** Số thứ tự câu đang hỏi, đếm từ 1 để hiển thị. */
  protected readonly position = computed(() => this.session.index() + 1);

  protected readonly percent = computed(() =>
    this.total() === 0 ? 0 : Math.round(((this.position() - 1) / this.total()) * 100),
  );

  /** Đã chấm phần chính của câu này chưa. */
  protected readonly checked = signal(false);
  protected readonly wasCorrect = signal(false);

  /** Chuỗi người học vừa trả lời phần chính — ô nhập ở chế độ gõ, hoặc lựa chọn đã bấm. */
  protected readonly given = signal('');

  /** Các phần đi kèm của câu đang hỏi; rỗng nếu thẻ chỉ có một phần. */
  protected readonly followUps = computed(() => this.question()?.followUps ?? []);

  /**
   * Trạng thái của từng phần đi kèm, cùng thứ tự với `followUps`. Tự làm mới mỗi khi
   * sang câu khác.
   */
  protected readonly steps = linkedSignal(() => this.followUps().map(blankStep));

  /**
   * Số phần đi kèm đang hiện trên thẻ: phần thứ i chỉ hiện khi phần chính và mọi phần
   * trước nó đã chấm — hiện sớm thì âm On đứng ngay dưới, chưa trả lời âm Hán Việt đã
   * thấy câu hỏi kế tiếp.
   */
  protected readonly shownSteps = computed(() => {
    if (!this.checked()) return 0;
    const steps = this.steps();
    const firstOpen = steps.findIndex((step) => !step.checked);
    return firstOpen === -1 ? this.followUps().length : firstOpen + 1;
  });

  /**
   * Cả thẻ đã chấm xong: phần chính, và mọi phần đi kèm nếu có. Chỉ lúc này mới hiện
   * danh sách câu ví dụ và nút sang câu sau.
   */
  protected readonly done = computed(
    () => this.checked() && this.steps().every((step) => step.checked),
  );

  protected readonly isChoiceMode = computed(() => this.config()?.answerMode === 'choice');

  /** Đang hiện cách đọc của câu dẫn (nút dưới câu đem ra dịch). Mỗi câu mới lại ẩn. */
  protected readonly showPromptReading = signal(false);

  /** Câu vừa đúng là do người học tự xác nhận, không phải máy chấm. */
  protected readonly selfGraded = signal(false);

  /**
   * Hiện nút "Câu của tôi cũng đúng": câu dịch gõ tay vừa bị chấm chưa khớp câu mẫu.
   * Bỏ trống mà bấm kiểm tra thì không có — chưa viết gì thì không có gì để xác nhận.
   */
  protected readonly canAcceptOwnAnswer = computed(
    () =>
      this.checked() &&
      !this.wasCorrect() &&
      (this.question()?.selfGradable ?? false) &&
      this.given().trim().length > 0,
  );

  /** Ô một dòng, hoặc ô nhiều dòng khi đáp án là cả một câu dịch. */
  private readonly answerInput =
    viewChild<ElementRef<HTMLInputElement | HTMLTextAreaElement>>('answerInput');
  private readonly followInputs = viewChildren<ElementRef<HTMLInputElement>>('followInput');
  private readonly nextButton = viewChild<ElementRef<HTMLButtonElement>>('nextButton');

  /** Chọn một đáp án trắc nghiệm: bấm là chấm luôn, không cần bấm thêm nút. */
  protected choose(choice: string): void {
    if (this.checked()) return;
    this.given.set(choice);
    this.check();
  }

  /** Phần chính được trả lời bằng nút "Không biết". */
  protected readonly gaveUp = signal(false);

  /**
   * "Không biết": tính sai rồi hiện đáp án ngay, không phải đoán bừa một lựa chọn cho
   * xong. Thẻ vẫn vào hàng học lại như mọi thẻ sai (xem PracticeSessionStore.next).
   */
  protected dontKnow(): void {
    if (this.checked()) return;
    this.given.set('');
    this.gaveUp.set(true);
    this.session.answer('', true);
    this.sound.verdict(false);
    this.wasCorrect.set(false);
    this.checked.set(true);
    this.focusNext(0);
  }

  protected check(): void {
    if (this.checked() || !this.given().trim()) return;
    const correct = this.session.answer(this.given());
    this.sound.verdict(correct);
    this.wasCorrect.set(correct);
    this.checked.set(true);
    // Có phần đi kèm thì đưa con trỏ xuống ô của nó luôn: gõ từ, Enter, gõ tiếp vào câu
    // mà không phải với tay ra chuột. Không có thì đưa tới nút sang câu sau.
    this.focusNext(0);
  }

  /**
   * Câu dịch của người học đúng ý mà khác câu mẫu: tính là đúng, rồi đưa focus tới nút
   * sang câu sau như mọi lần chấm đúng khác.
   */
  protected acceptOwnAnswer(): void {
    if (!this.session.acceptOwnAnswer()) return;
    this.sound.verdict(true);
    this.wasCorrect.set(true);
    this.selfGraded.set(true);
    this.focusAfterRender(this.nextButton);
  }

  /**
   * Enter này có phải để nộp bài không. Không, khi bộ gõ tiếng Nhật đang chốt chữ: Enter
   * lúc đó là để chọn chữ Hán, mà một câu dịch phải chốt chữ nhiều lần — nộp luôn thì
   * câu bị gửi đi khi mới viết được nửa.
   *
   * preventDefault khi nộp: xem chú thích ở ô nhập trong practice.html.
   */
  protected isSubmitEnter(event: Event): boolean {
    if ((event as KeyboardEvent).isComposing) return false;
    event.preventDefault();
    return true;
  }

  protected togglePromptReading(): void {
    this.showPromptReading.update((shown) => !shown);
  }

  /** Câu dẫn cắt quanh chữ cần tô (từ đang học trong câu đem ra dịch). */
  protected promptParts(question: PracticeQuestion): { text: string; hit: boolean }[] {
    return splitAround(question.prompt, question.promptHighlights);
  }

  protected setFollowGiven(step: number, given: string): void {
    this.updateStep(step, { given });
  }

  protected chooseFollowUp(step: number, choice: string): void {
    if (this.steps()[step]?.checked) return;
    this.updateStep(step, { given: choice });
    this.checkFollowUp(step);
  }

  protected checkFollowUp(step: number, dontKnow = false): void {
    const state = this.steps()[step];
    if (!this.checked() || !state || state.checked) return;
    if (!dontKnow && !state.given.trim()) return;
    // Chỉ phần đang mở mới chấm được: các phần trước nó phải xong rồi.
    if (step !== this.shownSteps() - 1) return;
    const given = dontKnow ? '' : state.given;
    const correct = this.session.answerFollowUp(step, given, dontKnow);
    this.sound.verdict(correct);
    this.updateStep(step, { given, checked: true, correct });
    this.focusNext(step + 1);
  }

  private updateStep(step: number, patch: Partial<StepState>): void {
    this.steps.update((steps) =>
      steps.map((state, index) => (index === step ? { ...state, ...patch } : state)),
    );
  }

  /** Đưa focus tới ô của phần đi kèm thứ `step`, hết phần thì tới nút sang câu sau. */
  private focusNext(step: number): void {
    if (step < this.followUps().length) {
      this.focusAfterRender(() => this.followInputs()[step]);
    } else {
      this.focusAfterRender(this.nextButton);
    }
  }

  protected next(): void {
    if (!this.done()) return;

    if (!this.session.next()) {
      this.finish();
      return;
    }

    this.checked.set(false);
    this.wasCorrect.set(false);
    this.gaveUp.set(false);
    this.given.set('');
    this.selfGraded.set(false);
    this.showPromptReading.set(false);
    // Thẻ nhiều phần song song không có ô chính: đưa con trỏ vào ô của phần đầu.
    this.focusAfterRender(() => this.answerInput() ?? this.partInputs()[0]);
  }

  /**
   * Cắt câu ví dụ quanh từ đang học để tô đậm nó, đúng như bản in của giáo trình.
   *
   * Chỉ gọi sau khi đã chấm xong cả thẻ nên không sợ lộ đáp án: khối câu ví dụ chỉ
   * hiện ở phần phản hồi cuối.
   */
  protected parts(example: PracticeExample): { text: string; hit: boolean }[] {
    return splitAround(example.japanese, example.highlights);
  }

  /**
   * Bốn lựa chọn đều ngắn (một từ, một nghĩa) thì xếp lưới hai cột cho gọn mắt; có lựa
   * chọn dài (cả câu) thì giữ một cột để câu không bị bẻ vụn.
   */
  protected wideChoices(choices: readonly string[]): boolean {
    return choices.every((choice) => choice.length <= 28);
  }

  /**
   * Phím tắt: 1–4 chọn đáp án (trắc nghiệm), Enter sang câu sau khi đã chấm xong.
   * Không bắt phím khi đang gõ trong ô nhập — số và Enter ở đó là của ô nhập.
   */
  protected onKey(event: KeyboardEvent): void {
    if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    const typing = !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
    if (typing) return;

    const question = this.question();
    if (!question) return;

    if (event.key === 'Enter' && this.done() && target?.tagName !== 'BUTTON') {
      event.preventDefault();
      this.next();
      return;
    }

    const digit = Number(event.key);
    if (!Number.isInteger(digit) || !this.isChoiceMode() || this.parallel()) return;
    // 0 = "Không biết", cho phần đang hỏi.
    if (digit === 0) {
      if (!this.checked()) this.dontKnow();
      else if (this.shownSteps() > 0 && !this.steps()[this.shownSteps() - 1]?.checked) {
        this.checkFollowUp(this.shownSteps() - 1, true);
      }
      return;
    }
    if (!this.checked()) {
      const choice = question.choices[digit - 1];
      if (choice) this.choose(choice);
      return;
    }
    // Phần đi kèm đang mở (câu ví dụ): số chọn cho phần đó.
    const step = this.shownSteps() - 1;
    const part = this.followUps()[step];
    if (part && !this.steps()[step]?.checked) {
      const choice = part.choices[digit - 1];
      if (choice) this.chooseFollowUp(step, choice);
    }
  }

  /** Lớp CSS của một lựa chọn ở phần chính sau khi đã chấm. */
  protected stateOf(choice: string): string {
    const question = this.question();
    return question && this.checked() ? choiceState(choice, question, this.given()) : '';
  }

  /** Lớp CSS của một lựa chọn ở phần đi kèm thứ `step` sau khi đã chấm. */
  protected followStateOf(step: number, choice: string): string {
    const follow = this.followUps()[step];
    const state = this.steps()[step];
    return follow && state?.checked ? choiceState(choice, follow, state.given) : '';
  }

  // ── Thẻ nhiều phần song song (kanji: Hán Việt · On · Kun) ─────────────────

  /**
   * Thẻ hiện mọi phần CÙNG LÚC thay vì lần lượt: phần chính có nhãn (`stepKey`), tức
   * là các phần cùng hỏi về một câu dẫn — chữ Hán in to ở đầu thẻ. Thẻ từ vựng (từ rồi
   * câu ví dụ) vẫn hỏi lần lượt: câu ví dụ hiện sớm thì đọc ra luôn đáp án của từ.
   */
  /**
   * Từ hỏi dài hơn 7 ký tự thì in nhỏ lại một cỡ (xem `.prompt.is-long`): cỡ chữ to dành
   * cho từ đơn — một cụm dài mà in cỡ đó thì gãy thành ba dòng. Theo minano_nihongo.
   */
  protected readonly isLongPrompt = computed(() => [...(this.question()?.prompt ?? '')].length > 7);

  protected readonly parallel = computed(() => (this.question()?.stepKey ?? null) !== null);

  /** Mọi phần của thẻ: phần chính rồi các phần đi kèm. */
  protected readonly cardParts = computed(() => {
    const question = this.question();
    return question ? [question, ...question.followUps] : [];
  });

  /**
   * Phần của thẻ kanji mà chữ này không có (thẻ không in âm On hay âm Kun). Vẫn hiện
   * thành một cột mờ ghi "không có" để thẻ nào cũng đủ ba cột cố định — cột tự biến mất
   * thì người học tưởng thiếu câu, và vị trí âm Kun nhảy qua lại giữa các thẻ.
   */
  protected readonly missingParts = computed((): MessageKey[] => {
    if (this.question()?.stepKey !== 'kanji.hanViet') return [];
    const present = new Set(this.cardParts().map((part) => part.stepKey));
    return KANJI_PARTS.filter((key) => !present.has(key));
  });

  private readonly partInputs = viewChildren<ElementRef<HTMLInputElement>>('partInput');

  protected partGiven(index: number): string {
    return index === 0 ? this.given() : (this.steps()[index - 1]?.given ?? '');
  }

  protected readonly pickedCount = computed(
    () => this.cardParts().filter((_, index) => this.partGiven(index).trim().length > 0).length,
  );

  protected readonly allPicked = computed(
    () => this.cardParts().length > 0 && this.pickedCount() === this.cardParts().length,
  );

  /** Chọn (hoặc gõ) đáp án cho một phần. Chưa chấm: đổi ý thoải mái. */
  protected pickPart(index: number, value: string): void {
    if (this.checked()) return;
    if (index === 0) this.given.set(value);
    else this.updateStep(index - 1, { given: value });
  }

  protected partCorrect(index: number): boolean {
    return index === 0 ? this.wasCorrect() : (this.steps()[index - 1]?.correct ?? false);
  }

  protected readonly correctParts = computed(
    () => this.cardParts().filter((_, index) => this.partCorrect(index)).length,
  );

  protected readonly cardCorrect = computed(() => this.correctParts() === this.cardParts().length);

  /**
   * Chấm cả thẻ một lượt: phần chính trước, rồi từng phần đi kèm theo thứ tự.
   *
   * `dontKnow`: nút "Không biết" của thẻ nhiều phần — phần nào đã chọn thì vẫn chấm như
   * thường, phần còn trống tính là không biết.
   */
  protected checkParts(dontKnow = false): void {
    if (this.checked() || (!dontKnow && !this.allPicked())) return;
    const mainGiven = this.given().trim() ? this.given() : '';
    const mainCorrect = this.session.answer(mainGiven, !mainGiven);
    this.wasCorrect.set(mainCorrect);
    this.checked.set(true);
    let allCorrect = mainCorrect;
    this.steps().forEach((state, step) => {
      const given = state.given.trim() ? state.given : '';
      const correct = this.session.answerFollowUp(step, given, !given);
      this.updateStep(step, { checked: true, correct });
      allCorrect &&= correct;
    });
    this.sound.verdict(allCorrect);
    this.focusAfterRender(this.nextButton);
  }

  /**
   * Enter trong một ô gõ: còn ô trống thì nhảy sang ô đó, đủ cả thì chấm. Bộ gõ tiếng
   * Nhật đang chốt chữ thì Enter là để chọn chữ, không làm gì.
   */
  protected submitPartsOnEnter(event: Event, index: number): void {
    if ((event as KeyboardEvent).isComposing) return;
    event.preventDefault();
    if (this.allPicked()) {
      this.checkParts();
      return;
    }
    const count = this.cardParts().length;
    for (let offset = 1; offset <= count; offset++) {
      const next = (index + offset) % count;
      if (!this.partGiven(next).trim()) {
        this.partInputs()[next]?.nativeElement.focus();
        return;
      }
    }
  }

  /** Lớp CSS của một lựa chọn: đang chọn (chưa chấm), hoặc đúng / sai sau khi chấm. */
  protected partStateOf(index: number, choice: string): string {
    const part = this.cardParts()[index];
    if (!part) return '';
    if (this.checked()) return choiceState(choice, part, this.partGiven(index));
    return choice === this.partGiven(index) ? 'is-active' : '';
  }

  /** Kết thúc phiên: ghi lại tiến độ rồi sang màn hình kết quả của đúng bài này. */
  protected finish(): void {
    const summary = this.session.finish();
    if (!summary) {
      // Về trang của học phần, không về trang gốc chọn học phần.
      void this.router.navigate(['/', this.course.id]);
      return;
    }

    // Lượt luyện lại câu sai không tính vào tiến độ của bài (xem `retryWrong`).
    if (!summary.config.retryWrong) this.progress.record(summary);
    const { moduleId, unitId } = summary.config;
    // replaceUrl: bấm Back ở màn kết quả thì về thẳng trang bài, không quay lại một
    // trang luyện tập mà phiên đã xong — guard cũng sẽ đẩy về đó, nhưng chậm một nhịp.
    void this.router.navigate(['/', this.course.id, moduleOf(moduleId).path, unitId, 'result'], {
      replaceUrl: true,
    });
  }

  /**
   * Đưa focus tới một phần tử SAU lượt vẽ kế tiếp: lúc gọi, phần tử đó thường chưa có
   * trong DOM — ô câu ví dụ chỉ hiện khi phần chính đã chấm, nút "Câu tiếp theo" chỉ
   * hiện khi cả thẻ đã chấm.
   *
   * Dùng `afterNextRender` chứ KHÔNG phải setTimeout(…, 0) như minano_nihongo: app này
   * bật `eventCoalescing` (xem app.config.ts) nên sau một cú bấm, Angular dồn việc vẽ
   * lại sang khung hình sau. Hẹn giờ 0ms chạy trước lúc đó, `viewChild` còn rỗng và cú
   * focus rơi vào hư không — đo được đúng như vậy ở chế độ trắc nghiệm: chấm xong câu
   * ví dụ mà nút sang câu sau không nhận focus, phải với chuột.
   *
   * preventScroll để trang không bị kéo đi khỏi khối phản hồi đang đọc.
   */
  private focusAfterRender(target: () => ElementRef<HTMLElement> | undefined): void {
    afterNextRender(() => target()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }
}

/** Ba cột của thẻ kanji "Hán Việt · On · Kun", đúng thứ tự trên thẻ chữ. */
const KANJI_PARTS: readonly MessageKey[] = ['kanji.hanViet', 'kanji.onyomi', 'kanji.kunyomi'];

/** Trạng thái một phần đi kèm trên thẻ. */
interface StepState {
  given: string;
  checked: boolean;
  correct: boolean;
}

function blankStep(): StepState {
  return { given: '', checked: false, correct: false };
}

/** Sau khi chấm: đáp án đúng luôn xanh, lựa chọn sai người học vừa bấm thì đỏ. */
function choiceState(choice: string, question: PracticeQuestion, given: string): string {
  if (choice === question.answer) return 'is-correct';
  return choice === given ? 'is-wrong' : '';
}
