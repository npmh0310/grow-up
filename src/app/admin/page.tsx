import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Camera, CircleUserRound, Database, Flag, GitCommitHorizontal, HardDrive, Handshake, House, KeyRound, LogOut, MessageSquareText, Monitor, Smartphone, Sparkles, Users, Zap, type LucideIcon } from "lucide-react";
import { Button } from "@/components/shadcn/button";
import { Card } from "@/components/shadcn/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/shadcn/tabs";
import { adminReady, deviceText, readAdmin, SHOWN, signedInAdmin, sizeText, timeText, type Message, type Numbers, type Person, type Report } from "@/lib/admin";
import { database } from "@/lib/syncServer";
import { REASONS } from "@/lib/words";
import { signOut } from "./actions";
import { MessageActions } from "./MessageActions";
import { ReportActions } from "./ReportActions";
import "./admin.css";

export const metadata: Metadata = { title: "Quản trị", robots: { index: false, follow: false } };

const PROBLEMS: Record<string, string> = {
  "tu-choi": "Tài khoản này không có quyền quản trị.",
  loi: "Chưa đăng nhập được, bạn thử lại nhé.",
  huy: "Bạn đã hủy đăng nhập.",
};
const number = (value: number) => value.toLocaleString("vi-VN");
const panel = "gap-0 overflow-hidden rounded-lg py-0 text-[13px] shadow-none";
const link = "group relative size-9! flex-none justify-center! rounded-lg p-0 after:hidden data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-secondary dark:data-[state=active]:text-secondary-foreground";

export default async function Page({ searchParams }: { searchParams: Promise<{ "ket-qua"?: string | string[] }> }) {
  if (!adminReady()) notFound();
  const email = await signedInAdmin();
  if (!email) return <SignIn problem={PROBLEMS[String((await searchParams)["ket-qua"])]} />;
  const { numbers, messages, people, reports } = await readAdmin(database());
  const open = messages.filter((item) => !item.done_at);

  return <>
    <p className="grid min-h-dvh place-items-center bg-background p-8 text-center md:hidden">Trang quản trị dành cho máy tính. Bạn mở lại trên màn hình rộng hơn nhé.</p>
    <Tabs orientation="vertical" defaultValue="tong-quan" className="hidden min-h-dvh gap-0 bg-background md:flex">
      <aside className="sticky top-0 z-10 flex h-dvh w-14 shrink-0 flex-col items-center gap-5 border-r border-border bg-card py-3">
        <Image src="/brand/grow-up-apple-icon.png" alt="Grow Up" width={32} height={32} className="rounded-lg" />
        <TabsList aria-label="Mục quản trị" className="w-auto gap-1 bg-transparent p-0">
          <TabsTrigger value="tong-quan" className={link}><House aria-hidden /><Tip>Tổng quan</Tip></TabsTrigger>
          <TabsTrigger value="gop-y" className={link}><MessageSquareText aria-hidden /><Tip>Góp ý</Tip>
            {numbers.open > 0 && <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] leading-none font-bold text-primary-foreground">{numbers.open}<span className="visually-hidden"> chưa xử lý</span></span>}</TabsTrigger>
          <TabsTrigger value="bao-xau" className={link}><Flag aria-hidden /><Tip>Báo xấu</Tip>
            {numbers.reports > 0 && <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] leading-none font-bold text-primary-foreground">{numbers.reports}<span className="visually-hidden"> chưa xử lý</span></span>}</TabsTrigger>
          <TabsTrigger value="nguoi-dung" className={link}><Users aria-hidden /><Tip>Người dùng</Tip></TabsTrigger>
        </TabsList>
        <form action={signOut} className="mt-auto"><Button variant="ghost" size="icon" className="group relative text-muted-foreground"><LogOut aria-hidden /><Tip>{`Đăng xuất ${email}`}</Tip></Button></form>
      </aside>

      <main className="min-w-0 flex-1 p-6 text-[13px]">
        <div className="mx-auto max-w-5xl">
          <TabsContent value="tong-quan"><Title>Tổng quan</Title>
            <Card className={`${panel} mb-3`}><dl className="m-0 grid grid-cols-4 divide-x divide-border">
              <Stat icon={Users} label="Đồng bộ" value={numbers.people} />
              <Stat icon={Zap} label="7 ngày qua" value={numbers.active} />
              <Stat icon={CircleUserRound} label="Google" value={numbers.accounts} />
              <Stat icon={Camera} label="Ảnh" value={numbers.photos} />
            </dl></Card>
            <div className="grid items-start gap-3 lg:grid-cols-[1fr_240px]">
              {open.length === 0 ? <Empty icon={MessageSquareText}>Đã xử lý hết góp ý</Empty> : <Messages messages={open.slice(0, 8)} />}
              <System numbers={numbers} />
            </div>
          </TabsContent>
          <TabsContent value="gop-y"><Title count={numbers.messages}>Góp ý</Title>
            {messages.length === 0 ? <Empty icon={MessageSquareText}>Chưa có góp ý</Empty> : <Messages messages={messages} />}<More shown={messages.length} total={numbers.messages} /></TabsContent>
          <TabsContent value="bao-xau"><Title count={numbers.reports}>Báo xấu</Title>
            {reports.length === 0 ? <Empty icon={Flag}>Chưa có báo xấu nào</Empty> : <Reports reports={reports} />}<More shown={reports.length} total={numbers.reports} /></TabsContent>
          <TabsContent value="nguoi-dung"><Title count={numbers.people}>Người dùng</Title>
            {people.length === 0 ? <Empty icon={Users}>Chưa có ai đồng bộ</Empty> : <People people={people} />}<More shown={people.length} total={numbers.people} /></TabsContent>
        </div>
      </main>
    </Tabs>
  </>;
}

