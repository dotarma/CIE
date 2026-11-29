<p align="right">
  <a href="README.md">English</a> | <b>Tiếng Việt</b>
</p>

<p align="center">
  <img src="src/icons/icon-128.png" alt="Icon CIE — Cursor Invert Everywhere" width="96"/>
</p>

<h1 align="center">CIE — Cursor Invert Everywhere</h1>

<p align="center">
  Extension trình duyệt Manifest V3 cho cả <b>Chromium &amp; Firefox</b> — <b>giữ nguyên 100% con trỏ Windows thật</b> (không vẽ con trỏ giả) và đảo màu nền trang web ngay dưới đầu chuột mọi nơi bằng <code>backdrop-filter: invert()</code> tăng tốc GPU.
</p>

---

## Vì sao dùng CIE?

Trình duyệt hiện đại tách biệt con trỏ phần cứng của hệ điều hành khỏi lớp trộn màu CSS của trang web, nên con trỏ sáng/tối hoặc con trỏ tuỳ chỉnh rất dễ bị hòa vào nền web cùng màu.

**CIE** không bao giờ ẩn con trỏ thật (`cursor: none`) hay vẽ con trỏ giả đè lên. Thay vào đó, CIE tạo một vùng **`backdrop-filter: invert(1)`** siêu nhẹ bám sát ngay dưới đầu chuột thật của bạn trên nền trắng, đen, dải màu, video, iframe và toàn màn hình — giúp con trỏ thật luôn nổi bật trên mọi bề mặt.

## Tính năng chính

- **Không con trỏ giả** — Giữ trọn con trỏ Windows thật của bạn (Proximity, CrossPlus, Crossquare hay mặc định Windows) với độ nhạy phần cứng nguyên bản.
- **Đảo màu GPU từng pixel** — Dùng `backdrop-filter: invert(1)` (`255 - RGB`) bám mượt 144Hz–360Hz qua `pointerrawupdate` / `pointermove` + `translate3d`.
- **Tuỳ chỉnh tối giản** — Hình dạng vùng đảo màu (`Tròn`, `Vuông`, `Bo góc`), cỡ `16–128 px`, cường độ `25–100%`, làm mềm mép viền, bật/tắt theo từng trang web và phím tắt `Alt+Shift+I`.
- **Mặc định Tiếng Anh + Song ngữ EN/VI chuẩn `_locales`** — Tích hợp sẵn `_locales/en` & `_locales/vi` cho Chrome/Firefox và nút đổi nhanh **EN / VI** trong popup kèm khung xem thử trực tiếp.
- **Hỗ trợ Fullscreen & Iframe** — Tự chuyển vào `document.fullscreenElement` (dùng `moveBefore()` có fallback an toàn) và ẩn sạch khi chuột rời khung hình.

---

## Hướng dẫn cài đặt

### Chromium (Chrome, Edge, Brave, Opera, Vivaldi, Arc)
1. Mở `chrome://extensions` (hoặc `edge://extensions`).
2. Bật **Developer mode (Chế độ nhà phát triển)**.
3. Chọn **Load unpacked (Tải tiện ích đã giải nén)** và chọn thư mục `CIE/dist/chromium/`.

*(Muốn bật luôn cho tệp HTML cục bộ như `test-playground.html`, bật **Allow access to file URLs** trong chi tiết tiện ích CIE.)*

### Firefox (Firefox 109+, Zen, LibreWolf, Floorp)
1. Mở `about:debugging#/runtime/this-firefox`.
2. Chọn **Load Temporary Add-on…** và chọn `CIE/dist/firefox/manifest.json` (hoặc `CIE/dist/CIE-firefox-v1.1.0.xpi`).

### Tự build & kiểm thử từ mã nguồn
Yêu cầu Node.js 18+:

```powershell
node scripts/build.mjs
node scripts/test-cie.mjs
```

Mở [test-playground.html](test-playground.html) trên trình duyệt bất kỳ để thử ngay vùng đảo màu bám con trỏ thật trên nền trắng, đen, ranh giới 50/50, bàn cờ, dải màu RGB, xám `#808080` và toàn màn hình.

---

## Hệ sinh thái Cross Series

[WCH](https://github.com/dotarma/WCH) · [proximity](https://github.com/dotarma/proximity) · [cross-special](https://github.com/dotarma/cross-special) · [crossplus](https://github.com/dotarma/crossplus) · [hyphencross](https://github.com/dotarma/hyphencross)

Giấy phép **MIT** — [LICENSE.vi.md](LICENSE.vi.md) | [LICENSE.md](LICENSE.md).
