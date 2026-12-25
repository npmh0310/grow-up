"use client";

import { Copy } from "lucide-react";
import { useState, type ReactElement } from "react";
import { Button, Dialog } from "@/components/ui";
import { readHealth, type HealthInfo } from "@/store/health";
import { formatDay, formatNumber } from "@/store/model";
import { useNet, useStore } from "@/store/StoreProvider";
import styles from "./ProfileSheet.module.css";

/** How to let an iPhone Shortcut send the day's steps here. */
export function HealthDialog({ trigger }: { trigger: ReactElement }) {
  const { notify, fail } = useStore();
  const { sync } = useNet();
  const [info, setInfo] = useState<HealthInfo | null>(null);

  const load = async (open: boolean) => {
    if (!open || !sync.code) return;
    const found = await readHealth(sync.code).catch(() => null);
    if (found) setInfo(found); else fail("Chưa lấy được liên kết, kiểm tra mạng rồi mở lại nhé.");
  };
  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); notify("Đã chép liên kết."); }
    catch { fail("Máy không cho chép, bạn thử lại nhé."); }
  };
  const last = info?.days[0];

  return <Dialog title="Số bước từ iPhone" trigger={trigger} onOpenChange={(open) => void load(open)}
    description="iPhone tự gửi số bước mỗi ngày, thói quen đủ bước sẽ tự tick. Cài một lần trong app Phím tắt.">
    {!sync.code
      ? <p className={styles.note}>Bạn cần tạo mã ở “Đồng bộ các máy” trước, rồi quay lại đây.</p>
      : <div className={styles.sync}>
          <ol className={styles.steps}>
            <li>Bấm nút dưới để chép liên kết.</li>
            <li>Mở <b>Phím tắt</b> → <b>Tự động hóa</b> → dấu <b>+</b> → <b>Thời gian trong ngày</b>. Chọn giờ tối bạn hay cầm máy, lặp hằng ngày, <b>Chạy ngay</b>.</li>
            <li>Thêm tác vụ <b>Tìm mẫu sức khỏe</b> (Find Health Samples): loại <b>Bước</b>, ngày bắt đầu là <b>hôm nay</b>, nhóm theo <b>Ngày</b>.</li>
            <li>Thêm tác vụ <b>Lấy nội dung của URL</b> (Get Contents of URL). Dán liên kết, rồi chèn kết quả ở bước 3 vào ngay sau dấu <b>=</b> cuối.</li>
            <li>Bấm chạy thử một lần và cho phép đọc Sức khỏe.</li>
          </ol>
          <Button disabled={!info} onClick={() => void copy(`${location.origin}/api/health/send?ma=${info!.sender}&buoc=`)}><Copy size={18} aria-hidden="true" />Chép liên kết</Button>
          <p className={styles.note} role="status">{last
            ? `Lần gần nhất: ${formatDay(last.day)}, ${[last.steps !== null && `${formatNumber(last.steps)} bước`, last.km !== null && `${formatNumber(last.km)} km`].filter(Boolean).join(", ")}.`
            : "Chưa nhận được số nào."}</p>
          <p className={styles.note}>Muốn gửi cả quãng đường: thêm một tác vụ tìm mẫu loại <b>Quãng đường đi bộ + chạy</b>, rồi gõ <b>&amp;km=</b> và chèn kết quả vào cuối liên kết.</p>
          <p className={styles.note}>Lúc khóa máy, iPhone thường không cho đọc Sức khỏe. Liên kết này chỉ gửi được số vào, không xem được dữ liệu của bạn.</p>
        </div>}
  </Dialog>;
}
