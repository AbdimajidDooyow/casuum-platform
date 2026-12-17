import { useEffect, useState, type RefObject } from "react";

// Only the guest's browser ever sees the personalized souvenir.
async function drawPostcard(guest: string, style: CSSStyleDeclaration) {
  const paper = document.createElement("canvas");
  const ctx = paper.getContext("2d");
  if (!ctx) return;
  const coast = new Image();
  coast.src = "/shore-mobile.webp";
  await Promise.all([coast.decode(), document.fonts.ready]);
  paper.width = 760;
  paper.height = 1040;
  ctx.drawImage(coast, 0, 0, 760, 1040);
  ctx.strokeStyle = "#fff8e9";
  ctx.lineWidth = 26;
  ctx.strokeRect(0, 0, 760, 1040);
  ctx.textAlign = "center";
  ctx.fillStyle = "#093a39";
  const poster = style.getPropertyValue("--font-poster");
  ctx.font = "720 42px " + poster;
  ctx.fillText("casuum", 380, 100);
  ctx.font = "720 73px " + poster;
  ctx.fillText("Soo dhawoow,", 380, 269);
  ctx.fillStyle = "#c0391d";
  const script = style.getPropertyValue("--font-note");
  ctx.font = "600 114px " + script;
  const size = Math.min(114, (114 * 610) / ctx.measureText(guest).width);
  ctx.font = "600 " + Math.max(56, size) + "px " + script;
  ctx.fillText(guest, 380, 378, 610);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#c0391d";
  ctx.beginPath();
  ctx.moveTo(245, 424);
  ctx.quadraticCurveTo(354, 406, 513, 415);
  ctx.stroke();
  return new Promise<Blob | null>((resolve) => paper.toBlob(resolve, "image/jpeg", 0.92));
}

export function usePostcard(guest: string | null, ref: RefObject<HTMLDialogElement | null>) {
  const [link, setLink] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    if (!guest || !dialog) return;
    let disposed = false;
    let url = "";
    drawPostcard(guest, getComputedStyle(dialog))
      .then((blob) => {
        if (disposed || !blob) return;
        url = URL.createObjectURL(blob);
        setLink(url);
      })
      .catch(() => {
        // The invitation and sample pass work even when the artwork is unavailable.
      });
    return () => {
      disposed = true;
      if (url) {
        URL.revokeObjectURL(url);
        setLink("");
      }
    };
  }, [guest, ref]);
  return link;
}
