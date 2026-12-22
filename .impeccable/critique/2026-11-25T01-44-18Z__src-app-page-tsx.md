---
target: "Review tổng thể Grow Up: UI vẫn quá AI"
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/Users/nguyenphuocminhhieu/workspace/personal/grow-up/src/app/page.tsx"
target_fingerprint: "sha256:b008baf24aaedbf075d4e28ab87438272d61e13cecc31c35a2084d147300b0b7"
target_path: /Users/nguyenphuocminhhieu/workspace/personal/grow-up/src/app/page.tsx
timestamp: 2026-11-25T01-44-18Z
slug: src-app-page-tsx
---
Method: dual-agent (A: critique_design_a · B: critique_evidence_b)

UI vẫn có cảm giác template. Bản hiện tại sạch và nhất quán hơn, nhưng chưa có cá tính riêng. Bỏ card và giảm trang trí giúp bớt rối; bố cục vẫn là sidebar, tiêu đề nhỏ, progress bar, checklist và đường kẻ ngang quen thuộc.

| Khía cạnh | Điểm |
|---|---:|
| Cá tính thị giác | 4/10 |
| Khả năng tạo động lực | 4/10 |
| Độ nhất quán, hoàn thiện thị giác | 6/10 |
| Khả năng sử dụng theo Nielsen | 27/40 |

27/40 nghĩa là dùng được nhưng còn nhiều điểm cần cải thiện; không có nghĩa thiết kế đã đẹp. Cảm giác “AI” là an toàn, đồng đều và dễ thay tên thành ứng dụng khác, không phải kết luận về công cụ tạo ra nó.

Điểm nên giữ: xanh hiện tại và nền dịu; tiếng Việt tự nhiên; tiến độ km/trang sách tách đúng khỏi dấu tích. Giữ năm mục điều hướng đã chốt.

## Vấn đề ưu tiên

1. P1 — Trang chủ chưa có điểm nhìn chính. Hai chặng bằng nhau, tiêu đề gần cùng độ nổi, checklist chiếm phần lớn màn hình. Người dùng phải tự quyết định điều quan trọng. HomeOverview.tsx và Home.module.css cần một cụm rõ: đích đến → đang ở đâu → bước tiếp theo; chặng còn lại làm phụ. Giữ câu tiếp năng lượng đầu trang và chữ gọn. Hướng: $impeccable shape → $impeccable layout.
2. P1 — Làm xong việc chưa cảm thấy tiến gần mục tiêu. Chặng và hành động tách nhau; đánh dấu chỉ đổi gạch chữ và bộ đếm. TodayView.tsx hiển thị mục tiêu đọc sách cố định khi làm việc chạy bộ. Đưa bước tiếp theo sát chặng liên quan, giữ ngữ cảnh khi sang Hôm nay, phản hồi ngắn về đóng góp vừa làm; không cộng giả km/sách. Hướng: $impeccable clarify → $impeccable delight.
3. P2 — Hôm nay mobile còn theo thứ tự desktop. Thói quen sau danh sách và form thêm; Home dùng checkbox, Today dùng Ghi nhận. Đưa việc ưu tiên và thói quen đến hạn trước nhập liệu phụ, thống nhất cách hoàn thành. Hướng: $impeccable adapt.
4. P2 — Năm nay/Cuộc đời nói nhiều hơn thể hiện. Mô tả trang, icon, khung nền nhạt, lời động viên, empty state lặp thông điệp (Planning.module.css, LifeList.tsx), tạo cảm giác bộ kit. Giữ một lời mời hữu ích và một hành động; để mục tiêu/mong muốn cá nhân là nội dung chính. Hướng: $impeccable distill.
5. P2 — Công cụ demo chen vào sản phẩm. Sidebar có gallery/component/auth; ghi nhanh có lựa chọn chưa dùng được; Today có bộ đổi trạng thái thử (nav.ts, AppShell.tsx). Gom công cụ xem thử riêng, đưa hành động chính thẳng đến chức năng hoạt động. Hướng: $impeccable quieter.

Không có P0; hai P1.

## Nielsen — Operate

| Tiêu chí | /4 | Nhận xét |
|---|---:|---|
| Trạng thái hệ thống | 3 | Có bộ đếm, tiến độ; hoàn thành còn nhạt |
| Gần ngôn ngữ đời thường | 3 | Nhãn dễ hiểu; quan hệ chặng cần tự suy ra |
| Chủ động và quay lại | 2 | Bỏ tích được; xóa chưa có hoàn tác |
| Nhất quán | 3 | Đồng bộ; thao tác thói quen khác nhau |
| Ngăn lỗi | 3 | Kiểm tra nhập liệu; xóa thiếu hoàn tác |
| Nhận biết thay vì ghi nhớ | 3 | Có gợi ý; vẫn phải nối việc với mục tiêu |
| Hiệu quả thao tác | 2 | Ưu tiên trong menu; thói quen mobile sâu |
| Tối giản | 3 | Ít nhiễu nhưng phân cấp yếu, lời dẫn lặp |
| Nhận biết và sửa lỗi | 3 | Có báo lỗi; thiếu khôi phục mục xóa |
| Hướng dẫn | 2 | Chưa rõ cuộc đời → năm → ngày |
| Tổng | 27/40 | Chấp nhận được, cần cải thiện đáng kể |

Tải nhận thức vừa: điểm tập trung, chia nhóm, phân cấp chưa đạt. Người mới chưa rõ bắt đầu đâu; người dùng điện thoại tìm thói quen sâu; người quen app mất thêm thao tác để ưu tiên/nhập nhanh. Cảm xúc từ êm, dễ nhìn sang quản lý danh sách; chưa cảm thấy hôm nay đi thêm một đoạn hoặc đủ rồi có thể nghỉ.

Chi tiết nhỏ: dùng Trang chủ thay Home; sửa chỉ dẫn form phía trên khi form ở dưới; rút tên mục tiêu lặp; thêm hoàn tác xóa mong muốn.

## Detector

Quét một lần: 6 findings, 5 advisory + 1 warning, không lỗi blocking.
| Quy tắc | Số | Vị trí |
|---|---:|---|
| design-system-radius | 4 advisory | src/components/layout/AppShell.module.css:85; layout/Header.module.css:21; ui/Button.module.css:129; ui/Field.module.css:153 |
| design-system-color | 1 advisory | src/components/ui/Dialog.module.css:5 |
| layout-transition | 1 warning | src/components/ui/Status.module.css:71 |

Radius8 đã được DESIGN.md cho phép trong văn bản, là false positive; radius4 và backdrop chủ yếu lệch tài liệu. Transition width thật nhưng chưa đo chứng minh giật. Không ưu tiên hơn trải nghiệm.

Hướng: giữ xanh, chữ gọn, năm mục điều hướng; thiết kế quanh liên hệ mục tiêu và bước hôm nay. Thêm bóng, bo góc, animation chưa giải quyết template.

Câu hỏi thiết kế: Sau10 giây Home, việc cần làm có rõ chưa? Bỏ logo/màu, chi tiết nào nhận ra Grow Up? Hoàn thành việc có cho cảm giác đi thêm một đoạn?
