# Định dạng bài kanji

File `kanji.txt`, mỗi dòng một chữ:

```
CHỮ,ÂM HÁN VIỆT,NGHĨA,ÂM ON,ÂM KUN,SỐ NÉT|TỪ GHÉP (CÁCH ĐỌC)=NGHĨA;TỪ GHÉP…
```

- Nhiều **âm On** hoặc **âm Kun** ngăn nhau bằng dấu `・` (dấu chấm giữa của tiếng
  Nhật), không dùng dấu phẩy vì dấu phẩy đã là dấu ngăn cột.
- Chỗ ngắt trong âm Kun viết bằng dấu chấm như từ điển: `けわ.しい`.
- **Từ ghép** viết sau dấu `|`, các từ ngăn nhau bằng `;`.
- Số nét để trống thì không hiện huy hiệu số nét.

Ví dụ:

```
険,HIỂM,hiểm/ nguy hiểm,ケン,けわ.しい,11|危険 (きけん)=nguy hiểm;保険 (ほけん)=bảo hiểm
```

### Cách nhớ và câu ví dụ (tuỳ chọn)

Dưới dòng của một chữ được viết thêm các dòng phụ, giống khối từ vựng:

```
賃,NHẪM,thuê,チン,,|賃金 (ちんぎん)=tiền lương, tiền công;家賃 (やちん)=tiền thuê nhà
覚: Dùng tiền (貝) để THUÊ người có trách nhiệm (任) về làm việc.
・東京は家賃が高い。| Ở Tokyo tiền thuê nhà đắt.
読: とうきょうはやちんがたかい。
注: N2
```

| Dòng | Là gì |
| --- | --- |
| `覚: …` | Câu chuyện cách nhớ của chữ — hiện trong khung "Cách nhớ" trên thẻ |
| `・câu \| bản dịch` | Một câu ví dụ (bắt đầu bằng `・` hoặc `-`), bản dịch sau dấu `\|` |
| `読: …` | Cách đọc CẢ CÂU bằng kana của câu ví dụ ngay trên; còn chữ Hán là bộ sinh báo cảnh báo |
| `注: …` | Chú thích của câu ví dụ ngay trên (cấp độ N2, từ cứng / mềm…) |

Cột NGHĨA không được chứa dấu phẩy (dấu phẩy là dấu ngăn cột): nhiều nghĩa thì ngăn bằng
`/` như `hiểm/ nguy hiểm`.

## Nguồn và cách chép

Nguồn là **thẻ kanji** của từng "Bài N" trong phần KANJI trên website Riki, lấy từ ảnh
chụp màn hình. Cách chuẩn hoá: âm On viết katakana, chỗ ngắt đuôi âm Kun viết `.`,
nhiều âm ngăn bằng `・`, thẻ thiếu gì thì để trống.

Màn hình DANH SÁCH của website chỉ hiện chữ, âm Hán Việt, 音 và 訓; nghĩa của chữ, số nét
và từ ghép nằm sau nút "Tham khảo" — mở thẻ chi tiết để chép đủ.

## Các bài

Bài học của Riki (Bài 26…) là học phần riêng, kanji của bài nằm ở
`data-source/bai-<số bài>/kanji/` — mục "Kanji - Hiền sensei" trên web Riki. Nguồn là bản
PDF "Kanji mới" của buổi (`kanji-moi-bai-26-1.pdf` → thư mục `01-phan-1`, tên "Kanji mới ·
Phần 1"). PDF không in nghĩa riêng của chữ và số nét nên hai cột đó để trống.

| Thư mục                       | Tên                | Nội dung                                          |
| ----------------------------- | ------------------ | ------------------------------------------------- |
| `n4-bai-26/kanji/01-phan-1`      | Kanji mới · Phần 1 | 8 chữ: 家 族 兄 弟 姉 妹 私 育                      |
| `n4-bai-27/kanji/01-phan-1`      | Kanji mới · Phần 1 | 8 chữ: 部 屋 広 低 緑 静 近 遠 (`kanji-bai-271.pdf`) |
| `n5-bai-hoc/kanji/04-buoi-4`          | Buổi 4 · Thời gian | 5 chữ: 日 月 火 水 木 (khoá Online N5 – Kanji, chữ 16–20) |
| `n5-bai-hoc/kanji/11-buoi-11`         | Buổi 11 · Vị trí 1 | 5 chữ: 上 下 右 左 中 (khoá Online N5 – Kanji, chữ 51–55) |
| `n5-bai-hoc/kanji/12-buoi-12`         | Buổi 12 · Vị trí 2 | 5 chữ: 後 前 外 入 出 (khoá Online N5 – Kanji, chữ 56–60) |
| `n5-bai-hoc/kanji/13-buoi-13`         | Buổi 13            | bài giữ chỗ — chờ PDF; đã có bài con `13-buoi-13-trac-nghiem` (20 câu 東 西 南 北 方) |
| `n5-bai-hoc/kanji/14-buoi-14`         | Buổi 14 · Bộ phận  | 5 chữ: 口 目 耳 手 足 (khoá Online N5 – Kanji, chữ 66–70) |
| `n5-bai-hoc/kanji/25-buoi-25`         | Buổi 25 · Các chữ khác | 5 chữ: 毎 回 午 同 立 (khoá Online N5 – Kanji, chữ 121–125) |

Kanji N5 nằm trong học phần chung `n5`, nguồn là PDF "Khoá học Online N5 – Kanji" chia theo
buổi: mỗi buổi một bài, thư mục và `order` theo số buổi (`11-buoi-11`, order 11) để các buổi
thêm sau tự xếp đúng chỗ. PDF có in "Ý nghĩa" nên cột nghĩa có chữ; số nét điền theo từ điển.

`meta.json` của mỗi bài ghi `description` là một dòng **tóm tắt bài học gì** — trang bài
hiện nó ngay dưới tên bài, nên đọc một dòng đó là biết bài gồm những chữ nào và chúng
giống nhau ở đâu.

## Bài tập về nhà

BTVN là bài **con** của một bài kanji, đúng như BTVN bên phần Từ vựng: `meta.json` khai
`"kind": "test"` và `"parent"` là id bài mẹ, file dữ liệu tên `test.json`. Bài con không
hiện ở danh sách phần KANJI mà hiện thành một nút trên trang bài mẹ, và breadcrumb đi qua
bài mẹ. Cách viết câu hỏi (`promptReading`, `choicesVietnamese`, `choiceNotes`…) xem mục
"Bài tập về nhà" trong README ở gốc dự án.

Bài kanji không chia cụm như bài từ vựng nên `"group"` để trống: một bài mẹ, một BTVN.

Bài mới thì tạo thư mục `02-bai-2/` gồm `meta.json` (`"name": "Bài 2"`, `"order": 2`) và
`kanji.txt`, rồi chạy `npm run generate`.