/** The name of an icon-only button, shown beside it on hover or keyboard focus. */
const Tip = ({ children }: { children: string }) => <span className="pointer-events-none absolute left-full ml-2 rounded-md bg-foreground px-2 py-1 text-xs font-medium whitespace-nowrap text-background opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{children}</span>;
/** An icon that stands for a word. */
const Sign = ({ icon: Icon, label }: { icon: LucideIcon; label: string }) => <span title={label} className="inline-flex align-middle text-muted-foreground"><Icon size={15} aria-hidden /><span className="visually-hidden">{label}</span></span>;
const Title = ({ children, count }: { children: string; count?: number }) => <h1 className="mb-3 text-base font-bold">{children}{!!count && <span className="ml-2 text-xs font-medium text-muted-foreground">{number(count)}</span>}</h1>;

function SignIn({ problem }: { problem?: string }) {
  return <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-4 px-6 text-center">
    <Image src="/brand/grow-up-apple-icon.png" alt="" width={56} height={56} className="rounded-2xl" />
    <h1 className="text-base font-bold">Quản trị Grow Up</h1>
    {problem && <p role="alert" className="text-[13px] text-destructive">{problem}</p>}
    {/* A plain link: this address leaves for Google and must not be loaded ahead of time. */}
    <Button asChild className="rounded-full px-5 no-underline"><a href="/api/auth/google?ve=admin">Đăng nhập bằng Google</a></Button>
  </main>;
}

function Stat({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number }) {
  return <div className="flex items-center gap-3 px-4 py-3">
    <Icon size={16} className="shrink-0 text-primary" aria-hidden />
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="m-0 ml-auto text-base leading-none font-bold tabular-nums">{number(value)}</dd>
  </div>;
}

const PAGES: Record<string, string> = {
  "": "Trang chủ", "hom-nay": "Hôm nay", "nam-nay": "Năm nay", "100-dieu": "100 điều", "nhin-lai-tuan": "Nhìn lại tuần", "tong-ket": "Tổng kết năm", "ban-be": "Bạn bè", "ho-so": "Hồ sơ",
  // Older messages carry the addresses of that time, "/preview/today".
  today: "Hôm nay", year: "Năm nay", life: "100 điều", review: "Nhìn lại tuần", recap: "Tổng kết năm",
};
/** "/nam-nay/abc" is still Năm nay; an unknown page shows as it is. */
const pageName = (page: string | null) => page && (PAGES[page.replace("/preview", "").split("/")[1]] ?? page);

const Empty = ({ icon: Icon, children }: { icon: LucideIcon; children: string }) => <Card className={`${panel} items-center gap-2 p-8 text-muted-foreground`}><Icon size={20} aria-hidden />{children}</Card>;
const More = ({ shown, total }: { shown: number; total: number }) => total > shown ? <p className="mt-2 text-xs text-muted-foreground">{SHOWN}/{number(total)}</p> : null;

