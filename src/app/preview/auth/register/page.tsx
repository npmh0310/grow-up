import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Tạo tài khoản" };

export default function Page() {
  return <AuthForm mode="register" />;
}
