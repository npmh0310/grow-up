"use client";

import { Eye, EyeOff, Inbox, MoreHorizontal, Pencil, Plus, Trash2, Copy } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  IconButton,
  Illustration,
  InlineAlert,
  Input,
  ProgressBar,
  Select,
  Sheet,
  Skeleton,
  TextLink,
  Textarea,
} from "@/components/ui";
import styles from "./Gallery.module.css";

const LONG =
  "Hoàn thành bản kế hoạch ôn luyện tiếng Anh cho kỳ thi IELTS vào tháng Sáu, gồm luyện nghe mỗi sáng và viết hai bài luận mỗi tuần";

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={`s-${title}`}>
      <div className={styles.sectionHead}>
        <h2 id={`s-${title}`} className={styles.sectionTitle}>
          {title}
        </h2>
        {text && <p className={styles.sectionText}>{text}</p>}
      </div>
      {children}
    </section>
  );
}

function Example({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className={styles.example}>
      <p className={styles.caption}>{caption}</p>
      {children}
    </div>
  );
}

export function Gallery() {
  return (
    <>
      <Section title="Minh họa dùng chung" text="Chọn theo vai trò của phần giao diện, dùng cùng một hình cho mọi loại mục tiêu.">
        <div className={styles.illustrations}>
          {([ ["energy", "Tiếp năng lượng"], ["daily", "Kế hoạch ngày"], ["short", "Chặng ngắn"], ["year", "Kế hoạch năm"], ["life", "Cuộc đời"], ["empty", "Trạng thái trống"] ] as const).map(([name, label]) => <div key={name} className={styles.artSample}><h3>{label}</h3><Illustration name={name} size={160} /></div>)}
        </div>
      </Section>
      <ButtonsSection />
      <FieldsSection />
      <ChoiceSection />
      <StatusSection />
      <FeedbackSection />
      <OverlaySection />
    </>
  );
}

function ButtonsSection() {
  const [saving, setSaving] = useState(false);
  const [submits, setSubmits] = useState(0);

  const save = () => {
    setSubmits((n) => n + 1);
    setSaving(true);
    window.setTimeout(() => setSaving(false), 1500);
  };

  return (
    <Section title="Nút và liên kết" text="Một kiểu chính, một kiểu phụ. Nút đang xử lý không nhận thêm lần bấm.">
      <div className={styles.grid}>
        <Example caption="Mặc định">
          <div className={styles.row}>
            <Button>Thêm công việc</Button>
            <Button variant="secondary">Hủy</Button>
            <Button variant="ghost">Bỏ qua</Button>
            <Button variant="danger">Xóa</Button>
          </div>
        </Example>
        <Example caption="Tắt">
          <div className={styles.row}>
            <Button disabled>Thêm công việc</Button>
            <Button variant="secondary" disabled>
              Hủy
            </Button>
          </div>
        </Example>
        <Example caption="Đang xử lý — bấm nhiều lần để thử">
          <div className={styles.row}>
            <Button loading={saving} loadingLabel="Đang xử lý…" onClick={save}>
              Gửi thử
            </Button>
          </div>
          <p className={styles.output} role="status">
            Số lần gửi: {submits}. Bản xem thử không lưu gì.
          </p>
        </Example>
        <Example caption="Nút biểu tượng và cỡ nhỏ">
          <div className={styles.row}>
            <IconButton label="Sửa" icon={<Pencil />} />
            <IconButton label="Thêm" icon={<Plus />} variant="secondary" />
            <IconButton label="Xóa" icon={<Trash2 />} disabled />
            <Button size="sm" variant="secondary">
              Xem tất cả
            </Button>
          </div>
        </Example>
        <Example caption="Nội dung dài">
          <div className={styles.narrow}>
            <Button variant="secondary" fullWidth>
              Áp dụng kế hoạch cho tất cả các tuần còn lại
            </Button>
          </div>
        </Example>
        <Example caption="Liên kết chữ">
          <p>
            Xem <TextLink href="/preview/auth/login">màn hình đăng nhập</TextLink> hoặc quay lại{" "}
            <TextLink href="/">trang đầu</TextLink>.
          </p>
        </Example>
      </div>
    </Section>
  );
}

