<p align="right">
  <a href="README.md">English</a> | <b>Tiếng Việt</b>
</p>

<p align="center">
  <img src="src/icons/icon-128.png" alt="Icon CIE — Cursor Invert Everywhere" width="96"/>
</p>

<h1 align="center">CIE — Cursor Invert Everywhere</h1>

<p align="center">
  Extension trình duyệt Manifest V3 cho cả <b>Chromium &amp; Firefox</b> mang khả năng <b>đảo màu con trỏ XOR từng pixel chuẩn Windows</b> lên mọi trang web — không bao giờ còn cảnh con trỏ bị hòa vào nền sáng, nền tối hay video.
</p>

---

## Vì sao cần CIE?

Con trỏ đảo màu phần cứng 1bpp XOR (`~ScreenColor`) của Windows hoạt động tốt trên ứng dụng desktop, nhưng khi đưa chuột vào trình duyệt tăng tốc GPU, CSS web hoặc lớp dựng hình của trình duyệt thường làm mất hiệu ứng XOR khiến con trỏ bị chìm lẫn vào nền trang web.

**CIE** dựng một lớp con trỏ vector `#FFFFFF` thuần độ trễ cực thấp gắn trực tiếp lên gốc tài liệu với `mix-blend-mode: difference` (`|nền - 255| = 255 - nền`), tái tạo chính xác phép đảo màu XOR của Windows trên nền trắng, đen, dải màu, video, Shadow DOM, iframe và chế độ toàn màn hình.

## Tính năng chính

- **Đảo màu XOR chuẩn từng pixel** — Khi cắt ngang ranh giới trắng/đen, nửa trên nền trắng tự đen, nửa trên nền đen tự trắng cùng lúc.
- **Mượt 144Hz–240Hz+** — Dùng `pointerrawupdate` / `pointermove` kết hợp `translate3d` tăng tốc GPU.
- **Tự nhận diện trạng thái con trỏ web** — Dò `cursor` CSS đồng bộ không nháy hình + hỗ trợ Shadow DOM (`default`, `pointer`, `text`, `crosshair`, `move`, `grab`, đủ các trục `resize`, `not-allowed`, `help`, `zoom`, `wait`/`progress` xoay mượt).
- **6 bộ kiểu con trỏ tích hợp** — `Windows Invert`, `Proximity Cross`, `Proximity Dot (·)`, `Proximity Square (▪)`, `CrossPlus` và `Crossquare`.
- **Tuỳ biến linh hoạt** — Kéo cỡ `16–96 px`, tuỳ chọn **Viền cứu nền xám 50% (`#808080`)**, bật/tắt theo từng trang web, phím tắt toàn cục `Alt+Shift+I`, tuỳ chọn giữ nguyên con trỏ `url()` riêng của web game/Figma, giao diện popup song ngữ **VI / EN** theo chủ đề Sáng/Tối hệ thống kèm khung xem thử XOR trực tiếp.
- **Hỗ trợ Fullscreen & Iframe** — Tự chuyển vào `document.fullscreenElement` (dùng `moveBefore()` có fallback an toàn) và ẩn sạch con trỏ dư khi rời khung hình.

---

## Hướng dẫn cài đặt

### Chromium (Chrome, Edge, Brave, Opera, Vivaldi, Arc)
1. Mở `chrome://extensions` (hoặc `edge://extensions`).
2. Bật **Developer mode (Chế độ nhà phát triển)**.
3. Chọn **Load unpacked (Tải tiện ích đã giải nén)** và trỏ tới thư mục `CIE/dist/chromium/`.

*(Muốn bật luôn cho tệp HTML cục bộ như `test-playground.html`, hãy bật **Allow access to file URLs** trong chi tiết tiện ích CIE.)*

### Firefox (Firefox 109+, Zen, LibreWolf, Floorp)
1. Mở `about:debugging#/runtime/this-firefox`.
2. Chọn **Load Temporary Add-on…** và chọn `CIE/dist/firefox/manifest.json` (hoặc tệp đóng gói `CIE/dist/CIE-firefox-v1.0.0.xpi`).

### Tự build & kiểm thử từ mã nguồn
Yêu cầu Node.js 18+ (chỉ cần Python + Pillow nếu muốn xuất lại icon PNG):

```powershell
node scripts/build.mjs
node scripts/test-cie.mjs
```

Mở [test-playground.html](test-playground.html) trên trình duyệt bất kỳ để trải nghiệm ngay khả năng đảo màu XOR trên nền trắng, đen, ranh giới 50/50, bàn cờ, dải màu RGB, xám `#808080`, Shadow DOM và toàn màn hình.

---

## Hệ sinh thái Cross Series

[WCH](https://github.com/dotarma/WCH) · [proximity](https://github.com/dotarma/proximity) · [cross-special](https://github.com/dotarma/cross-special) · [crossplus](https://github.com/dotarma/crossplus) · [hyphencross](https://github.com/dotarma/hyphencross)

Giấy phép **MIT** — [LICENSE.vi.md](LICENSE.vi.md) | [LICENSE.md](LICENSE.md).
