import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { structureTokens } from '../../../core/grammar/grammar-structure';

/**
 * Một dòng công thức ngữ pháp, tô màu theo vai trò của từng mảnh — xem
 * `core/grammar/grammar-structure.ts`. Màu đi đôi với chú giải "Cách đọc màu" trong bảng
 * "Tóm tắt 30 giây" ở đầu trang bài ngữ pháp. Chép từ minano_nihongo.
 *
 * Template viết liền một dòng: xuống dòng giữa các <span> chèn khoảng trắng vào công thức.
 */
@Component({
  selector: 'app-grammar-structure',
  template: `@for (token of tokens(); track $index) {<span [class]="'st-' + token.kind">{{ token.text }}</span>}`,
  styles: `
    :host {
      display: inline;
    }

    .st-noun,
    .st-verb,
    .st-adj {
      padding: 0 5px;
      border-radius: 5px;
      font-weight: 700;
      font-family: var(--font-ui);
    }

    .st-noun {
      background: var(--brand-soft);
      color: var(--brand);
    }

    .st-verb {
      background: var(--danger-soft);
      color: var(--danger);
    }

    .st-adj {
      background: var(--warning-soft);
      color: var(--warning);
    }

    .st-jp {
      color: var(--accent);
      font-weight: 750;
    }

    .st-note {
      color: var(--text-muted);
      font-size: 0.86em;
      font-weight: 450;
    }

    .st-sym {
      color: var(--text-faint);
      font-weight: 500;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GrammarStructure {
  readonly text = input.required<string>();
  protected readonly tokens = computed(() => structureTokens(this.text()));
}