function FieldsSection() {
  const [email, setEmail] = useState("ban@vidu");
  const [emailError, setEmailError] = useState<string | undefined>("Email chưa đúng định dạng, ví dụ ten@mien.com.");
  const [showPassword, setShowPassword] = useState(false);
  const [checked, setChecked] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    setEmailError(valid ? undefined : "Email chưa đúng định dạng, ví dụ ten@mien.com.");
    setChecked(valid ? "Email hợp lệ. Bản xem thử không gửi đi đâu." : null);
  };

  return (
    <Section title="Trường nhập" text="Nhãn luôn hiện; lỗi gắn với đúng trường và không xóa nội dung đã nhập.">
      <div className={styles.grid}>
        <Example caption="Mặc định, có gợi ý">
          <Input label="Tên công việc" hint="Viết ngắn, bắt đầu bằng động từ." placeholder="Ví dụ: Đọc 20 trang sách" />
        </Example>
        <Example caption="Bắt buộc">
          <Input label="Tên mục tiêu" required />
        </Example>
        <Example caption="Lỗi — sửa rồi bấm Kiểm tra">
          <form className={styles.form} onSubmit={submit} noValidate>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={emailError}
            />
            <div className={styles.row}>
              <Button type="submit" variant="secondary">
                Kiểm tra
              </Button>
            </div>
            <p className={styles.output} role="status">
              {checked}
            </p>
          </form>
        </Example>
        <Example caption="Tắt">
          <Input label="Múi giờ" value="Asia/Ho_Chi_Minh" disabled readOnly />
        </Example>
        <Example caption="Có nút bên trong">
          <Input
            label="Mật khẩu"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            defaultValue="matkhau-mau"
            suffix={
              <IconButton
                size="sm"
                label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                icon={showPassword ? <EyeOff /> : <Eye />}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((v) => !v)}
              />
            }
          />
        </Example>
        <Example caption="Nhãn dài">
          <Input label="Điều bạn muốn đạt được khi kết thúc chặng đường mười hai tuần tới là gì?" />
        </Example>
        <Example caption="Vùng văn bản">
          <Textarea label="Ghi chú" hint="Không bắt buộc." defaultValue={LONG} />
        </Example>
        <Example caption="Lựa chọn">
          <Select label="Mức ưu tiên" defaultValue="normal">
            <option value="high">Cao</option>
            <option value="normal">Bình thường</option>
            <option value="low">Thấp</option>
          </Select>
        </Example>
        <Example caption="Lựa chọn — lỗi và tắt">
          <div className={styles.stack}>
            <Select label="Lặp lại" defaultValue="" error="Chọn một tần suất.">
              <option value="" disabled>
                Chọn tần suất
              </option>
              <option value="daily">Hằng ngày</option>
              <option value="weekly">Hằng tuần</option>
            </Select>
            <Select label="Nhóm" disabled defaultValue="none">
              <option value="none">Cá nhân</option>
            </Select>
          </div>
        </Example>
      </div>
    </Section>
  );
}

function ChoiceSection() {
  return (
    <Section title="Ô chọn" text="Vùng bấm 44px; nhãn đi kèm, không chỉ dựa vào màu.">
      <div className={styles.grid}>
        <Example caption="Mặc định và đã chọn">
          <div>
            <Checkbox label="Đi bộ 30 phút" />
            <Checkbox label="Uống đủ nước" defaultChecked strikeWhenChecked />
          </div>
        </Example>
        <Example caption="Có gợi ý, tắt">
          <div>
            <Checkbox label="Nhắc tôi lúc 7:00" hint="Nhắc việc chưa khả dụng trong bản xem thử." disabled />
            <Checkbox label="Đã hoàn thành" defaultChecked disabled />
          </div>
        </Example>
        <Example caption="Nhãn dài">
          <Checkbox label={LONG} />
        </Example>
      </div>
    </Section>
  );
}

function StatusSection() {
  return (
    <Section title="Nhãn và tiến độ" text="Nhãn luôn có chữ; tiến độ có số và tên.">
      <div className={styles.grid}>
        <Example caption="Nhãn">
          <div className={styles.row}>
            <Badge>Bình thường</Badge>
            <Badge tone="accent">Trọng tâm</Badge>
            <Badge tone="success">Đã xong</Badge>
            <Badge tone="warning">Sắp đến hạn</Badge>
            <Badge tone="danger">Quá hạn</Badge>
          </div>
        </Example>
        <Example caption="Tiến độ">
          <div className={styles.stack}>
            <ProgressBar label="Chưa bắt đầu" value={0} max={5} valueText="0/5 việc" />
            <ProgressBar label="Đọc sách" value={3} max={5} valueText="3/5 việc" />
            <ProgressBar label="Hoàn thành" value={100} valueText="100%" />
          </div>
        </Example>
        <Example caption="Tiến độ — nhãn dài">
          <ProgressBar label={LONG} value={42} valueText="42%" />
        </Example>
      </div>
    </Section>
  );
}

