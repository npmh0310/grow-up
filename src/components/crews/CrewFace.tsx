import { Face } from "@/components/friends/Face";
import type { Crew } from "@/store/crews";
import styles from "./Crews.module.css";

/** Two of the others, one behind the other; Ginger where the user is alone. */
export function CrewFace({ crew, size }: { crew: Crew; size: number }) {
  const [front, back] = crew.mates.filter((mate) => !mate.mine);
  return <span className={styles.faces} style={{ width: size, height: size }}>
    {back ? <><Face name={back.name} size={size * .66} /><Face name={front.name} size={size * .66} /></> : <Face name={front?.name} size={size} />}
  </span>;
}
