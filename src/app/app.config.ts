import {
  ApplicationConfig,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  RouterFeatures,
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withHashLocation,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';

import { routes } from './app.routes';
import { AppTitleStrategy } from './core/app-title';
import { migrateRikiN4Progress } from './core/services/n4-migration';
import { migrateN5Split } from './core/services/n5-split-migration';

/** Trang đang được mở trực tiếp từ ổ đĩa (double-click index.html) chứ không qua web server. */
const isFileProtocol = typeof location !== 'undefined' && location.protocol === 'file:';

const routerFeatures: RouterFeatures[] = [
  withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
  // Chuyển trang mờ dần thay vì cắt phụt (kiểu ở styles.css, "Chuyển trang"). Trình duyệt
  // chưa hỗ trợ View Transitions thì tự bỏ qua, điều hướng vẫn như cũ.
  withViewTransitions({ skipInitialTransition: true }),
  // Tham số đường dẫn (:id) và `data` của route vào thẳng input của component, nên
  // component không phải tự inject ActivatedRoute rồi bóc từng trường ra.
  withComponentInputBinding(),
  // file:// không dùng được History pushState, phải định tuyến bằng dấu #.
  // Khi chạy qua web server thì vẫn giữ URL sạch như bình thường.
  ...(isFileProtocol ? [withHashLocation()] : []),
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Tiến độ đã học bên riki_n4 (đã gộp vào đây) → mã học phần mới. Chạy một lần, trước
    // khi store nào đọc localStorage.
    provideAppInitializer(migrateRikiN4Progress),
    // Rồi tách học phần chung `n5-bai-hoc` thành từng bài N5 — phải chạy SAU bước trên.
    provideAppInitializer(migrateN5Split),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, ...routerFeatures),
    provideHttpClient(withFetch()),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
  ],
};