function FeedbackSection() {
  const [attempts, setAttempts] = useState(0);
  return (
    <Section title="Phản hồi" text="Lỗi đặt gần nội dung và có cách thử lại; trạng thái rỗng có một hành động bắt đầu.">
      <div className={styles.grid}>
        <Example caption="Thông báo">
          <div className={styles.stack}>
            <InlineAlert role="none" title="Bản xem thử">
              Dữ liệu không được lưu khi tải lại.
            </InlineAlert>
            <InlineAlert role="none" tone="success" title="Đã ghi nhận thói quen" />
            <InlineAlert role="none" tone="warning">
              Có thay đổi chưa lưu.
            </InlineAlert>
          </div>
        </Example>
        <Example caption="Lỗi tải, có thử lại">
          <InlineAlert
            role="none"
            tone="danger"
            title="Không tải được danh sách việc"
            action={
              <Button size="sm" variant="secondary" onClick={() => setAttempts((n) => n + 1)}>
                Thử lại
              </Button>
            }
          >
            {attempts === 0
              ? "Kiểm tra kết nối rồi thử lại."
              : `Đã thử lại ${attempts} lần. Đây là lỗi mẫu nên vẫn không tải được.`}
          </InlineAlert>
        </Example>
        <Example caption="Thông báo — nội dung dài">
          <InlineAlert role="none" tone="info" title={LONG}>
            {LONG}
          </InlineAlert>
        </Example>
        <Example caption="Trạng thái rỗng">
          <EmptyState
            icon={<Inbox />}
            title="Chưa có công việc nào hôm nay"
            description="Thêm một việc nhỏ để bắt đầu ngày."
            action={<Button size="sm">Thêm công việc</Button>}
          />
        </Example>
        <Example caption="Đang tải">
          <Skeleton lines={3} />
        </Example>
      </div>
    </Section>
  );
}

function OverlaySection() {
  const [dirty, setDirty] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [lastAction, setLastAction] = useState<string | null>(null);

  return (
    <Section
      title="Hộp thoại, ngăn kéo và menu"
      text="Focus nằm trong lớp nổi khi mở và trở về nút đã mở khi đóng. Escape đóng khi không có thay đổi chưa lưu."
    >
      <div className={styles.grid}>
        <Example caption="Hộp thoại">
          <div className={styles.row}>
            <Dialog
              open={dialogOpen}
              onOpenChange={(open) => {
                setDialogOpen(open);
                if (!open) setDirty(false);
              }}
              trigger={<Button variant="secondary">Mở hộp thoại</Button>}
              title="Đổi tên mục tiêu"
              description="Thay đổi trong bản xem thử không được lưu."
              dismissible={!dirty}
              footer={
                <>
                  <DialogClose asChild>
                    <Button variant="secondary">{dirty ? "Bỏ thay đổi" : "Hủy"}</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button>Xong</Button>
                  </DialogClose>
                </>
              }
            >
              <div className={styles.form}>
                <Input label="Tên mục tiêu" defaultValue="Chạy 10 km" onChange={() => setDirty(true)} />
                {dirty && (
                  <InlineAlert tone="warning">Có thay đổi chưa lưu: Escape và bấm ra ngoài tạm thời không đóng.</InlineAlert>
                )}
              </div>
            </Dialog>
          </div>
        </Example>
        <Example caption="Ngăn kéo (sheet)">
          <div className={styles.row}>
            <Sheet
              side="right"
              trigger={<Button variant="secondary">Mở ngăn kéo</Button>}
              title="Chi tiết công việc"
              description="Ví dụ nội dung dài trong ngăn kéo."
            >
              <div className={styles.stack}>
                <p>{LONG}</p>
                <Checkbox label="Đánh dấu là việc trọng tâm" />
                <Textarea label="Ghi chú" />
              </div>
            </Sheet>
          </div>
        </Example>
        <Example caption="Menu thao tác">
          <div className={styles.row}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <IconButton label="Thao tác với công việc" icon={<MoreHorizontal />} variant="secondary" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem icon={<Pencil />} onSelect={() => setLastAction("Sửa")}>
                  Sửa
                </DropdownMenuItem>
                <DropdownMenuItem icon={<Copy />} onSelect={() => setLastAction("Nhân bản")}>
                  Nhân bản
                </DropdownMenuItem>
                <DropdownMenuItem icon={<Plus />} hint="Chưa khả dụng" disabled>
                  Thêm vào mục tiêu
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem icon={<Trash2 />} tone="danger" onSelect={() => setLastAction("Xóa")}>
                  Xóa
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <p className={styles.output} role="status">
            {lastAction ? `Đã chọn “${lastAction}”. Bản xem thử không thay đổi dữ liệu.` : "Chưa chọn thao tác."}
          </p>
        </Example>
      </div>
    </Section>
  );
}
