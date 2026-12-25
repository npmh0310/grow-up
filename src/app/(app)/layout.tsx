import { connection } from "next/server";
import { Offline } from "@/components/layout/Offline";
import { Toast } from "@/components/layout/Toast";
import { LateSheets } from "@/components/sheets/LateSheets";
import { googleReady } from "@/lib/googleLogin";
import { vietnamDate } from "@/lib/dates";
import { StoreProvider } from "@/store/StoreProvider";

/** Everything that uses the person's data. Privacy and admin stay outside, so they load none of this. */
export default async function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  return <StoreProvider initialDay={vietnamDate(new Date())} canSignIn={googleReady()}>{children}<LateSheets /><Toast /><Offline /></StoreProvider>;
}
