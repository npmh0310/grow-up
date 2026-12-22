"use client";

import { useRef, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button, Checkbox, EmptyState, IconButton, Input } from "@/components/ui";
import styles from "./Planning.module.css";
import tile from "@/components/ui/Tile.module.css";

export function LifeList() {
  const [items, setItems] = useState<{ id: number; title: string; done: boolean }[]>([]);
  const [removed, setRemoved] = useState<{ item: { id: number; title: string; done: boolean }; index: number } | null>(null);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const completed = items.filter((item) => item.done).length;

  const add = (event: FormEvent) => {
    event.preventDefault();
    const value = title.trim();
    if (value.length < 2 || value.length > 160) {
      setError("Viết điều muốn làm trong khoảng 2–160 ký tự.");
      input.current?.focus();
      return;
    }
    const item = { id: nextId.current++, title: value, done: false };
    setItems((list) => [...list, item]);
    setTitle("");
    setError(null);
    setNotice(`Đã thêm “${value}” vào danh sách xem thử.`);
    input.current?.focus();
  };

  return <>
    <h2 className={styles.invitation}>Có điều gì bạn muốn làm một lần trong đời?</h2>
    <form onSubmit={add} noValidate className={`${tile.tile} ${tile.mint} ${styles.form}`} aria-label="Thêm điều muốn làm">
      <Input ref={input} label="Điều mình muốn làm" placeholder="Ví dụ: Ngắm cực quang một lần trong đời" value={title} error={error} maxLength={160} onChange={(event) => { setTitle(event.target.value); setError(null); setNotice(""); }} />
      <Button type="submit"><Plus size={16} aria-hidden="true" />Thêm vào danh sách</Button>
    </form>
    <div className={styles.notice}><p role="status">{notice}</p>{removed && <Button size="sm" variant="ghost" onClick={() => { setItems((list) => { const restored = [...list]; restored.splice(removed.index, 0, removed.item); return restored; }); setRemoved(null); setNotice("Đã khôi phục điều muốn làm."); }}>Hoàn tác</Button>}</div>
    <section className={styles.section} aria-labelledby="life-list-title">
      <div className={styles.listHead}><h2 id="life-list-title">Những điều chờ trải nghiệm</h2><span>Đã trải nghiệm {completed}/{items.length} điều</span></div>
      {items.length ? [false, true].map((done) => {
        const group = items.filter((item) => item.done === done);
        return group.length ? <div key={String(done)} className={styles.lifeGroup}>{done && <h3>Đã trải nghiệm</h3>}<ul role="list" className={styles.lifeList}>
          {group.map((item) => <li key={item.id}>
            <Checkbox label={item.title} checked={item.done} strikeWhenChecked onChange={() => setItems((list) => list.map((entry) => entry.id === item.id ? { ...entry, done: !entry.done } : entry))} />
            <IconButton label={`Xóa: ${item.title}`} icon={<Trash2 />} onClick={() => { setRemoved({ item, index: items.findIndex((entry) => entry.id === item.id) }); setItems((list) => list.filter((entry) => entry.id !== item.id)); setNotice(`Đã bỏ “${item.title}”. Có thể hoàn tác.`); input.current?.focus(); }} />
          </li>)}
        </ul></div> : null;
      }) : <EmptyState centered className={`${tile.tile} ${tile.plain} ${styles.empty}`} title="Điều đầu tiên đang chờ bạn" />}
    </section>
    <p className={styles.note}>Bản xem thử · danh sách chỉ nằm trên trang đang mở, chưa được lưu và sẽ mất khi rời trang hoặc tải lại. 100 là gợi ý, không phải giới hạn.</p>
  </>;
}
