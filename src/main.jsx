import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { jsPDF } from "jspdf";
import {
  Check,
  ChevronDown,
  Download,
  FileDown,
  FileUp,
  FileImage,
  Grid3X3,
  ImagePlus,
  Layers3,
  Maximize,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Upload,
  WandSparkles,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import "./styles.css";

const CLASSIC = {
  id: "classic-30",
  name: "Classic 30 x 30",
  inches: 7.5,
  rows: 30,
  cols: 30,
  tabs: 900
};

const LAYOUTS = [
  { id: "poster", label: "Poster", description: "One image across the full sheet." },
  { id: "grid", label: "Grid", description: "Fill tabs row by row." },
  { id: "checker", label: "Checker", description: "Alternate imported images." },
  { id: "radial", label: "Radial", description: "Mirror images around center." },
  { id: "bands", label: "Bands", description: "Horizontal collector stripes." },
  { id: "random", label: "Shuffle", description: "Seeded collage distribution." }
];

const STYLE_SEEDS = [
  ["#f55f45", "#f5c243", "#26b7c9", "#1f5f66"],
  ["#fb4a7e", "#ff9b3d", "#1b2634", "#e9e3cf"],
  ["#4fb36f", "#24344f", "#d7b56d", "#e85b3f"],
  ["#efe3c2", "#161b1f", "#37c6df", "#cc4658"],
  ["#79c7b6", "#f06f50", "#784a87", "#f2d56b"],
  ["#d1433f", "#101418", "#f1efe0", "#2f9cc0"]
];

const DEFAULT_STYLE_RECIPE = {
  name: "No style extracted",
  palette: ["#f55f45", "#f5c243", "#26b7c9", "#1f5f66"],
  linework: "bold contour",
  texture: "absorbent paper grain",
  composition: "radial collector-grid rhythm",
  era: "classic vanity blotter",
  artifacts: ["perforation", "paper tooth", "slight ink spread"]
};

function App() {
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const projectInputRef = useRef(null);
  const [images, setImages] = useState([]);
  const [selected, setSelected] = useState(0);
  const [layout, setLayout] = useState("grid");
  const [crop, setCrop] = useState("cover");
  const [showPerf, setShowPerf] = useState(true);
  const [showNumbers, setShowNumbers] = useState(false);
  const [showBleed, setShowBleed] = useState(true);
  const [dpi, setDpi] = useState(300);
  const [zoom, setZoom] = useState(0.72);
  const [seed, setSeed] = useState(7);
  const [projectName, setProjectName] = useState("Desert Trip Collection");
  const [styleRecipe, setStyleRecipe] = useState(DEFAULT_STYLE_RECIPE);
  const [aiPrompt, setAiPrompt] = useState("rubber-hose occult sunburst, aged paper, bold ink, 1990s vanity blotter feel");
  const [message, setMessage] = useState("Ready for images.");

  const sheet = CLASSIC;
  const outputPixels = sheet.inches * dpi;
  const tabPixels = outputPixels / sheet.cols;

  const thumbnails = useMemo(() => {
    if (images.length > 0) return images;
    return createDemoImages();
  }, [images]);

  const cells = useMemo(() => {
    return buildCells(thumbnails, layout, sheet.rows, sheet.cols, seed);
  }, [thumbnails, layout, seed, sheet.rows, sheet.cols]);

  const qa = useMemo(() => {
    const imported = images.length;
    const used = new Set(cells.map((cell) => cell.image?.id).filter(Boolean)).size;
    const lowRes = images.filter((image) => image.width < tabPixels || image.height < tabPixels).length;
    const blanks = cells.filter((cell) => !cell.image).length;
    const repeated = Math.max(0, sheet.tabs - used);
    return { imported, used, lowRes, blanks, repeated };
  }, [cells, images, sheet.tabs, tabPixels]);

  useEffect(() => {
    drawSheet(canvasRef.current, {
      cells,
      sheet,
      dpi: 90,
      crop,
      showPerf,
      showNumbers,
      showBleed,
      posterImage: thumbnails[0],
      layout
    });
  }, [cells, crop, layout, sheet, showBleed, showNumbers, showPerf, thumbnails]);

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((file) => file.type.startsWith("image/"));
    if (!files.length) return;
    const loaded = await Promise.all(files.slice(0, 900).map(loadImageFile));
    setImages((current) => [...current, ...loaded].slice(0, 900));
    setSelected(0);
    setMessage(`${loaded.length} image${loaded.length === 1 ? "" : "s"} imported.`);
  };

  const saveProject = () => {
    const project = {
      app: "Blotter Plotter",
      version: 1,
      savedAt: new Date().toISOString(),
      projectName,
      settings: { layout, crop, showPerf, showNumbers, showBleed, dpi, zoom, seed },
      styleRecipe,
      images: images.map(({ id, name, src, width, height }) => ({ id, name, src, width, height }))
    };
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
    downloadBlob(blob, `${slugify(projectName)}.blotterplotter`);
    setMessage("Saved project file.");
  };

  const openProject = async (fileList) => {
    const file = fileList?.[0];
    if (!file) return;
    try {
      const project = JSON.parse(await file.text());
      const restoredImages = await Promise.all((project.images || []).map(loadImageRecord));
      setProjectName(project.projectName || "Untitled Blotter Project");
      setImages(restoredImages.slice(0, 900));
      setLayout(project.settings?.layout || "grid");
      setCrop(project.settings?.crop || "cover");
      setShowPerf(project.settings?.showPerf ?? true);
      setShowNumbers(project.settings?.showNumbers ?? false);
      setShowBleed(project.settings?.showBleed ?? true);
      setDpi(project.settings?.dpi || 300);
      setZoom(project.settings?.zoom || 0.72);
      setSeed(project.settings?.seed || 7);
      setStyleRecipe(project.styleRecipe || DEFAULT_STYLE_RECIPE);
      setSelected(0);
      setMessage(`Opened ${project.projectName || file.name}.`);
    } catch (error) {
      setMessage("Could not open project file.");
    }
  };

  const extractStyle = async () => {
    if (!selectedImage?.image) return;
    const recipe = analyzeImageStyle(selectedImage);
    setStyleRecipe(recipe);
    setMessage(`Extracted style from ${selectedImage.name}.`);
  };

  const generateFillerTiles = () => {
    const generated = Array.from({ length: 24 }, (_, index) =>
      createGeneratedTile(styleRecipe, aiPrompt, index + seed)
    );
    setImages((current) => [...current, ...generated].slice(0, 900));
    setLayout("random");
    setSeed((value) => value + 11);
    setMessage("Generated 24 local filler tiles from style recipe.");
  };

  const generateFullSheetConcept = () => {
    const generated = createGeneratedSheet(styleRecipe, aiPrompt, seed);
    setImages((current) => [generated, ...current].slice(0, 900));
    setSelected(0);
    setLayout("poster");
    setMessage("Generated full-sheet concept from style recipe.");
  };

  const remixSelected = () => {
    if (!selectedImage?.image) return;
    const generated = remixImage(selectedImage, styleRecipe, aiPrompt, seed);
    setImages((current) => [generated, ...current].slice(0, 900));
    setSelected(0);
    setMessage(`Remixed ${selectedImage.name}.`);
  };

  const exportCanvas = (kind) => {
    const exportCanvasEl = document.createElement("canvas");
    drawSheet(exportCanvasEl, {
      cells,
      sheet,
      dpi,
      crop,
      showPerf: kind !== "art",
      showNumbers: kind === "proof",
      showBleed: kind !== "art",
      posterImage: thumbnails[0],
      layout,
      backgroundOnly: false
    });
    const filename = `blotter-plotter-${kind}-${sheet.cols}x${sheet.rows}-${dpi}dpi.png`;
    downloadDataUrl(exportCanvasEl.toDataURL("image/png"), filename);
    setMessage(`Exported ${filename}`);
  };

  const exportSpec = () => {
    const spec = {
      app: "Blotter Plotter",
      purpose: "Undosed blotter-style art print package",
      format: {
        preset: sheet.name,
        sheetInches: `${sheet.inches} x ${sheet.inches}`,
        grid: `${sheet.cols} x ${sheet.rows}`,
        tabs: sheet.tabs,
        tabInches: `${(sheet.inches / sheet.cols).toFixed(2)} x ${(sheet.inches / sheet.rows).toFixed(2)}`
      },
      export: {
        dpi,
        pixelSize: `${outputPixels} x ${outputPixels}`,
        tabPixels: `${tabPixels} x ${tabPixels}`,
        layout,
        crop,
        overlays: { perforation: showPerf, numbers: showNumbers, bleed: showBleed }
      },
      styleRecipe,
      images: images.map((image, index) => ({
        index: index + 1,
        name: image.name,
        width: image.width,
        height: image.height
      })),
      qa
    };
    const blob = new Blob([JSON.stringify(spec, null, 2)], { type: "application/json" });
    downloadBlob(blob, "blotter-plotter-print-spec.json");
    setMessage("Exported print spec JSON.");
  };

  const exportPdf = () => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "in",
      format: [8.5, 11],
      compress: true
    });
    const artCanvas = makeSheetCanvas({ cells, sheet, dpi: 220, crop, showPerf: false, showNumbers: false, showBleed: false, posterImage: thumbnails[0], layout });
    const proofCanvas = makeSheetCanvas({ cells, sheet, dpi: 220, crop, showPerf: true, showNumbers, showBleed: true, posterImage: thumbnails[0], layout });
    const perfCanvas = makeSheetCanvas({ cells: [], sheet, dpi: 220, crop, showPerf: true, showNumbers: false, showBleed: true, posterImage: null, layout: "grid", perfOnly: true });
    addPdfPage(doc, artCanvas, "Art layer", 0);
    addPdfPage(doc, proofCanvas, "Proof layer", 1);
    addPdfPage(doc, perfCanvas, "Perforation guide layer", 2);
    addSpecPage(doc, { projectName, sheet, dpi, layout, crop, qa, styleRecipe, images });
    doc.save(`${slugify(projectName)}-print-package.pdf`);
    setMessage("Exported PDF package.");
  };

  const selectedImage = thumbnails[selected % thumbnails.length];

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">BP</div>
          <div>
            <h1>Blotter Plotter</h1>
            <p>Professional blotter art print prep</p>
          </div>
        </div>
        <button className="primary ghost" onClick={() => fileInputRef.current?.click()}>
          <Upload size={16} /> Import Images
        </button>
        <button className="primary ghost" onClick={() => projectInputRef.current?.click()}>
          <FileUp size={16} /> Open
        </button>
        <button className="primary ghost" onClick={saveProject}>
          <FileDown size={16} /> Save
        </button>
        <Metric label="Images" value={images.length || "Demo"} />
        <Metric label="Sheet" value={`${sheet.cols} x ${sheet.rows}`} />
        <div className="top-control">
          <span>Proof Overlay</span>
          <button className={showPerf ? "toggle on" : "toggle"} onClick={() => setShowPerf(!showPerf)}>
            <span />
          </button>
        </div>
        <div className="zoom-box">
          <button title="Zoom out" onClick={() => setZoom((value) => Math.max(0.34, value - 0.08))}>
            <Minus size={16} />
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button title="Zoom in" onClick={() => setZoom((value) => Math.min(1.15, value + 0.08))}>
            <Plus size={16} />
          </button>
        </div>
        <button className="primary" onClick={() => exportCanvas("proof")}>
          <Download size={16} /> Export Proof
        </button>
      </header>

      <input
        ref={fileInputRef}
        className="hidden-input"
        type="file"
        accept="image/*"
        multiple
        onChange={(event) => handleFiles(event.target.files)}
      />
      <input
        ref={projectInputRef}
        className="hidden-input"
        type="file"
        accept=".blotterplotter,application/json"
        onChange={(event) => openProject(event.target.files)}
      />

      <section className="workspace">
        <aside className="library panel">
          <PanelTitle icon={<FileImage size={15} />} title="Image Library" meta={`${images.length || thumbnails.length} images`} />
          <div className="mode-grid">
            {LAYOUTS.map((item) => (
              <button
                key={item.id}
                className={layout === item.id ? "mode active" : "mode"}
                title={item.description}
                onClick={() => setLayout(item.id)}
              >
                {item.id === "poster" ? <Layers3 size={14} /> : <Grid3X3 size={14} />}
                {item.label}
              </button>
            ))}
          </div>
          <div
            className="drop-zone"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              handleFiles(event.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus size={18} />
            <span>Drop images or click to import</span>
          </div>
          <div className="thumb-grid">
            {thumbnails.map((image, index) => (
              <button
                key={image.id}
                className={selected === index ? "thumb selected" : "thumb"}
                onClick={() => setSelected(index)}
                title={image.name}
              >
                <img src={image.src} alt={image.name} />
                <span>{index + 1}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="canvas-panel panel">
          <div className="canvas-head">
            <PanelTitle icon={<Maximize size={15} />} title="Sheet Canvas" meta={`${sheet.inches}" square, ${sheet.tabs} tabs`} />
            <div className="canvas-actions">
              <button onClick={() => setSeed((value) => value + 1)} title="Re-seed layout">
                <RotateCcw size={15} />
              </button>
              <button onClick={() => setShowNumbers(!showNumbers)} className={showNumbers ? "icon-active" : ""} title="Number cells">
                <SlidersHorizontal size={15} />
              </button>
            </div>
          </div>
          <div className="ruler top-ruler">
            {[5, 10, 15, 20, 25, 30].map((num) => <span key={num}>{num}</span>)}
          </div>
          <div className="canvas-stage">
            <canvas ref={canvasRef} style={{ width: `${720 * zoom}px`, height: `${720 * zoom}px` }} />
          </div>
          <div className="canvas-footer">
            <button title="Zoom out"><ZoomOut size={16} /></button>
            <input type="range" min="0.34" max="1.15" step="0.01" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} />
            <button title="Zoom in"><ZoomIn size={16} /></button>
            <span>1:1 proof available at export</span>
          </div>
        </section>

        <aside className="inspector panel">
          <PanelTitle icon={<WandSparkles size={15} />} title="Sheet Settings" meta="Classic preset" />
          <Field label="Format Preset">
            <SelectValue text="Classic 30 x 30 (900 tabs)" />
          </Field>
          <div className="spec-card">
            <div><span>Sheet</span><strong>{sheet.inches}" x {sheet.inches}"</strong></div>
            <div><span>Tab</span><strong>{(sheet.inches / sheet.cols).toFixed(2)}" square</strong></div>
            <div><span>Output</span><strong>{outputPixels} px</strong></div>
          </div>
          <Field label="Crop Behavior">
            <div className="segmented">
              <button className={crop === "cover" ? "active" : ""} onClick={() => setCrop("cover")}>Cover</button>
              <button className={crop === "contain" ? "active" : ""} onClick={() => setCrop("contain")}>Fit</button>
            </div>
          </Field>
          <Field label="DPI">
            <div className="segmented">
              {[300, 600].map((value) => (
                <button key={value} className={dpi === value ? "active" : ""} onClick={() => setDpi(value)}>{value}</button>
              ))}
            </div>
          </Field>
          <Field label="Overlays">
            <label className="check"><input type="checkbox" checked={showPerf} onChange={(event) => setShowPerf(event.target.checked)} /> Perforation guide</label>
            <label className="check"><input type="checkbox" checked={showBleed} onChange={(event) => setShowBleed(event.target.checked)} /> Trim/bleed edge</label>
            <label className="check"><input type="checkbox" checked={showNumbers} onChange={(event) => setShowNumbers(event.target.checked)} /> Numbered proof</label>
          </Field>
          <div className="qa-card">
            <h2>Print Checks</h2>
            <CheckRow ok label="Grid alignment" detail={`${sheet.tabs} / ${sheet.tabs} cells`} />
            <CheckRow ok={qa.blanks === 0} label="Sheet fill" detail={qa.blanks ? `${qa.blanks} blank` : "complete"} />
            <CheckRow ok={qa.lowRes === 0} label="Resolution" detail={qa.lowRes ? `${qa.lowRes} low-res` : `${dpi} DPI`} />
            <CheckRow ok label="Metadata" detail="undosed art print" />
          </div>
          <div className="style-card">
            <h2>Style Lab</h2>
            <button className="primary wide secondary" onClick={extractStyle}>
              <Sparkles size={16} /> Extract Selected Style
            </button>
            <div className="palette-row">
              {styleRecipe.palette.map((color) => <span key={color} style={{ background: color }} title={color} />)}
            </div>
            <div className="recipe-chips">
              <span>{styleRecipe.linework}</span>
              <span>{styleRecipe.texture}</span>
              <span>{styleRecipe.composition}</span>
              <span>{styleRecipe.era}</span>
            </div>
          </div>
          <div className="style-card">
            <h2>Generation Panel</h2>
            <textarea
              value={aiPrompt}
              onChange={(event) => setAiPrompt(event.target.value)}
              aria-label="Generation prompt"
            />
            <div className="export-stack compact">
              <button className="primary wide secondary" onClick={generateFillerTiles}>
                <WandSparkles size={16} /> Filler Tiles
              </button>
              <button className="primary wide secondary" onClick={generateFullSheetConcept}>
                <WandSparkles size={16} /> Full Sheet
              </button>
              <button className="primary wide secondary" onClick={remixSelected}>
                <WandSparkles size={16} /> Remix Selected
              </button>
            </div>
          </div>
          <div className="selected-card">
            <h2>Selected Image</h2>
            {selectedImage && <img src={selectedImage.src} alt={selectedImage.name} />}
            <strong>{selectedImage?.name}</strong>
            <span>{selectedImage?.width || 900} x {selectedImage?.height || 900}px</span>
          </div>
          <div className="export-stack">
            <button className="primary wide" onClick={() => exportCanvas("art")}>
              <Download size={16} /> Art Only PNG
            </button>
            <button className="primary wide secondary" onClick={() => exportCanvas("proof")}>
              <Download size={16} /> Proof PNG
            </button>
            <button className="primary wide secondary" onClick={exportSpec}>
              <Download size={16} /> Print Spec JSON
            </button>
            <button className="primary wide" onClick={exportPdf}>
              <Download size={16} /> PDF Package
            </button>
          </div>
        </aside>
      </section>

      <footer className="statusbar">
        <span>Project: {projectName}</span>
        <span>{message}</span>
        <span>{sheet.tabs} tabs | {qa.imported || thumbnails.length} images | {qa.lowRes} warnings</span>
      </footer>
    </main>
  );
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function PanelTitle({ icon, title, meta }) {
  return (
    <div className="panel-title">
      <div>{icon}<h2>{title}</h2></div>
      <span>{meta}</span>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function SelectValue({ text }) {
  return (
    <button className="select-value">
      <span>{text}</span>
      <ChevronDown size={15} />
    </button>
  );
}

function CheckRow({ ok, label, detail }) {
  return (
    <div className="check-row">
      <Check size={14} className={ok ? "ok" : "warn"} />
      <span>{label}</span>
      <strong>{detail}</strong>
    </div>
  );
}

function buildCells(images, layout, rows, cols, seed) {
  const count = rows * cols;
  if (!images.length) return Array.from({ length: count }, () => ({ image: null }));
  const randomOrder = seededOrder(count, seed);
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / cols);
    const col = index % cols;
    let imageIndex = index;
    if (layout === "poster") imageIndex = 0;
    if (layout === "checker") imageIndex = (row + col) % images.length;
    if (layout === "radial") {
      const mirrorRow = Math.min(row, rows - 1 - row);
      const mirrorCol = Math.min(col, cols - 1 - col);
      imageIndex = mirrorRow * Math.ceil(cols / 2) + mirrorCol;
    }
    if (layout === "bands") imageIndex = Math.floor(row / 3);
    if (layout === "random") imageIndex = randomOrder[index];
    return { image: images[imageIndex % images.length], row, col };
  });
}

function drawSheet(canvas, options) {
  if (!canvas) return;
  const { cells, sheet, dpi, crop, showPerf, showNumbers, showBleed, posterImage, layout, perfOnly } = options;
  const size = Math.round(sheet.inches * dpi);
  const tab = size / sheet.cols;
  const ctx = canvas.getContext("2d");
  canvas.width = size;
  canvas.height = size;
  ctx.fillStyle = "#eee5d0";
  ctx.fillRect(0, 0, size, size);
  drawPaperTexture(ctx, size, dpi);

  if (perfOnly) {
    ctx.fillStyle = "#f7f1df";
    ctx.fillRect(0, 0, size, size);
  } else if (layout === "poster" && posterImage?.image) {
    drawImageFit(ctx, posterImage.image, 0, 0, size, size, "cover");
  } else {
    cells.forEach((cell, index) => {
      const x = (index % sheet.cols) * tab;
      const y = Math.floor(index / sheet.cols) * tab;
      if (cell.image?.image) {
        drawImageFit(ctx, cell.image.image, x, y, tab, tab, crop);
      } else {
        ctx.fillStyle = STYLE_SEEDS[index % STYLE_SEEDS.length][index % 4];
        ctx.fillRect(x, y, tab, tab);
      }
    });
  }

  if (showBleed) {
    ctx.strokeStyle = "rgba(239, 229, 205, 0.95)";
    ctx.lineWidth = Math.max(6, dpi * 0.025);
    ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, size - ctx.lineWidth, size - ctx.lineWidth);
  }

  if (showPerf) drawPerforation(ctx, size, sheet.cols, sheet.rows, dpi);
  if (showNumbers) drawNumbers(ctx, size, sheet.cols, sheet.rows, dpi);
}

