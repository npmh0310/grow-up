"use client";

import { Check, CircleDot, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { HeaderProgress, PageHeader } from "@/components/layout";
import { IconButton, Illustration, Input } from "@/components/ui";
import { Photo } from "@/components/ui/Photo";
import rows from "@/components/ui/Rows.module.css";
import { formatDay, lifeGoal, lifeStatus, newId, SHOW_LINKS, type LifeItem, type LifeStatus } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import { titleError } from "@/store/validate";
import { Letters } from "./Letters";
import { LifeMap } from "./LifeMap";
import styles from "./Life.module.css";

const FILTERS = [["all", "Tất cả"], ["want", "Muốn làm"], ["doing", "Đang làm"], ["done", "Đã làm"], ["map", "Bản đồ"]] as const;
const STATUS: Record<LifeStatus, string> = { want: "Muốn làm", doing: "Đang làm", done: "Đã làm" };
const SUGGESTIONS: [string, string][] = [
  ["Ngắm bình minh trên đỉnh núi", "Trải nghiệm"], ["Bơi được 1km", "Sức khỏe"], ["Đi du lịch một mình", "Trải nghiệm"],
  ["Học một nhạc cụ", "Học tập"], ["Đưa ba mẹ đi chơi xa", "Mối quan hệ"], ["Có quỹ dự phòng 6 tháng", "Tài chính"],
];

/** The "100 things" list, filtered by status; tap one for its sheet. */
export function LifeView() {
  const { state, act, openSheet } = useStore();
  const [filter, setFilter] = useState<LifeStatus | "all" | "map">("all");
  const statusOf = (item: LifeItem) => lifeStatus(state, item);
  const count = (status: LifeStatus | "all") => status === "all" ? state.life.length : state.life.filter((item) => statusOf(item) === status).length;
  const shown = state.life.filter((item) => filter === "all" || statusOf(item) === filter);
  // "Đã làm" doubles as the album: things with a photo come first, as pictures.
  const album = filter === "done" ? shown.filter((item) => item.photo) : [];
  const listed = shown.filter((item) => !album.includes(item));
  const add = (title: string, area?: string) => {
    act({ type: "put", list: "life", item: { id: newId(), title, area } }, { message: `Đã thêm “${title}”.` });
    setFilter("all");
  };

  return <>
    <PageHeader title="100 điều" description={state.life.length ? `Đã viết ${count("all")} điều` : "Những điều muốn làm trước khi chết."}>
      <HeaderProgress percent={count("done") / lifeGoal(state) * 100}><b>{count("done")}</b>/{lifeGoal(state)} đã làm</HeaderProgress>
    </PageHeader>
    <div className={`${rows.segments} ${styles.filters}`} role="group" aria-label="Lọc theo trạng thái">
      {FILTERS.filter(([id]) => SHOW_LINKS || id !== "doing").map(([id, label]) => <button key={id} type="button" className={rows.segment} aria-pressed={filter === id} onClick={() => setFilter(id)}>
        {label} {id !== "map" && <span className={styles.count}>{count(id)}</span>}
      </button>)}
    </div>

    {filter === "map" ? <><LifeMap /><Letters /></> : <><AddLife onAdd={add} />{state.life.length === 0
      ? <div className={styles.empty}>
          <Illustration name="life" size={120} />
          <h2 className={styles.emptyTitle}>Một lần trong đời, bạn muốn…</h2>
          <p className={styles.muted}>Chạm một gợi ý để thêm, hoặc tự viết ở ô phía trên.</p>
          <ul role="list" className={styles.suggestions}>
            {SUGGESTIONS.map(([title, area]) => <li key={title}>
              <button type="button" className={styles.suggestion} onClick={() => add(title, area)}><Plus size={16} aria-hidden="true" />{title}</button>
            </li>)}
          </ul>
        </div>
      : shown.length === 0
        ? <p className={styles.muted}>Chưa có điều nào ở mục này.</p>
        : <>
          {album.length > 0 && <ul role="list" className={styles.album}>
            {album.map((item) => <li key={item.id}>
              <button type="button" className={styles.picture} onClick={() => openSheet({ kind: "life", id: item.id })}>
                <Photo id={item.photo!} alt="" />
                <span className={styles.title}><span className="visually-hidden">Đã làm: </span>{item.title}</span>
                {item.memory && <span className={styles.meta}>{item.memory}</span>}
              </button>
            </li>)}
          </ul>}
          <ul role="list" className={styles.list}>
            {listed.map((item) => {
              const status = statusOf(item);
              const linked = !SHOW_LINKS ? [] : state.goals.filter((entry) => entry.lifeId === item.id);
              const goal = linked.find((entry) => entry.status !== "done") ?? linked[0];
              return <li key={item.id}>
                <button type="button" className={styles.item} data-status={status} onClick={() => openSheet({ kind: "life", id: item.id })}>
                  <span className={styles.text}>
                    <span className={styles.title}><span className="visually-hidden">{STATUS[status]}: </span>{item.title}</span>
                    {(item.area || goal || item.doneAt) && <span className={styles.meta}>
                      {item.doneAt && <span>Đã làm {formatDay(item.doneAt, { day: "numeric", month: "numeric", year: "numeric" })}</span>}
                      {item.area && <span>{item.area}</span>}
                      {goal && <span>→ {goal.title}</span>}
                    </span>}
                  </span>
                  {item.photo && <Photo id={item.photo} alt="" className={styles.thumb} />}
                  {status === "doing" ? <CircleDot size={24} strokeWidth={1.6} className={styles.icon} aria-hidden="true" />
                    : <span className={rows.mark} data-done={status === "done" || undefined} aria-hidden="true">{status === "done" && <Check size={13} strokeWidth={3} />}</span>}
                </button>
              </li>;
            })}
          </ul>
        </>}</>}
  </>;
}

/** One round line to write in, under the filters. */
function AddLife({ onAdd }: { onAdd: (title: string) => void }) {
  const { fail } = useStore();
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = titleError(title);
    setError(problem);
    if (problem) return fail(problem);
    onAdd(title.trim());
    setTitle("");
  };
  return <form onSubmit={submit} noValidate className={styles.add}>
    <Input label="Thêm điều muốn làm" value={title} error={error} maxLength={120} autoComplete="off" placeholder="Thêm điều bạn muốn làm"
      onChange={(event) => { setTitle(event.target.value); setError(null); }}
      suffix={<IconButton type="submit" size="sm" label="Thêm" className={styles.addButton} icon={<Plus />} />} />
  </form>;
}
