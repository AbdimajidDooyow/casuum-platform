import { W, H } from "./document";
async function inline(url: string) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw Error("Missing artwork");
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}
// Only export the artwork. Controls, guest credentials and editor guides are separate DOM trees.
export async function png(root: Element) {
  await document.fonts.ready;
  const source = root.querySelector<SVGSVGElement>("svg[data-print]");
  if (!source || source.dataset.ready !== "true") throw Error("Not ready");
  const svg = source.cloneNode(true) as SVGSVGElement;
  svg.setAttribute("width", String(W * 2));
  svg.setAttribute("height", String(H * 2));
  const ns = "http://www.w3.org/2000/svg";
  const style = document.createElementNS(ns, "style");
  const families = new Set(
    [...svg.querySelectorAll("text")].map((t) => t.getAttribute("font-family")),
  );
  const fonts: Promise<string>[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    if (sheet.href && new URL(sheet.href).origin !== location.origin) continue;
    for (const rule of Array.from(sheet.cssRules)) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const name = rule.style.getPropertyValue("font-family").replace(/["']/g, "");
      if (!families.has(name)) continue;
      const url = rule.style.getPropertyValue("src").match(/url\(["']?([^"')]+)/)?.[1];
      if (url)
        fonts.push(
          inline(new URL(url, sheet.href || location.href).href).then((src) =>
            rule.cssText.replace(url, src),
          ),
        );
    }
  }
  style.textContent = (await Promise.all(fonts)).join("\n");
  if (families.size && !style.textContent) throw Error("Missing fonts");
  svg.prepend(style);
  const photos = source.querySelectorAll("foreignObject img");
  await Promise.all(
    [...svg.querySelectorAll("foreignObject")].map(async (node, i) => {
      const img = photos[i] as HTMLImageElement;
      await img.decode();
      const w = node.width.baseVal.value,
        h = node.height.baseVal.value;
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const [x, y] = img.style.objectPosition.split(" ").map((p) => parseFloat(p) / 100);
      const image = document.createElementNS(ns, "image");
      image.setAttribute("x", String(node.x.baseVal.value + (w - img.naturalWidth * scale) * x));
      image.setAttribute("y", String(node.y.baseVal.value + (h - img.naturalHeight * scale) * y));
      image.setAttribute("width", String(img.naturalWidth * scale));
      image.setAttribute("height", String(img.naturalHeight * scale));
      image.setAttribute("href", img.src);
      node.replaceWith(image);
    }),
  );
  await Promise.all(
    [...svg.querySelectorAll("image")].map(async (img) =>
      img.setAttribute("href", await inline(img.href.baseVal)),
    ),
  );
  const image = new Image();
  image.src =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = W * 2;
  canvas.height = H * 2;
  canvas.getContext("2d")!.drawImage(image, 0, 0);
  const a = document.createElement("a");
  a.download = "casuum.png";
  a.href = canvas.toDataURL();
  a.click();
}