function makeSheetCanvas(options) {
  const canvas = document.createElement("canvas");
  drawSheet(canvas, options);
  return canvas;
}

function drawImageFit(ctx, image, x, y, w, h, mode) {
  const sourceRatio = image.width / image.height;
  const targetRatio = w / h;
  let sw = image.width;
  let sh = image.height;
  let sx = 0;
  let sy = 0;
  let dw = w;
  let dh = h;
  let dx = x;
  let dy = y;

  if (mode === "cover") {
    if (sourceRatio > targetRatio) {
      sw = image.height * targetRatio;
      sx = (image.width - sw) / 2;
    } else {
      sh = image.width / targetRatio;
      sy = (image.height - sh) / 2;
    }
  } else if (sourceRatio > targetRatio) {
    dh = w / sourceRatio;
    dy = y + (h - dh) / 2;
  } else {
    dw = h * sourceRatio;
    dx = x + (w - dw) / 2;
  }

  ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawPerforation(ctx, size, cols, rows, dpi) {
  const tabW = size / cols;
  const tabH = size / rows;
  ctx.save();
  ctx.strokeStyle = "rgba(18, 20, 21, 0.68)";
  ctx.lineWidth = Math.max(1, dpi / 300);
  ctx.setLineDash([Math.max(2, dpi * 0.012), Math.max(3, dpi * 0.014)]);
  for (let col = 0; col <= cols; col++) {
    const x = col * tabW;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  for (let row = 0; row <= rows; row++) {
    const y = row * tabH;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNumbers(ctx, size, cols, rows, dpi) {
  const tab = size / cols;
  ctx.save();
  ctx.fillStyle = "rgba(10, 12, 13, 0.55)";
  ctx.font = `${Math.max(5, dpi * 0.026)}px ui-monospace, monospace`;
  for (let index = 0; index < cols * rows; index++) {
    const x = (index % cols) * tab + tab * 0.12;
    const y = Math.floor(index / cols) * tab + tab * 0.3;
    ctx.fillText(String(index + 1), x, y);
  }
  ctx.restore();
}

function drawPaperTexture(ctx, size, dpi) {
  const dots = Math.floor(size * 0.12);
  for (let i = 0; i < dots; i++) {
    const alpha = 0.018 + (i % 5) * 0.006;
    ctx.fillStyle = `rgba(40, 34, 25, ${alpha})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, Math.max(1, dpi / 220), Math.max(1, dpi / 220));
  }
}

function createDemoImages() {
  return Array.from({ length: 36 }, (_, index) => {
    const canvas = document.createElement("canvas");
    canvas.width = 420;
    canvas.height = 420;
    const ctx = canvas.getContext("2d");
    const palette = STYLE_SEEDS[index % STYLE_SEEDS.length];
    ctx.fillStyle = palette[3];
    ctx.fillRect(0, 0, 420, 420);
    ctx.translate(210, 210);
    for (let i = 0; i < 18; i++) {
      ctx.rotate((Math.PI * 2) / 18);
      ctx.fillStyle = palette[i % palette.length];
      ctx.beginPath();
      ctx.arc(80 + (index % 5) * 9, 0, 30 + (i % 4) * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(240,235,215,.55)";
      ctx.lineWidth = 3;
      ctx.strokeRect(12 + i * 2, 12 + i, 96, 96);
    }
    ctx.rotate(index * 0.13);
    ctx.fillStyle = palette[1];
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#11161a";
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = "#11161a";
    ctx.fillRect(-9, -54, 18, 108);
    ctx.fillRect(-54, -9, 108, 18);
    const img = new Image();
    img.src = canvas.toDataURL("image/png");
    return {
      id: `demo-${index}`,
      name: `demo-tile-${index + 1}.png`,
      src: img.src,
      image: img,
      width: 420,
      height: 420
    };
  });
}

function analyzeImageStyle(imageRecord) {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(imageRecord.image, 0, 0, 96, 96);
  const { data } = ctx.getImageData(0, 0, 96, 96);
  const buckets = new Map();
  let contrast = 0;
  let warm = 0;
  let saturated = 0;
  for (let i = 0; i < data.length; i += 16) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    contrast += max - min;
    warm += r - b;
    saturated += max - min > 58 ? 1 : 0;
    const key = `${Math.round(r / 42) * 42},${Math.round(g / 42) * 42},${Math.round(b / 42) * 42}`;
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  const palette = [...buckets.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([key]) => `#${key.split(",").map((value) => Number(value).toString(16).padStart(2, "0")).join("")}`);
  const averageContrast = contrast / (data.length / 16);
  const saturationScore = saturated / (data.length / 16);
  return {
    name: `Style from ${imageRecord.name}`,
    palette: palette.length ? palette : DEFAULT_STYLE_RECIPE.palette,
    linework: averageContrast > 95 ? "heavy black contour" : "soft printed edges",
    texture: saturationScore > 0.58 ? "dense ink and paper tooth" : "faded absorbent paper grain",
    composition: "selected-image rhythm",
    era: warm > 0 ? "warm vintage blotter" : "cool underground print",
    artifacts: ["perforation", "ink spread", averageContrast > 95 ? "hard registration" : "aged scan softness"]
  };
}

function createGeneratedTile(recipe, prompt, seed) {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  const palette = recipe.palette?.length ? recipe.palette : DEFAULT_STYLE_RECIPE.palette;
  drawGeneratedPattern(ctx, 420, palette, prompt, seed, false);
  const image = new Image();
  image.src = canvas.toDataURL("image/png");
  return {
    id: `generated-tile-${Date.now()}-${seed}`,
    name: `generated-filler-${seed}.png`,
    src: image.src,
    image: canvas,
    width: 420,
    height: 420
  };
}

function createGeneratedSheet(recipe, prompt, seed) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  const palette = recipe.palette?.length ? recipe.palette : DEFAULT_STYLE_RECIPE.palette;
  drawGeneratedPattern(ctx, 1200, palette, prompt, seed, true);
  const image = new Image();
  image.src = canvas.toDataURL("image/png");
  return {
    id: `generated-sheet-${Date.now()}-${seed}`,
    name: "generated-full-sheet-concept.png",
    src: image.src,
    image: canvas,
    width: 1200,
    height: 1200
  };
}

function remixImage(imageRecord, recipe, prompt, seed) {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 720;
  const ctx = canvas.getContext("2d");
  drawImageFit(ctx, imageRecord.image, 0, 0, 720, 720, "cover");
  ctx.globalCompositeOperation = "source-atop";
  const gradient = ctx.createRadialGradient(360, 360, 40, 360, 360, 510);
  const palette = recipe.palette?.length ? recipe.palette : DEFAULT_STYLE_RECIPE.palette;
  gradient.addColorStop(0, palette[1] || "#f5c243");
  gradient.addColorStop(0.52, palette[2] || "#26b7c9");
  gradient.addColorStop(1, palette[0] || "#f55f45");
  ctx.fillStyle = gradient;
  ctx.globalAlpha = 0.42;
  ctx.fillRect(0, 0, 720, 720);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  drawGeneratedPattern(ctx, 720, palette, prompt, seed, false, true);
  const image = new Image();
  image.src = canvas.toDataURL("image/png");
  return {
    id: `remix-${Date.now()}-${seed}`,
    name: `remix-${imageRecord.name}`,
    src: image.src,
    image: canvas,
    width: 720,
    height: 720
  };
}

function drawGeneratedPattern(ctx, size, palette, prompt, seed, fullSheet, overlayOnly = false) {
  const rng = seededRandom(seed + prompt.length);
  if (!overlayOnly) {
    ctx.fillStyle = palette[3] || "#eee5d0";
    ctx.fillRect(0, 0, size, size);
  }
  ctx.save();
  ctx.translate(size / 2, size / 2);
  const rings = fullSheet ? 34 : 18;
  for (let i = 0; i < rings; i++) {
    const angle = (Math.PI * 2 * i) / rings;
    const radius = size * (0.16 + rng() * 0.32);
    ctx.save();
    ctx.rotate(angle + rng() * 0.08);
    ctx.fillStyle = palette[i % palette.length];
    ctx.strokeStyle = "rgba(10, 13, 14, 0.72)";
    ctx.lineWidth = size * (fullSheet ? 0.006 : 0.012);
    ctx.beginPath();
    ctx.arc(radius, 0, size * (0.04 + rng() * 0.045), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(241, 232, 205, 0.42)";
    ctx.strokeRect(radius - size * 0.07, -size * 0.07, size * 0.14, size * 0.14);
    ctx.restore();
  }
  ctx.fillStyle = palette[1] || "#f5c243";
  ctx.strokeStyle = "#101415";
  ctx.lineWidth = size * 0.02;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.11, 0);
  ctx.lineTo(size * 0.11, 0);
  ctx.moveTo(0, -size * 0.11);
  ctx.lineTo(0, size * 0.11);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = overlayOnly ? 0.22 : 0.12;
  ctx.fillStyle = "#f5ecd4";
  for (let i = 0; i < size * 1.4; i++) {
    ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 2, 1 + rng() * 2);
  }
  ctx.globalAlpha = 1;
}

function addPdfPage(doc, canvas, title, pageIndex) {
  if (pageIndex > 0) doc.addPage([8.5, 11], "portrait");
  doc.setFillColor("#f7f1df");
  doc.rect(0, 0, 8.5, 11, "F");
  doc.setTextColor("#111617");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`Blotter Plotter - ${title}`, 0.5, 0.45);
  doc.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0.5, 0.75, 7.5, 7.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("Undosed art print. Perforation/proof guides are production references.", 0.5, 8.55);
}

function addSpecPage(doc, payload) {
  doc.addPage([8.5, 11], "portrait");
  doc.setFillColor("#111617");
  doc.rect(0, 0, 8.5, 11, "F");
  doc.setTextColor("#edf2ec");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("Print Spec", 0.65, 0.8);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const lines = [
    `Project: ${payload.projectName}`,
    `Format: ${payload.sheet.name}`,
    `Sheet: ${payload.sheet.inches} x ${payload.sheet.inches} in`,
    `Grid: ${payload.sheet.cols} x ${payload.sheet.rows} / ${payload.sheet.tabs} tabs`,
    `DPI: ${payload.dpi}`,
    `Layout: ${payload.layout}`,
    `Crop: ${payload.crop}`,
    `Images: ${payload.images.length || "demo set"}`,
    `Warnings: ${payload.qa.lowRes}`,
    `Style: ${payload.styleRecipe.name}`,
    `Linework: ${payload.styleRecipe.linework}`,
    `Texture: ${payload.styleRecipe.texture}`,
    `Composition: ${payload.styleRecipe.composition}`,
    `Era: ${payload.styleRecipe.era}`,
    `Artifacts: ${payload.styleRecipe.artifacts.join(", ")}`,
    "Safety: undosed art print; no controlled substances."
  ];
  lines.forEach((line, index) => doc.text(line, 0.65, 1.25 + index * 0.28));
  payload.styleRecipe.palette.forEach((color, index) => {
    const { r, g, b } = hexToRgb(color);
    doc.setFillColor(r, g, b);
    doc.rect(0.65 + index * 0.42, 6.2, 0.32, 0.32, "F");
  });
}

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        resolve({
          id: `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
          name: file.name,
          src: reader.result,
          image,
          width: image.naturalWidth,
          height: image.naturalHeight
        });
      };
      image.onerror = reject;
      image.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function loadImageRecord(record) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      resolve({
        id: record.id || `${record.name}-${Math.random().toString(36).slice(2)}`,
        name: record.name || "project-image.png",
        src: record.src,
        image,
        width: record.width || image.naturalWidth,
        height: record.height || image.naturalHeight
      });
    };
    image.onerror = reject;
    image.src = record.src;
  });
}

function seededOrder(count, seed) {
  let value = seed || 1;
  return Array.from({ length: count }, (_, index) => {
    value = (value * 9301 + 49297) % 233280;
    return Math.floor((value / 233280) * count) + index;
  });
}

function seededRandom(seed) {
  let value = Math.max(1, seed || 1);
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const value = Number.parseInt(clean.length === 3 ? clean.split("").map((char) => char + char).join("") : clean, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255
  };
}

function slugify(value) {
  return String(value || "blotter-project")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "blotter-project";
}

function downloadDataUrl(dataUrl, filename) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  downloadDataUrl(url, filename);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

createRoot(document.getElementById("root")).render(<App />);
