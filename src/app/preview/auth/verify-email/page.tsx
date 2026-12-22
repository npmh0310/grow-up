import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Xác minh email" };

export default function Page() {
  return <AuthForm mode="verify-email" />;
}