function Messages({ messages }: { messages: Message[] }) {
  return <Card className={panel}><ul role="list" className="divide-y divide-border">{messages.map((item) => {
    const device = deviceText(item.user_agent);
    return <li key={item.id} className={`flex items-center gap-3 py-1.5 pr-2 pl-4 ${item.done_at ? "text-muted-foreground" : ""}`}>
      <p className="min-w-0 flex-1 break-words whitespace-pre-wrap">{item.message}</p>
      <span className="text-xs whitespace-nowrap text-muted-foreground">{pageName(item.page)}</span>
      <Sign icon={["Windows", "Mac"].includes(device) ? Monitor : Smartphone} label={device} />
      <time className="w-20 text-right text-xs whitespace-nowrap text-muted-foreground tabular-nums">{timeText(item.created_at)}</time>
      <MessageActions id={item.id} done={!!item.done_at} />
    </li>;
  })}</ul></Card>;
}

const KIND = { post: "Tin", person: "Hồ sơ", note: "Tin nhắn nhóm" };
function Reports({ reports }: { reports: Report[] }) {
  return <Card className={panel}><ul role="list" className="divide-y divide-border">{reports.map((item) => <li key={item.id} className="flex items-center gap-3 py-1.5 pr-2 pl-4">
    <div className="min-w-0 flex-1">
      <p className="break-words whitespace-pre-wrap">{item.copy}</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- read from the post itself, by the admin only */}
      {item.photo ? <img src={`/admin/photo?id=${item.id}`} alt="Ảnh bị báo" loading="lazy" className="mt-1 max-h-40 rounded-md" />
        : item.copy.endsWith("[có ảnh]") && <p className="mt-1 text-xs text-muted-foreground">Nội dung đã bị xoá</p>}
    </div>
    <span className="text-xs whitespace-nowrap text-muted-foreground">{KIND[item.kind]} · {REASONS.find((one) => one.id === item.reason)?.label ?? item.reason}</span>
    <time className="w-20 text-right text-xs whitespace-nowrap text-muted-foreground tabular-nums">{timeText(item.created_at)}</time>
    <ReportActions id={item.id} kind={item.kind} />
  </li>)}</ul></Card>;
}

function People({ people }: { people: Person[] }) {
  const head = "h-8 text-xs font-medium text-muted-foreground";
  return <Card className={panel}><Table className="border-collapse text-[13px]">
    <TableHeader><TableRow>
      <TableHead className={`${head} pl-4`}>Mã</TableHead><TableHead className={head}>Vào bằng</TableHead><TableHead className={head}>Lần cuối</TableHead><TableHead className={`${head} text-right`}>Ảnh</TableHead><TableHead className={`${head} pr-4 text-right`}>Dữ liệu</TableHead>
    </TableRow></TableHeader>
    <TableBody>{people.map((person) => <TableRow key={person.id}>
      <TableCell className="pl-4 font-mono text-xs">{person.id}</TableCell>
      <TableCell><Sign icon={person.google ? CircleUserRound : KeyRound} label={person.google ? "Google" : "Mã đồng bộ"} /></TableCell>
      <TableCell className="tabular-nums">{timeText(person.updated_at)}</TableCell>
      <TableCell className="text-right tabular-nums">{number(person.photos)}</TableCell>
      <TableCell className="pr-4 text-right tabular-nums">{sizeText(person.bytes)}</TableCell>
    </TableRow>)}</TableBody>
  </Table></Card>;
}

function System({ numbers }: { numbers: Numbers }) {
  const rows: [LucideIcon, string, string][] = [
    [GitCommitHorizontal, "Bản", process.env.NEXT_PUBLIC_BUILD!.slice(0, 7)],
    [Sparkles, "Gợi ý AI", process.env.ANTHROPIC_API_KEY ? `${number(numbers.ai)} lượt` : "Tắt"],
    [Handshake, "Làm cùng bạn", number(numbers.shares)],
    [HardDrive, "Ảnh", sizeText(numbers.photo_bytes)],
    [Database, "Dữ liệu", sizeText(numbers.database_bytes)],
  ];
  return <Card className={panel}><dl className="m-0 divide-y divide-border">
    {rows.map(([Icon, label, value]) => <div key={label} className="flex items-center gap-2.5 px-4 py-2.5 text-xs">
      <Icon size={14} className="text-muted-foreground" aria-hidden /><dt className="text-muted-foreground">{label}</dt><dd className="m-0 ml-auto font-semibold tabular-nums">{value}</dd>
    </div>)}
  </dl></Card>;
}
