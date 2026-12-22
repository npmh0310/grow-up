import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Đặt lại mật khẩu" };

export default function Page() {
  return <AuthForm mode="reset-password" />;
}
