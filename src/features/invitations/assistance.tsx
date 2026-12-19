import { type Board, type Layer, clamp } from "./document";
import { contrast, locked, bounds, transform } from "./geometry";
import { Amount } from "./controls";
import s from "./studio.module.css";

function safe(l: Layer) {
  const w = Math.min(l.w, 540),
    h = Math.min(l.h, 780);
  return { ...l, w, h, x: clamp(l.x, 30, 570 - w), y: clamp(l.y, 30, 810 - h) };
}
function readable(paper: string) {
  return contrast("#211a2e", paper) > contrast("#fffaf1", paper) ? "#211a2e" : "#fffaf1";
}
export function Advice({
  board,
  so,
  update,
}: {
  board: Board;
  so: boolean;
  update: (v: Partial<Board>) => void;
}) {
  const editable = board.layers.filter((l) => l.kind === "text" && !locked(l, board.layers));
  const outside = editable.filter(
    (l) => l.x < 30 || l.y < 30 || l.x + l.w > 570 || l.y + l.h > 810,
  );
  const faint = editable.filter(
    (l) =>
      contrast(l.color, board.paper) < ((l.size ?? 32) < 30 ? 4.5 : 3) &&
      !board.layers.some(
        (v) =>
          v.kind === "art" &&
          v.art === "box" &&
          v.x <= l.x &&
          v.y <= l.y &&
          v.x + v.w >= l.x + l.w &&
          v.y + v.h >= l.y + l.h,
      ),
  );
  const colliding = editable.some((a, i) =>
    editable
      .slice(0, i)
      .some(
        (b) =>
          a.x < b.x + b.w - 5 && b.x < a.x + a.w - 5 && a.y < b.y + b.h - 5 && b.y < a.y + a.h - 5,
      ),
  );
  const replace = (list: Layer[], fn: (l: Layer) => Layer) =>
    update({ layers: board.layers.map((l) => (list.includes(l) ? fn(l) : l)) });
  return (
    <details>
      <summary>
        {so ? "Talooyin" : "Layout suggestions"}{" "}
        {outside.length || faint.length || colliding ? " · !" : ""}
      </summary>
      {!!outside.length && (
        <>
          <p>
            {so ? "Qoraalka qaar geeska ayuu ku dhow yahay." : "Some text sits close to the edge."}
          </p>
          <button onClick={() => replace(outside, safe)}>
            {so ? "Gudaha u soo rar" : "Move text inside the safe area"}
          </button>
        </>
      )}
      {!!faint.length && (
        <>
          <p>
            {so
              ? "Qoraalka qaar si dhib leh ayaa loo akhriyi karaa."
              : "Some text may be hard to read on this paper."}
          </p>
          <button
            onClick={() =>
              replace(faint, (l) => ({ ...l, color: readable(board.paper), gradient: undefined }))
            }
          >
            {so ? "Hagaaji midabka" : "Improve contrast"}
          </button>
        </>
      )}
      {colliding && (
        <p>
          {so
            ? "Qoraalladu way is dul saaran yihiin."
            : "Text boxes overlap. Try spacing them evenly."}
        </p>
      )}
      {editable.length > 1 && (
        <button
          onClick={() => {
            const sorted = editable.slice().sort((a, b) => a.y - b.y);
            const sum = editable.reduce((v, l) => v + l.h, 0);
            const ratio = Math.min(1, 720 / sum);
            const gap = (780 - ratio * sum) / (editable.length + 1);
            let y = 30 + gap;
            const changes = new Map(
              sorted.map((l) => {
                const next = safe({ ...l, y, h: l.h * ratio });
                y += next.h + gap;
                return [l, next];
              }),
            );
            replace(editable, (l) => changes.get(l)!);
          }}
        >
          {so ? "Kala fogee qoraalka" : "Space text evenly"}
        </button>
      )}
      <p>
        {so
          ? "Hubi muuqaalka moobilka ka hor intaadan daabicin."
          : "Check small text and photos in the mobile preview before publishing."}
      </p>
    </details>
  );
}

export function SelectionSize({
  selected,
  so,
  apply,
}: {
  selected: Layer[];
  so: boolean;
  apply: (fn: (l: Layer) => Layer) => void;
}) {
  const box = bounds(selected);
  const move = (x: number, y: number) =>
    apply((l) => transform(l, box, "move", x - box.x, y - box.y, 0));
  return (
    <div className={s.row}>
      <Amount label="X" value={box.x} min={-1200} max={1200} onChange={(x) => move(x, box.y)} />
      <Amount label="Y" value={box.y} min={-1200} max={1200} onChange={(y) => move(box.x, y)} />
      <Amount
        label={so ? "Ballac" : "Width"}
        value={box.w}
        min={10}
        max={2000}
        onChange={(w) =>
          apply((l) => transform(l, box, "resize", w - box.w, box.h * (w / box.w - 1), 0))
        }
      />
      <button onClick={() => move(300 - box.w / 2, 420 - box.h / 2)}>
        {so ? "Bartamaha" : "Center selection"}
      </button>
      <button onClick={() => apply((l) => transform(l, box, "rotate", 0, 0, 15))}>
        {so ? "Wareeji" : "Rotate"} 15°
      </button>
    </div>
  );
}
