const at = (name) => new URL("./ocr/" + name, document.baseURI).href;
export async function extract(files, lang, force, status) {
  let worker,
    records = [];
  async function ocr(blob) {
    const { createWorker } = await import("tesseract.js");
    worker ??= await createWorker(lang, 1, {
      workerPath: at("worker.min.js"),
      workerBlobURL: false,
      corePath: at("tesseract-core-lstm.wasm.js"),
      langPath: at("").slice(0, -1),
      logger: (e) => {
        if (e.status === "recognizing text")
          status(Math.round(e.progress * 100) + "%");
      },
    });
    return (await worker.recognize(blob)).data.text;
  }
  try {
    for (let file of files) {
      status(file.name);
      let text = "";
      try {
        if (file.size > 40 * 1024 * 1024) throw Error("40 MB");
        if (/\.pdf$/i.test(file.name)) {
          const pdf = await import("pdfjs-dist");
          pdf.GlobalWorkerOptions.workerSrc = at("pdf.worker.min.mjs");
          const task = pdf.getDocument({
            data: new Uint8Array(await file.arrayBuffer()),
            useSystemFonts: true,
            isEvalSupported: false,
          });
          try {
            const document = await task.promise;
            for (let n = 1; n <= document.numPages; n++) {
              const page = await document.getPage(n),
                lines = [];
              if (!force) {
                const { items } = await page.getTextContent();
                for (let it of items.filter((x) => x.str?.trim())) {
                  const y = it.transform[5],
                    prev = lines.find((l) => Math.abs(l.y - y) < 2.5);
                  if (prev) prev.items.push(it);
                  else lines.push({ y, items: [it] });
                }
              }
              let s = lines
                .sort((a, b) => b.y - a.y)
                .map((l) =>
                  l.items
                    .sort((a, b) => a.transform[4] - b.transform[4])
                    .map((i) => i.str.trim())
                    .join(" "),
                )
                .join("\n");
              if (!s.trim()) {
                let v = page.getViewport({ scale: 1 }),
                  view = page.getViewport({
                    scale: Math.min(2.5, 2800 / Math.max(v.width, v.height)),
                  });
                let canvas = window.document.createElement("canvas");
                canvas.width = view.width;
                canvas.height = view.height;
                await page.render({
                  canvasContext: canvas.getContext("2d"),
                  viewport: view,
                }).promise;
                s = await ocr(canvas);
              }
              text += s + "\n";
              page.cleanup();
            }
          } finally {
            await task.destroy();
          }
        } else if (/\.(txt|tsv|csv)$/i.test(file.name))
          text = await file.text();
        else text = await ocr(file);
        records.push({ name: file.name, text });
      } catch (e) {
        records.push({ name: file.name, text, error: String(e.message || e) });
      }
    }
  } finally {
    if (worker) await worker.terminate();
  }
  return records;
}
