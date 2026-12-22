"use client";

import { Eye, EyeOff } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { AuthLayout } from "@/components/layout";
import { Button, IconButton, InlineAlert, Input, TextLink } from "@/components/ui";

export type AuthMode = "login" | "register" | "forgot-password" | "reset-password" | "verify-email";

type Errors = Partial<Record<"email" | "password" | "confirm", string>>;

const base = "/preview/auth";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const copy: Record<AuthMode, { title: string; description: string; submit: string }> = {
  login: { title: "Đăng nhập", description: "Quay lại kế hoạch của bạn.", submit: "Đăng nhập" },
  register: { title: "Tạo tài khoản", description: "Bắt đầu theo dõi mục tiêu và việc mỗi ngày.", submit: "Tạo tài khoản" },
  "forgot-password": {
    title: "Quên mật khẩu",
    description: "Nhập email của bạn để nhận hướng dẫn đặt lại mật khẩu.",
    submit: "Gửi hướng dẫn",
  },
  "reset-password": { title: "Đặt lại mật khẩu", description: "Chọn mật khẩu mới cho tài khoản.", submit: "Đặt lại mật khẩu" },
  "verify-email": { title: "Xác minh email", description: "Mở liên kết xác minh trong email để kích hoạt tài khoản.", submit: "" },
};

function validate(mode: AuthMode, v: { email: string; password: string; confirm: string }): Errors {
  const e: Errors = {};
  if (mode !== "reset-password") {
    if (!v.email.trim()) e.email = "Nhập email của bạn.";
    else if (!EMAIL.test(v.email.trim())) e.email = "Email chưa đúng định dạng, ví dụ ten@example.com.";
  }
  if (mode === "login" || mode === "register" || mode === "reset-password") {
    if (!v.password) e.password = mode === "login" ? "Nhập mật khẩu." : "Nhập mật khẩu mới.";
    else if (mode !== "login" && v.password.length < 8) e.password = "Mật khẩu cần ít nhất 8 ký tự.";
  }
  if (mode === "register" || mode === "reset-password") {
    if (!v.confirm) e.confirm = "Nhập lại mật khẩu để xác nhận.";
    else if (v.confirm !== v.password) e.confirm = "Mật khẩu xác nhận chưa khớp.";
  }
  return e;
}

function PasswordInput({
  label,
  value,
  onChange,
  error,
  autoComplete,
  name,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoComplete: string;
  name: string;
  hint?: string;
}) {
  const [shown, setShown] = useState(false);
  return (
    <Input
      label={label}
      hint={hint}
      name={name}
      type={shown ? "text" : "password"}
      autoComplete={autoComplete}
      required
      value={value}
      error={error}
      onChange={(event) => onChange(event.target.value)}
      suffix={
        <IconButton
          size="sm"
          label={shown ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          aria-pressed={shown}
          icon={shown ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          onClick={() => setShown((s) => !s)}
        />
      }
    />
  );
}

const footers: Record<AuthMode, React.ReactNode> = {
  login: (
    <>
      <p>
        <TextLink href={`${base}/forgot-password`}>Quên mật khẩu?</TextLink>
      </p>
      <p>
        Chưa có tài khoản? <TextLink href={`${base}/register`}>Đăng ký</TextLink>
      </p>
    </>
  ),
  register: (
    <p>
      Đã có tài khoản? <TextLink href={`${base}/login`}>Đăng nhập</TextLink>
    </p>
  ),
  "forgot-password": (
    <p>
      <TextLink href={`${base}/login`}>Quay lại đăng nhập</TextLink>
    </p>
  ),
  "reset-password": (
    <p>
      <TextLink href={`${base}/login`}>Quay lại đăng nhập</TextLink>
    </p>
  ),
  "verify-email": (
    <>
      <p>
        <TextLink href={`${base}/login`}>Về trang đăng nhập</TextLink>
      </p>
      <p>
        Sai email? <TextLink href={`${base}/register`}>Đăng ký lại</TextLink>
      </p>
    </>
  ),
};

/** Preview-only account screens. Nothing is stored, logged or sent; values live in component state and vanish on unmount. */
export function AuthForm({ mode }: { mode: AuthMode }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const c = copy[mode];
  // Any edit makes the earlier "valid" notice stale.
  const edit = (set: (value: string) => void) => (value: string) => {
    set(value);
    setDone(false);
  };

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate(mode, { email, password, confirm });
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // Keep what was typed; move focus to the first invalid field.
      queueMicrotask(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    // Valid: drop secrets at once, keep the email so they can see what they typed.
    setPassword("");
    setConfirm("");
    setDone(true);
  }

  const notice = (
    <InlineAlert tone={done ? "warning" : "info"} title={done ? "Chưa gửi đi — đây chỉ là bản xem thử" : "Bản xem thử"}>
      {done
        ? "Biểu mẫu hợp lệ nhưng chưa nối dịch vụ xác thực: không có phiên đăng nhập nào được tạo và không có email nào được gửi."
        : "Chưa nối dịch vụ xác thực. Không có dữ liệu nào được lưu hoặc gửi đi."}
    </InlineAlert>
  );

  return (
    <AuthLayout
      title={c.title}
      description={c.description}
      notice={notice}
      footer={footers[mode]}
      below={<TextLink href="/preview">Về danh sách bản xem thử</TextLink>}
    >
      {mode === "verify-email" ? (
        <p>Bản xem thử không gửi email nào. Khi dịch vụ xác thực được nối, bạn sẽ nhận liên kết xác minh tại đây.</p>
      ) : (
        <form ref={formRef} noValidate onSubmit={onSubmit} style={{ display: "grid", gap: "var(--space-4, 1rem)" }}>
          {mode !== "reset-password" && (
            <Input
              label="Email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete={mode === "register" ? "email" : "username"}
              required
              value={email}
              error={errors.email}
              onChange={(e) => edit(setEmail)(e.target.value)}
            />
          )}
          {mode !== "forgot-password" && (
            <PasswordInput
              label={mode === "reset-password" ? "Mật khẩu mới" : "Mật khẩu"}
              name="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              hint={mode === "login" ? undefined : "Ít nhất 8 ký tự."}
              value={password}
              error={errors.password}
              onChange={edit(setPassword)}
            />
          )}
          {(mode === "register" || mode === "reset-password") && (
            <PasswordInput
              label="Nhập lại mật khẩu"
              name="confirm"
              autoComplete="new-password"
              value={confirm}
              error={errors.confirm}
              onChange={edit(setConfirm)}
            />
          )}
          <Button type="submit" fullWidth>
            {c.submit}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
