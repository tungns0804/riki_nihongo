import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { LanguageStore } from '../../../core/i18n/language-store';
import { KanjiDictionary } from '../../../core/services/kanji-dictionary';

/**
 * Bấm vào chữ Hán to trên thẻ: chữ đó ghép từ những bộ phận nào.
 *
 *   亻 NHÂN ĐỨNG (người)  +  士 SĨ (kẻ sĩ)
 *
 * Chữ kết quả không lặp lại trong khung: nó đang in to ngay phía trên.
 *
 * Chỉ tách một tầng, như cách sách dạy chữ: 優 = 亻 + 憂, không bẻ tiếp 憂 ra năm nét.
 * Bộ phận nào cũng là một chữ có thẻ thì người học thường đã gặp, nhìn âm Hán Việt là
 * nhớ ra; bộ thủ thì đọc tên bộ. Dữ liệu cấu tạo lấy từ KanjiVG.
 */
@Component({
  selector: 'app-kanji-composition',
  template: `
    <section class="composition" [attr.aria-label]="t('composition.title')">
      <span class="composition-label">{{ t('composition.title') }}</span>
      @if (!dictionary.ready()) {
        <p class="muted small">{{ t('breakdown.loading') }}</p>
      } @else if (parts() === null) {
        <p class="muted small">{{ t('composition.unknown') }}</p>
      } @else if (parts()!.length === 0) {
        <p class="muted small">{{ t('composition.single') }}</p>
      } @else {
        <div class="equation">
          @for (part of parts()!; track $index; let last = $last) {
            <div class="tile">
              <span class="jp tile-char">{{ part.char }}</span>
              @if (part.info; as info) {
                <span class="tile-name">{{ info.name }}</span>
                @if (info.meaning) {
                  <span class="tile-meaning">{{ info.meaning }}</span>
                }
              }
            </div>
            @if (!last) {
              <span class="op" aria-hidden="true">+</span>
            }
          }
        </div>
        <p class="credit">{{ t('composition.credit') }}</p>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .composition {
      display: flex;
      flex-direction: column;
      gap: var(--sp-2);
      padding: var(--sp-3);
      border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--border));
      border-radius: var(--radius);
      background: var(--accent-soft);
      animation: rise-in 0.2s var(--ease) backwards;
    }

    .composition p {
      margin: 0;
    }

    .composition-label {
      color: var(--accent);
      font-size: var(--fs-xs);
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }

    .equation {
      display: flex;
      align-items: stretch;
      gap: var(--sp-2);
    }

    .tile {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      flex: 1 1 0;
      justify-content: center;
      min-width: 0;
      padding: 8px 6px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--bg-elevated);
      text-align: center;
    }

    .tile-char {
      font-size: 2rem;
      font-weight: 600;
      line-height: 1.15;
    }

    .tile-name {
      color: var(--accent);
      font-size: var(--fs-sm);
      font-weight: 700;
    }

    .tile-meaning {
      overflow-wrap: anywhere;
      color: var(--text-muted);
      font-size: var(--fs-xs);
      line-height: 1.35;
    }

    .op {
      align-self: center;
      color: var(--accent);
      font-size: var(--fs-lg);
      font-weight: 700;
    }

    .credit {
      color: var(--text-muted);
      font-size: 0.7rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanjiComposition {
  protected readonly dictionary = inject(KanjiDictionary);
  private readonly lang = inject(LanguageStore);
  protected readonly t = this.lang.t.bind(this.lang);

  readonly char = input.required<string>();
  /** Âm Hán Việt và nghĩa của chính chữ, lấy từ thẻ đang mở. */
  readonly hanViet = input('');
  readonly meaning = input('');

  /** null = chưa có dữ liệu cấu tạo; [] = chữ đơn. */
  protected readonly parts = computed(() => {
    const parts = this.dictionary.lookup(this.char())?.parts ?? null;
    return parts === null
      ? null
      : parts.map((char) => ({ char, info: this.dictionary.partInfo(char) }));
  });

  constructor() {
    void this.dictionary.load();
  }
}
