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
  PackageCheck,
  Plus,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Upload,
  WandSparkles,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import "./styles.css";

const TAB_INCH = 0.25;

const SHEET_PRESETS = [
  {
    id: "7.5x7.5-presentation-matte",
    name: "7.5 x 7.5",
    label: "7.5 x 7.5 presentation matte",
    w: 7.5,
    h: 7.5,
    rows: 30,
    cols: 30,
    align: "center",
    isDefault: true,
    paper: "presentation matte",
    notes: "Main Plotter default: 7.5 x 7.5 print sheet on presentation matte paper."
  },
  {
    id: "8x8",
    name: "8 x 8",
    label: "8 x 8 default",
    w: 8,
    h: 8,
    rows: 30,
    cols: 30,
    align: "center",
    notes: "7.5 x 7.5 print area, 0.25 in trim margin all around."
  },
  {
    id: "a6-card",
    name: "A6 card",
    label: "A6 card",
    w: 6.25,
    h: 9,
    rows: 32,
    cols: 25,
    align: "center",
    foldedW: 6.25,
    foldedH: 4.5,
    notes: "6.25 x 8.0 print area, 800 tabs. Full sheet width."
  },
  {
    id: "a7-card",
    name: "A7 card",
    label: "A7 card",
    w: 7,
    h: 10,
    rows: 36,
    cols: 25,
    align: "center",
    foldedW: 7,
    foldedH: 5,
    notes: "6.25 x 9.0 print area, 900 tabs."
  },
  {
    id: "a9-card",
    name: "A9 card",
    label: "A9 card",
    w: 5.75,
    h: 17,
    rows: 45,
    cols: 20,
    align: "top",
    foldedW: 5.75,
    foldedH: 8.5,
    notes: "5.0 x 11.25 print area, top-aligned with bottom fold/branding reserve."
  },
  {
    id: "11x15",
    name: "11 x 15",
    label: "11 x 15 large",
    w: 11,
    h: 15,
    rows: 58,
    cols: 42,
    align: "center",
    notes: "10.5 x 14.5 print area, 2436 tabs."
  }
].map((sheet) => {
  const printW = sheet.cols * TAB_INCH;
  const printH = sheet.rows * TAB_INCH;
  const marginX = (sheet.w - printW) / 2;
  const marginTop = sheet.align === "top" ? TAB_INCH : (sheet.h - printH) / 2;
  const marginBottom = sheet.h - printH - marginTop;
  return {
    ...sheet,
    kind: "art",
    borderless: false,
    printW,
    printH,
    marginX,
    marginTop,
    marginBottom,
    tabs: sheet.cols * sheet.rows
  };
});

const CLASSIC = SHEET_PRESETS.find((sheet) => sheet.isDefault) || SHEET_PRESETS[0];

const LAYOUTS = [
  { id: "manual", label: "Place", description: "Drag images onto exact sheet positions." },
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

const SETTINGS_STORAGE_KEY = "blotter-plotter.settings.v2";
const AUTH_STORAGE_KEY = "blotter-plotter.admin-unlocked";
const ADMIN_PIN = (import.meta.env.VITE_ADMIN_PIN || (import.meta.env.DEV ? "123456" : "")).trim();
const ADMIN_PIN_IS_CONFIGURED = /^\d{6}$/.test(ADMIN_PIN);

function App() {
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const projectInputRef = useRef(null);
  const [isUnlocked, setIsUnlocked] = useState(() => {
    try {
      return window.sessionStorage.getItem(AUTH_STORAGE_KEY) === "true";
    } catch (error) {
      return false;
    }
  });
  const [pinValue, setPinValue] = useState("");
  const [pinError, setPinError] = useState("");
  const [images, setImages] = useState([]);
  const [selected, setSelected] = useState(0);
  const [layout, setLayout] = useState("grid");
  const [useDemoImages, setUseDemoImages] = useState(true);
  const [placements, setPlacements] = useState({});
  const [imageEdits, setImageEdits] = useState({});
  const [crop, setCrop] = useState("cover");
  const [showPerf, setShowPerf] = useState(true);
  const [showNumbers, setShowNumbers] = useState(false);
  const [showBleed, setShowBleed] = useState(true);
  const [dpi, setDpi] = useState(300);
  const [zoom, setZoom] = useState(0.72);
  const [seed, setSeed] = useState(7);
  const [sheetPresetId, setSheetPresetId] = useState(CLASSIC.id);
  const [projectName, setProjectName] = useState("Desert Trip Collection");
  const [styleRecipe, setStyleRecipe] = useState(DEFAULT_STYLE_RECIPE);
  const [aiPrompt, setAiPrompt] = useState("rubber-hose occult sunburst, aged paper, bold ink, 1990s vanity blotter feel");
  const [message, setMessage] = useState("Ready for images.");
  const [sourceGrids, setSourceGrids] = useState([]);
  const [selectedGrid, setSelectedGrid] = useState(0);
  const [extractSettings, setExtractSettings] = useState({
    rows: 5,
    cols: 4,
    marginX: 0,
    marginY: 0,
    gutterX: 0,
    gutterY: 0,
    sampleMode: "center",
    outputPixels: 1200,
    dpi: 300,
    background: "#f7f1df",
    autoLevels: true,
    sharpen: true
  });
  const [isolatedTiles, setIsolatedTiles] = useState([]);
  const [settingsHydrated, setSettingsHydrated] = useState(false);

  const sheet = useMemo(
    () => SHEET_PRESETS.find((preset) => preset.id === sheetPresetId) || CLASSIC,
    [sheetPresetId]
  );
  const outputPixelsW = Math.round(sheet.w * dpi);
  const outputPixelsH = Math.round(sheet.h * dpi);
  const printPixelsW = Math.round(sheet.printW * dpi);
  const printPixelsH = Math.round(sheet.printH * dpi);
  const tabPixelsW = printPixelsW / sheet.cols;
  const tabPixelsH = printPixelsH / sheet.rows;

  const thumbnails = useMemo(() => {
    if (images.length > 0) return images;
    return useDemoImages ? createDemoImages() : [];
  }, [images, useDemoImages]);

  const cells = useMemo(() => {
    return buildCells(thumbnails, layout, sheet.rows, sheet.cols, seed, placements);
  }, [thumbnails, layout, placements, seed, sheet.rows, sheet.cols]);

  const qa = useMemo(() => {
    const imported = images.length;
    const used = new Set(cells.map((cell) => cell.image?.id).filter(Boolean)).size;
    const lowRes = images.filter((image) => image.width < tabPixelsW || image.height < tabPixelsH).length;
    const blanks = cells.filter((cell) => !cell.image).length;
    const repeated = Math.max(0, sheet.tabs - used);
    return { imported, used, lowRes, blanks, repeated };
  }, [cells, images, sheet.tabs, tabPixelsH, tabPixelsW]);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY) || "null");
      if (saved) {
        setProjectName(saved.projectName || "Untitled Blotter Project");
        setLayout(saved.layout || "grid");
        setUseDemoImages(saved.useDemoImages ?? true);
        setPlacements(saved.placements || {});
        setImageEdits(saved.imageEdits || {});
        setCrop(saved.crop || "cover");
        setShowPerf(saved.showPerf ?? true);
        setShowNumbers(saved.showNumbers ?? false);
        setShowBleed(saved.showBleed ?? true);
        setDpi(saved.dpi || 300);
        setZoom(saved.zoom || 0.72);
        setSeed(saved.seed || 7);
        setSheetPresetId(saved.sheetPresetId || CLASSIC.id);
        setStyleRecipe(saved.styleRecipe || DEFAULT_STYLE_RECIPE);
        setAiPrompt(saved.aiPrompt || "");
        setExtractSettings((current) => ({ ...current, ...(saved.extractSettings || {}) }));
        setMessage("Restored your last workspace settings.");
      }
    } catch (error) {
      setMessage("Local settings could not be restored.");
    } finally {
      setSettingsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!settingsHydrated) return;
    const payload = {
      projectName,
      layout,
      useDemoImages,
      placements,
      imageEdits,
      crop,
      showPerf,
      showNumbers,
      showBleed,
      dpi,
      zoom,
      seed,
      sheetPresetId,
      styleRecipe,
      aiPrompt,
      extractSettings
    };
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
  }, [aiPrompt, crop, dpi, extractSettings, imageEdits, layout, placements, projectName, seed, settingsHydrated, sheetPresetId, showBleed, showNumbers, showPerf, styleRecipe, useDemoImages, zoom]);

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
      layout,
      sourceImages: thumbnails,
      placements,
      imageEdits,
      fillEmptyCells: useDemoImages && thumbnails.length > 0
    });
  }, [cells, crop, imageEdits, layout, placements, sheet, showBleed, showNumbers, showPerf, thumbnails, useDemoImages]);

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((file) => file.type.startsWith("image/"));
    if (!files.length) return;
    const loaded = await Promise.all(files.slice(0, 900).map(loadImageFile));
    const sheetLike = loaded.length > 1 && loaded.filter(looksLikeCardSheet).length >= Math.ceil(loaded.length * 0.65);
    if (sheetLike) {
      setSourceGrids((current) => [...current, ...loaded]);
      setSelectedGrid(0);
      setMessage(`${loaded.length} card-sheet photo${loaded.length === 1 ? "" : "s"} detected. They are queued in Batch Isolator; choose rows/columns, then isolate cards.`);
      return;
    }
    setImages((current) => [...current, ...loaded].slice(0, 900));
    setUseDemoImages(false);
    if (layout !== "manual") setLayout(loaded.length <= 6 ? "manual" : "grid");
    setSelected(0);
    setMessage(`${loaded.length} image${loaded.length === 1 ? "" : "s"} imported. ${loaded.length <= 6 ? "Use Place mode or drag thumbnails onto the sheet." : "Use Grid mode or isolate source sheets."}`);
  };

  const handleGridFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((file) => file.type.startsWith("image/"));
    if (!files.length) return;
    const loaded = await Promise.all(files.map(loadImageFile));
    setSourceGrids((current) => [...current, ...loaded]);
    setSelectedGrid(0);
    setMessage(`${loaded.length} source grid${loaded.length === 1 ? "" : "s"} queued for isolation.`);
  };

  const newBlankProject = () => {
    setPlacements({});
    setUseDemoImages(false);
    setLayout("manual");
    setSheetPresetId(CLASSIC.id);
    setMessage("Canvas reset. Image library kept.");
  };

  const clearLibrary = () => {
    setImages([]);
    setPlacements({});
    setImageEdits({});
    setUseDemoImages(false);
    setSelected(0);
    setMessage("Image library cleared.");
  };

  const removeSelectedImage = () => {
    if (!selectedImage || selectedImage.id.startsWith("demo-")) return;
    setImages((current) => current.filter((image) => image.id !== selectedImage.id));
    setPlacements((current) => {
      const next = { ...current };
      delete next[selectedImage.id];
      return next;
    });
    setImageEdits((current) => {
      const next = { ...current };
      delete next[selectedImage.id];
      return next;
    });
    setSelected((value) => Math.max(0, value - 1));
    setMessage(`Deleted ${selectedImage.name} from library.`);
  };

  const removeSelectedFromCanvas = () => {
    if (!selectedImage) return;
    setPlacements((current) => {
      const next = { ...current };
      delete next[selectedImage.id];
      return next;
    });
    setLayout("manual");
    setMessage(`Removed ${selectedImage.name} from canvas. Library kept.`);
  };

  const loadDemoSet = () => {
    setImages([]);
    setPlacements({});
    setImageEdits({});
    setUseDemoImages(true);
    setLayout("grid");
    setSheetPresetId(CLASSIC.id);
    setSelected(0);
    setMessage("Demo art loaded.");
  };

  const updatePlacement = (imageId, patch) => {
    setPlacements((current) => {
      const index = thumbnails.findIndex((image) => image.id === imageId);
      const next = {
        ...getPlacementForImage({ id: imageId }, Math.max(0, index), sheet),
        ...(current[imageId] || {}),
        ...patch
      };
      next.row = clamp(Math.round(next.row), 0, sheet.rows - 1);
      next.col = clamp(Math.round(next.col), 0, sheet.cols - 1);
      next.rowSpan = clamp(Math.round(next.rowSpan), 1, sheet.rows - next.row);
      next.colSpan = clamp(Math.round(next.colSpan), 1, sheet.cols - next.col);
      return { ...current, [imageId]: next };
    });
  };

  const updateImageEdit = (imageId, patch) => {
    setImageEdits((current) => ({
      ...current,
      [imageId]: {
        ...getImageEdit(imageId, current),
        ...patch
      }
    }));
  };

  const resetImageEdit = (imageId) => {
    setImageEdits((current) => {
      const next = { ...current };
      delete next[imageId];
      return next;
    });
    setMessage("Image adjustments reset.");
  };

  const duplicateSelectedImage = () => {
    if (!selectedImage) return;
    const duplicate = {
      ...selectedImage,
      id: `${selectedImage.id}-copy-${Date.now()}`,
      name: `copy-${selectedImage.name}`
    };
    setImages((current) => [...current, duplicate].slice(0, 900));
    setUseDemoImages(false);
    setLayout("manual");
    setPlacements((current) => {
      const base = getPlacementForImage(selectedImage, selected, sheet, current);
      return {
        ...current,
        [duplicate.id]: {
          ...base,
          row: clamp(base.row + 1, 0, sheet.rows - 1),
          col: clamp(base.col + 1, 0, sheet.cols - 1)
        }
      };
    });
    setImageEdits((current) => ({ ...current, [duplicate.id]: getImageEdit(selectedImage.id, current) }));
    setSelected(images.length);
    setMessage(`Duplicated ${selectedImage.name}.`);
  };

  const placeImageOnCanvas = (imageId, event) => {
    const canvas = canvasRef.current;
    if (!canvas || !imageId) return;
    const rect = canvas.getBoundingClientRect();
    const sheetX = ((event.clientX - rect.left) / rect.width) * sheet.w;
    const sheetY = ((event.clientY - rect.top) / rect.height) * sheet.h;
    const col = clamp(Math.floor(((sheetX - sheet.marginX) / sheet.printW) * sheet.cols), 0, sheet.cols - 1);
    const row = clamp(Math.floor(((sheetY - sheet.marginTop) / sheet.printH) * sheet.rows), 0, sheet.rows - 1);
    updatePlacement(imageId, { row, col });
    setLayout("manual");
    setUseDemoImages(false);
    const imageIndex = thumbnails.findIndex((image) => image.id === imageId);
    if (imageIndex >= 0) setSelected(imageIndex);
    setMessage("Placed image on sheet. Adjust its span in Selected Image.");
  };

  const updateExtract = (patch) => {
    setExtractSettings((current) => ({ ...current, ...patch }));
  };

  const isolateSourceGrid = (source, index = selectedGrid) => {
    if (!source?.image) return null;
    const canvas = isolateRepeatedImage(source.image, extractSettings);
    const name = `${slugify(source.name.replace(/\.[^.]+$/, ""))}-isolated-${extractSettings.outputPixels}px-${extractSettings.dpi}dpi.png`;
    return {
      id: `isolated-${source.id}-${Date.now()}-${index}`,
      sourceId: source.id,
      name,
      src: canvas.toDataURL("image/png"),
      canvas,
      width: canvas.width,
      height: canvas.height,
      dpi: extractSettings.dpi,
      sourceName: source.name
    };
  };

  const isolateSelectedGrid = () => {
    const source = sourceGrids[selectedGrid];
    const isolated = isolateSourceGrid(source);
    if (!isolated) return;
    setIsolatedTiles((current) => [isolated, ...current]);
    setMessage(`Isolated ${source.name} as a ${isolated.width} x ${isolated.height}px 1:1 PNG.`);
  };

  const isolateAllGrids = () => {
    const generated = sourceGrids.map((source, index) => isolateSourceGrid(source, index)).filter(Boolean);
    if (!generated.length) return;
    setIsolatedTiles((current) => [...generated.reverse(), ...current]);
    setMessage(`Isolated ${generated.length} repeated image${generated.length === 1 ? "" : "s"}.`);
  };

  const exportIsolatedTile = (tile) => {
    if (!tile?.canvas) return;
    downloadCanvasPng(tile.canvas, tile.name, tile.dpi || extractSettings.dpi);
    setMessage(`Exported ${tile.name}`);
  };

  const exportAllIsolated = () => {
    isolatedTiles.forEach((tile, index) => {
      window.setTimeout(() => exportIsolatedTile(tile), index * 180);
    });
    setMessage(`Queued ${isolatedTiles.length} isolated PNG download${isolatedTiles.length === 1 ? "" : "s"}.`);
  };

  const buildProjectPayload = () => ({
    app: "Blotter Plotter",
    version: 2,
    savedAt: new Date().toISOString(),
    projectName,
    settings: { layout, useDemoImages, placements, imageEdits, crop, showPerf, showNumbers, showBleed, dpi, zoom, seed, sheetPresetId, extractSettings },
    styleRecipe,
    aiPrompt,
    images: images.map(({ id, name, src, width, height }) => ({ id, name, src, width, height }))
  });

  const saveProject = () => {
    const project = buildProjectPayload();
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
      setUseDemoImages(project.settings?.useDemoImages ?? restoredImages.length === 0);
      setPlacements(project.settings?.placements || {});
      setImageEdits(project.settings?.imageEdits || {});
      setLayout(project.settings?.layout || "grid");
      setCrop(project.settings?.crop || "cover");
      setShowPerf(project.settings?.showPerf ?? true);
      setShowNumbers(project.settings?.showNumbers ?? false);
      setShowBleed(project.settings?.showBleed ?? true);
      setDpi(project.settings?.dpi || 300);
      setZoom(project.settings?.zoom || 0.72);
      setSeed(project.settings?.seed || 7);
      setSheetPresetId(project.settings?.sheetPresetId || CLASSIC.id);
      setStyleRecipe(project.styleRecipe || DEFAULT_STYLE_RECIPE);
      setAiPrompt(project.aiPrompt || aiPrompt);
      setExtractSettings((current) => ({ ...current, ...(project.settings?.extractSettings || {}) }));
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
      sourceImages: thumbnails,
      placements,
      imageEdits,
      fillEmptyCells: useDemoImages && thumbnails.length > 0
    });
    const filename = `blotter-plotter-${kind}-${sheet.id}-${sheet.cols}x${sheet.rows}-${dpi}dpi.png`;
    downloadCanvasPng(exportCanvasEl, filename, dpi);
    setMessage(`Exported ${filename}`);
  };

  const exportSpec = () => {
    const spec = {
      app: "Blotter Plotter",
      specVersion: 1,
      purpose: "Undosed blotter-style art print package",
      sheetId: sheet.id,
      gridCols: sheet.cols,
      gridRows: sheet.rows,
      dpi,
      exportPixels: {
        width: outputPixelsW,
        height: outputPixelsH,
        printWidth: printPixelsW,
        printHeight: printPixelsH
      },
      format: {
        sheetId: sheet.id,
        preset: sheet.name,
        sheetInches: `${sheet.w} x ${sheet.h}`,
        printAreaInches: `${sheet.printW} x ${sheet.printH}`,
        margins: {
          leftRight: sheet.marginX,
          top: sheet.marginTop,
          bottom: sheet.marginBottom
        },
        align: sheet.align,
        grid: `${sheet.cols} x ${sheet.rows}`,
        tabs: sheet.tabs,
        tabInches: `${TAB_INCH} x ${TAB_INCH}`
      },
      export: {
        dpi,
        pixelSize: `${outputPixelsW} x ${outputPixelsH}`,
        printPixelSize: `${printPixelsW} x ${printPixelsH}`,
        tabPixels: `${tabPixelsW} x ${tabPixelsH}`,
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
    const artCanvas = makeSheetCanvas({ cells, sheet, dpi: 220, crop, showPerf: false, showNumbers: false, showBleed: false, posterImage: thumbnails[0], layout, sourceImages: thumbnails, placements, imageEdits, fillEmptyCells: useDemoImages && thumbnails.length > 0 });
    const proofCanvas = makeSheetCanvas({ cells, sheet, dpi: 220, crop, showPerf: true, showNumbers, showBleed: true, posterImage: thumbnails[0], layout, sourceImages: thumbnails, placements, imageEdits, fillEmptyCells: useDemoImages && thumbnails.length > 0 });
    const perfCanvas = makeSheetCanvas({ cells: [], sheet, dpi: 220, crop, showPerf: true, showNumbers: false, showBleed: true, posterImage: null, layout: "grid", perfOnly: true });
    addPdfPage(doc, artCanvas, "Art layer", 0);
    addPdfPage(doc, proofCanvas, "Proof layer", 1);
    addPdfPage(doc, perfCanvas, "Perforation guide layer", 2);
    addSpecPage(doc, { projectName, sheet, dpi, layout, crop, qa, styleRecipe, images });
    doc.save(`${slugify(projectName)}-print-package.pdf`);
    setMessage("Exported PDF package.");
  };

  const unlockAdmin = (event) => {
    event.preventDefault();
    if (!ADMIN_PIN_IS_CONFIGURED) {
      setPinError("Admin PIN is not configured for this build.");
      return;
    }
    if (pinValue === ADMIN_PIN) {
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, "true");
      setIsUnlocked(true);
      setPinValue("");
      setPinError("");
      return;
    }
    setPinError("Incorrect PIN.");
    setPinValue("");
  };

  const lockAdmin = () => {
    window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    setIsUnlocked(false);
    setPinValue("");
    setPinError("");
  };

  const selectedImage = thumbnails.length ? thumbnails[selected % thumbnails.length] : null;
  const selectedPlacement = selectedImage ? getPlacementForImage(selectedImage, selected, sheet, placements) : null;
  const selectedImageEdit = selectedImage ? getImageEdit(selectedImage.id, imageEdits) : null;
  const selectedIsPlaced = Boolean(selectedImage && placements[selectedImage.id]);

  if (!isUnlocked) {
    return (
      <PinGate
        pinValue={pinValue}
        pinError={pinError}
        isConfigured={ADMIN_PIN_IS_CONFIGURED}
        onChange={setPinValue}
        onSubmit={unlockAdmin}
      />
    );
  }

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
        <label className="project-name-field">
          <span>Project</span>
          <input
            type="text"
            value={projectName}
            onChange={(event) => setProjectName(event.target.value)}
            onBlur={() => setProjectName((value) => value.trim() || "Untitled Blotter Project")}
          />
        </label>
        <button className="primary ghost" onClick={() => fileInputRef.current?.click()}>
          <Upload size={16} /> Import Images
        </button>
        <button className="primary ghost" onClick={newBlankProject}>
          <RotateCcw size={16} /> Reset Canvas
        </button>
        <button className="primary ghost" onClick={() => projectInputRef.current?.click()}>
          <FileUp size={16} /> Open
        </button>
        <button className="primary ghost" onClick={saveProject}>
          <FileDown size={16} /> Save
        </button>
        <Metric label="Images" value={images.length || (useDemoImages ? "Demo" : 0)} />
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
        <button className="primary ghost" onClick={lockAdmin}>
          Lock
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
          <PanelTitle icon={<FileImage size={15} />} title="Image Library" meta={`${thumbnails.length} images`} />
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
          <div className="library-actions">
            <button onClick={newBlankProject}>
              <RotateCcw size={14} /> Reset Canvas
            </button>
            <button onClick={removeSelectedImage} disabled={!selectedImage || selectedImage.id.startsWith("demo-")}>
              <Trash2 size={14} /> Delete Image
            </button>
            <button onClick={loadDemoSet}>
              <Sparkles size={14} /> Demo
            </button>
            <button onClick={clearLibrary} disabled={!images.length}>
              <Trash2 size={14} /> Clear Library
            </button>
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
            {thumbnails.length ? thumbnails.map((image, index) => (
              <button
                key={image.id}
                className={selected === index ? "thumb selected" : "thumb"}
                onClick={() => setSelected(index)}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData("text/plain", image.id);
                  event.dataTransfer.effectAllowed = "copy";
                }}
                title={image.name}
              >
                <img src={image.src} alt={image.name} />
                <span>{index + 1}</span>
                {layout === "manual" && <em>{placements[image.id] ? "used" : "idle"}</em>}
              </button>
            )) : (
              <div className="empty-library">Blank sheet ready</div>
            )}
          </div>
        </aside>

        <section className="canvas-panel panel">
          <div className="canvas-head">
            <PanelTitle icon={<Maximize size={15} />} title="Sheet Canvas" meta={`${sheet.w}" x ${sheet.h}", ${sheet.tabs} tabs`} />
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
          <div
            className={layout === "manual" ? "canvas-stage manual-drop" : "canvas-stage"}
            onDragOver={(event) => {
              if (event.dataTransfer.types.includes("text/plain")) event.preventDefault();
            }}
            onDrop={(event) => {
              const imageId = event.dataTransfer.getData("text/plain");
              if (!imageId) return;
              event.preventDefault();
              placeImageOnCanvas(imageId, event);
            }}
          >
            <canvas ref={canvasRef} style={{ "--canvas-size": `${720 * zoom}px`, "--canvas-ratio": `${sheet.w} / ${sheet.h}` }} />
          </div>
          <div className="canvas-footer">
            <button title="Zoom out"><ZoomOut size={16} /></button>
            <input type="range" min="0.34" max="1.15" step="0.01" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} />
            <button title="Zoom in"><ZoomIn size={16} /></button>
            <span>1:1 proof available at export</span>
          </div>
        </section>

        <aside className="inspector panel">
          <PanelTitle icon={<Scissors size={15} />} title="Batch Isolator" meta={`${sourceGrids.length} sources`} />
          <div
            className="drop-zone compact-drop"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              handleGridFiles(event.dataTransfer.files);
            }}
            onClick={() => document.getElementById("grid-source-input")?.click()}
          >
            <Upload size={17} />
            <span>Drop grid photos for isolation</span>
          </div>
          <input
            id="grid-source-input"
            className="hidden-input"
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => handleGridFiles(event.target.files)}
          />
          <div className="extractor-card">
            <div className="source-strip">
              {sourceGrids.length ? sourceGrids.map((source, index) => (
                <button
                  key={source.id}
                  className={selectedGrid === index ? "source-thumb selected" : "source-thumb"}
                  title={source.name}
                  onClick={() => setSelectedGrid(index)}
                >
                  <img src={source.src} alt={source.name} />
                </button>
              )) : (
                <div className="empty-source">No source grids loaded</div>
              )}
            </div>
            {sourceGrids[selectedGrid] && (
              <GridPreview source={sourceGrids[selectedGrid]} settings={extractSettings} />
            )}
            <div className="extract-grid">
              <NumberField label="Rows" value={extractSettings.rows} min={1} max={50} onChange={(value) => updateExtract({ rows: value })} />
              <NumberField label="Columns" value={extractSettings.cols} min={1} max={50} onChange={(value) => updateExtract({ cols: value })} />
              <NumberField label="X Margin %" value={extractSettings.marginX} min={0} max={30} onChange={(value) => updateExtract({ marginX: value })} />
              <NumberField label="Y Margin %" value={extractSettings.marginY} min={0} max={30} onChange={(value) => updateExtract({ marginY: value })} />
              <NumberField label="X Gutter %" value={extractSettings.gutterX} min={0} max={15} onChange={(value) => updateExtract({ gutterX: value })} />
              <NumberField label="Y Gutter %" value={extractSettings.gutterY} min={0} max={15} onChange={(value) => updateExtract({ gutterY: value })} />
            </div>
            <Field label="Sample">
              <div className="segmented three">
                <button className={extractSettings.sampleMode === "center" ? "active" : ""} onClick={() => updateExtract({ sampleMode: "center" })}>Center</button>
                <button className={extractSettings.sampleMode === "first" ? "active" : ""} onClick={() => updateExtract({ sampleMode: "first" })}>First</button>
                <button className={extractSettings.sampleMode === "average" ? "active" : ""} onClick={() => updateExtract({ sampleMode: "average" })}>Average</button>
              </div>
            </Field>
            <Field label="Output">
              <div className="segmented three">
                {[900, 1200, 1800].map((value) => (
                  <button key={value} className={extractSettings.outputPixels === value ? "active" : ""} onClick={() => updateExtract({ outputPixels: value })}>
                    {value}px
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Cleanup">
              <label className="check"><input type="checkbox" checked={extractSettings.autoLevels} onChange={(event) => updateExtract({ autoLevels: event.target.checked })} /> Auto levels</label>
              <label className="check"><input type="checkbox" checked={extractSettings.sharpen} onChange={(event) => updateExtract({ sharpen: event.target.checked })} /> Light sharpen</label>
            </Field>
            <div className="export-stack compact">
              <button className="primary wide" onClick={isolateSelectedGrid} disabled={!sourceGrids.length}>
                <Square size={16} /> Isolate Selected
              </button>
              <button className="primary wide secondary" onClick={isolateAllGrids} disabled={!sourceGrids.length}>
                <PackageCheck size={16} /> Isolate Batch
              </button>
            </div>
          </div>
          <div className="isolated-list">
            {isolatedTiles.map((tile) => (
              <button key={tile.id} className="isolated-item" onClick={() => exportIsolatedTile(tile)} title={`Export ${tile.name}`}>
                <img src={tile.src} alt={tile.name} />
                <span>{tile.name}</span>
              </button>
            ))}
          </div>
          {isolatedTiles.length > 0 && (
            <div className="export-stack">
              <button className="primary wide" onClick={exportAllIsolated}>
                <Download size={16} /> Export All Isolated
              </button>
            </div>
          )}
          <PanelTitle icon={<WandSparkles size={15} />} title="Sheet Settings" meta={sheet.name} />
          <Field label="Format Preset">
            <div className="preset-grid">
              {SHEET_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  className={sheetPresetId === preset.id ? "preset active" : "preset"}
                  onClick={() => setSheetPresetId(preset.id)}
                  title={`${preset.w}" x ${preset.h}" sheet, ${preset.tabs} cells`}
                >
                  <strong>{preset.cols} x {preset.rows}</strong>
                  <span>{preset.id} / {preset.tabs}</span>
                </button>
              ))}
            </div>
          </Field>
          <div className="spec-card">
            <div><span>Sheet</span><strong>{sheet.w}" x {sheet.h}"</strong></div>
            <div><span>Print area</span><strong>{sheet.printW}" x {sheet.printH}"</strong></div>
            <div><span>Tab</span><strong>{TAB_INCH}" square</strong></div>
            <div><span>Output</span><strong>{outputPixelsW} x {outputPixelsH} px</strong></div>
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
            <h2>Image Cleanup</h2>
            {selectedImage ? (
              <div className="adjust-grid">
                <RangeField label="Brightness" value={selectedImageEdit.brightness} min={0} max={200} onChange={(value) => updateImageEdit(selectedImage.id, { brightness: value })} />
                <RangeField label="Contrast" value={selectedImageEdit.contrast} min={0} max={200} onChange={(value) => updateImageEdit(selectedImage.id, { contrast: value })} />
                <RangeField label="Saturation" value={selectedImageEdit.saturation} min={0} max={220} onChange={(value) => updateImageEdit(selectedImage.id, { saturation: value })} />
                <RangeField label="Sharpness" value={selectedImageEdit.sharpness} min={0} max={100} onChange={(value) => updateImageEdit(selectedImage.id, { sharpness: value })} />
                <RangeField label="Opacity" value={selectedImageEdit.opacity} min={0} max={100} onChange={(value) => updateImageEdit(selectedImage.id, { opacity: value })} />
              </div>
            ) : (
              <div className="empty-selected">Select an image to adjust</div>
            )}
            <div className="export-stack compact">
              <button className="primary wide secondary" onClick={() => selectedImage && resetImageEdit(selectedImage.id)} disabled={!selectedImage}>
                <RotateCcw size={16} /> Reset Adjustments
              </button>
              <button className="primary wide secondary" disabled title="Adobe/Firefly enhancement hook; needs a signed-in image workflow.">
                <WandSparkles size={16} /> AI Enhance Later
              </button>
            </div>
          </div>
          <div className="selected-card">
            <h2>Selected Image</h2>
            {selectedImage ? (
              <>
                <img src={selectedImage.src} alt={selectedImage.name} />
                <strong>{selectedImage.name}</strong>
                <span>{selectedImage.width} x {selectedImage.height}px</span>
                <div className="export-stack compact">
                  <button className="primary wide secondary" onClick={() => {
                    setLayout("manual");
                    updatePlacement(selectedImage.id, selectedPlacement || {});
                    setMessage("Place mode active. Drag this thumbnail onto the sheet or tune its row/column here.");
                  }}>
                    <Grid3X3 size={16} /> {selectedIsPlaced ? "Update Placement" : "Place Selected"}
                  </button>
                  <button className="primary wide secondary" onClick={removeSelectedFromCanvas} disabled={!selectedIsPlaced}>
                    <Trash2 size={16} /> Remove From Canvas
                  </button>
                  <button className="primary wide secondary" onClick={duplicateSelectedImage}>
                    <Plus size={16} /> Duplicate
                  </button>
                </div>
                <div className="placement-grid">
                  <NumberField label="Row" value={(selectedPlacement?.row || 0) + 1} min={1} max={sheet.rows} onChange={(value) => updatePlacement(selectedImage.id, { row: value - 1 })} />
                  <NumberField label="Column" value={(selectedPlacement?.col || 0) + 1} min={1} max={sheet.cols} onChange={(value) => updatePlacement(selectedImage.id, { col: value - 1 })} />
                  <NumberField label="Rows Tall" value={selectedPlacement?.rowSpan || 6} min={1} max={sheet.rows} onChange={(value) => updatePlacement(selectedImage.id, { rowSpan: value })} />
                  <NumberField label="Cols Wide" value={selectedPlacement?.colSpan || 6} min={1} max={sheet.cols} onChange={(value) => updatePlacement(selectedImage.id, { colSpan: value })} />
                </div>
                <div className="placement-grid">
                  <NumberField label="Rotate" value={selectedImageEdit.rotate} min={-180} max={180} onChange={(value) => updateImageEdit(selectedImage.id, { rotate: value })} />
                  <NumberField label="Skew X" value={selectedImageEdit.skewX} min={-45} max={45} onChange={(value) => updateImageEdit(selectedImage.id, { skewX: value })} />
                  <NumberField label="Scale X %" value={selectedImageEdit.scaleX} min={10} max={300} onChange={(value) => updateImageEdit(selectedImage.id, { scaleX: value })} />
                  <NumberField label="Scale Y %" value={selectedImageEdit.scaleY} min={10} max={300} onChange={(value) => updateImageEdit(selectedImage.id, { scaleY: value })} />
                  <NumberField label="Offset X %" value={selectedImageEdit.offsetX} min={-100} max={100} onChange={(value) => updateImageEdit(selectedImage.id, { offsetX: value })} />
                  <NumberField label="Offset Y %" value={selectedImageEdit.offsetY} min={-100} max={100} onChange={(value) => updateImageEdit(selectedImage.id, { offsetY: value })} />
                </div>
              </>
            ) : (
              <div className="empty-selected">No image selected</div>
            )}
          </div>
          <div className="export-stack">
            <button className="primary wide" onClick={() => exportCanvas("art")}>
              <Download size={16} /> Print PNG
            </button>
            <button className="primary wide secondary" onClick={() => exportCanvas("proof")}>
              <Download size={16} /> Proof PNG + Guides
            </button>
            <button className="primary wide secondary" onClick={exportSpec}>
              <Download size={16} /> Studio Handoff JSON
            </button>
            <button className="primary wide" onClick={exportPdf}>
              <Download size={16} /> PDF Print Package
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

function PinGate({ pinValue, pinError, isConfigured, onChange, onSubmit }) {
  return (
    <main className="pin-shell">
      <form className="pin-panel" onSubmit={onSubmit}>
        <div className="brand pin-brand">
          <div className="brand-mark">BP</div>
          <div>
            <h1>Blotter Plotter</h1>
            <p>Admin access</p>
          </div>
        </div>
        <label className="pin-field">
          <span>Six-digit PIN</span>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            value={pinValue}
            disabled={!isConfigured}
            onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 6))}
            autoFocus
          />
        </label>
        {pinError && <p className="pin-error">{pinError}</p>}
        {!isConfigured && (
          <p className="pin-help">Set VITE_ADMIN_PIN to a six-digit value before building this app.</p>
        )}
        <button className="primary wide" type="submit" disabled={!isConfigured || pinValue.length !== 6}>
          Unlock
        </button>
      </form>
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

function NumberField({ label, value, min, max, onChange }) {
  return (
    <label className="number-field">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(clamp(Number(event.target.value), min, max))}
      />
    </label>
  );
}

function RangeField({ label, value, min, max, onChange }) {
  return (
    <label className="range-field">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <strong>{value}</strong>
    </label>
  );
}

function GridPreview({ source, settings }) {
  const crop = getGridCrop(source.image, settings);
  const sample = getSampleCell(settings);
  const x = crop.x + sample.col * (crop.cellW + crop.gutterX);
  const y = crop.y + sample.row * (crop.cellH + crop.gutterY);
  const style = {
    "--source-ratio": `${source.width} / ${source.height}`,
    "--crop-x": `${(crop.x / source.width) * 100}%`,
    "--crop-y": `${(crop.y / source.height) * 100}%`,
    "--crop-w": `${(crop.w / source.width) * 100}%`,
    "--crop-h": `${(crop.h / source.height) * 100}%`,
    "--sample-x": `${(x / source.width) * 100}%`,
    "--sample-y": `${(y / source.height) * 100}%`,
    "--sample-w": `${(crop.cellW / source.width) * 100}%`,
    "--sample-h": `${(crop.cellH / source.height) * 100}%`
  };
  return (
    <div className="grid-preview" style={style}>
      <img src={source.src} alt={source.name} />
      <span className="crop-box" />
      <span className="sample-box" />
    </div>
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

function buildCells(images, layout, rows, cols, seed, placements = {}) {
  const count = rows * cols;
  if (!images.length) return Array.from({ length: count }, () => ({ image: null }));
  if (layout === "manual") {
    const cells = Array.from({ length: count }, (_, index) => ({
      image: null,
      row: Math.floor(index / cols),
      col: index % cols
    }));
    images.forEach((image, imageIndex) => {
      if (!placements[image.id]) return;
      const placement = getPlacementForImage(image, imageIndex, { rows, cols }, placements);
      for (let row = placement.row; row < placement.row + placement.rowSpan; row++) {
        for (let col = placement.col; col < placement.col + placement.colSpan; col++) {
          if (row >= 0 && row < rows && col >= 0 && col < cols) cells[row * cols + col].image = image;
        }
      }
    });
    return cells;
  }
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

function getPlacementForImage(image, index, sheet, placements = {}) {
  const saved = placements[image.id] || {};
  const defaultSpan = Math.max(3, Math.round(Math.min(sheet.rows, sheet.cols) / 5));
  const colStep = Math.max(1, Math.floor((sheet.cols - defaultSpan) / 3));
  const rowStep = Math.max(1, Math.floor((sheet.rows - defaultSpan) / 3));
  const col = (index % 4) * colStep;
  const row = Math.floor(index / 4) * rowStep;
  const safeRow = clamp(saved.row ?? row, 0, Math.max(0, sheet.rows - 1));
  const safeCol = clamp(saved.col ?? col, 0, Math.max(0, sheet.cols - 1));
  return {
    row: safeRow,
    col: safeCol,
    rowSpan: clamp(saved.rowSpan ?? defaultSpan, 1, sheet.rows - safeRow),
    colSpan: clamp(saved.colSpan ?? defaultSpan, 1, sheet.cols - safeCol)
  };
}

function getImageEdit(imageId, edits = {}) {
  return {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    sharpness: 0,
    opacity: 100,
    scaleX: 100,
    scaleY: 100,
    rotate: 0,
    skewX: 0,
    skewY: 0,
    offsetX: 0,
    offsetY: 0,
    ...(edits[imageId] || {})
  };
}

function drawSheet(canvas, options) {
  if (!canvas) return;
  const { cells, sheet, dpi, crop, showPerf, showNumbers, showBleed, posterImage, layout, perfOnly, sourceImages = [], placements = {}, imageEdits = {}, fillEmptyCells = true } = options;
  const width = Math.round(sheet.w * dpi);
  const height = Math.round(sheet.h * dpi);
  const printX = sheet.marginX * dpi;
  const printY = sheet.marginTop * dpi;
  const printW = sheet.printW * dpi;
  const printH = sheet.printH * dpi;
  const tabW = printW / sheet.cols;
  const tabH = printH / sheet.rows;
  const ctx = canvas.getContext("2d");
  canvas.width = width;
  canvas.height = height;
  ctx.fillStyle = "#eee5d0";
  ctx.fillRect(0, 0, width, height);
  drawPaperTexture(ctx, width, height, dpi);

  if (perfOnly) {
    ctx.fillStyle = "#f7f1df";
    ctx.fillRect(0, 0, width, height);
  } else if (layout === "poster" && posterImage?.image) {
    drawImageFitEdited(ctx, posterImage, printX, printY, printW, printH, "cover", getImageEdit(posterImage.id, imageEdits));
  } else if (layout === "manual") {
    sourceImages.forEach((image, index) => {
      if (!image?.image || !placements[image.id]) return;
      const placement = getPlacementForImage(image, index, sheet, placements);
      const x = printX + placement.col * tabW;
      const y = printY + placement.row * tabH;
      const w = placement.colSpan * tabW;
      const h = placement.rowSpan * tabH;
      drawImageFitEdited(ctx, image, x, y, w, h, crop, getImageEdit(image.id, imageEdits));
    });
  } else {
    cells.forEach((cell, index) => {
      const x = printX + (index % sheet.cols) * tabW;
      const y = printY + Math.floor(index / sheet.cols) * tabH;
      if (cell.image?.image) {
        drawImageFitEdited(ctx, cell.image, x, y, tabW, tabH, crop, getImageEdit(cell.image.id, imageEdits));
      } else if (fillEmptyCells) {
        ctx.fillStyle = STYLE_SEEDS[index % STYLE_SEEDS.length][index % 4];
        ctx.fillRect(x, y, tabW, tabH);
      }
    });
  }

  if (showBleed) {
    ctx.strokeStyle = "rgba(239, 229, 205, 0.95)";
    ctx.lineWidth = Math.max(6, dpi * 0.025);
    ctx.strokeRect(printX + ctx.lineWidth / 2, printY + ctx.lineWidth / 2, printW - ctx.lineWidth, printH - ctx.lineWidth);
  }

  if (showPerf) drawPerforation(ctx, printX, printY, printW, printH, sheet.cols, sheet.rows, dpi);
  if (showNumbers) drawNumbers(ctx, printX, printY, printW, printH, sheet.cols, sheet.rows, dpi);
}

function makeSheetCanvas(options) {
  const canvas = document.createElement("canvas");
  drawSheet(canvas, options);
  return canvas;
}

function drawImageFitEdited(ctx, imageRecord, x, y, w, h, mode, edit = {}) {
  const safeEdit = { ...getImageEdit(imageRecord.id, { [imageRecord.id]: edit }) };
  const needsRasterEdit = safeEdit.sharpness > 0;
  let raster = imageRecord.image;
  if (needsRasterEdit) {
    raster = document.createElement("canvas");
    raster.width = Math.max(1, Math.round(w));
    raster.height = Math.max(1, Math.round(h));
    const rasterCtx = raster.getContext("2d", { willReadFrequently: true });
    rasterCtx.filter = [
      `brightness(${clamp(safeEdit.brightness, 0, 250)}%)`,
      `contrast(${clamp(safeEdit.contrast, 0, 250)}%)`,
      `saturate(${clamp(safeEdit.saturation, 0, 250)}%)`
    ].join(" ");
    drawImageFit(rasterCtx, imageRecord.image, 0, 0, raster.width, raster.height, mode);
    applySharpenAmount(rasterCtx, raster.width, raster.height, safeEdit.sharpness);
  }
  ctx.save();
  ctx.globalAlpha = clamp(safeEdit.opacity, 0, 100) / 100;
  ctx.filter = needsRasterEdit ? "none" : [
    `brightness(${clamp(safeEdit.brightness, 0, 250)}%)`,
    `contrast(${clamp(safeEdit.contrast, 0, 250)}%)`,
    `saturate(${clamp(safeEdit.saturation, 0, 250)}%)`
  ].join(" ");
  ctx.translate(x + w / 2, y + h / 2);
  ctx.translate((safeEdit.offsetX / 100) * w, (safeEdit.offsetY / 100) * h);
  ctx.rotate((safeEdit.rotate * Math.PI) / 180);
  ctx.transform(1, Math.tan((safeEdit.skewY * Math.PI) / 180), Math.tan((safeEdit.skewX * Math.PI) / 180), 1, 0, 0);
  ctx.scale(clamp(safeEdit.scaleX, 10, 400) / 100, clamp(safeEdit.scaleY, 10, 400) / 100);
  if (needsRasterEdit) {
    ctx.drawImage(raster, -w / 2, -h / 2, w, h);
  } else {
    drawImageFit(ctx, raster, -w / 2, -h / 2, w, h, mode);
  }
  ctx.restore();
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

function drawPerforation(ctx, x, y, width, height, cols, rows, dpi) {
  const tabW = width / cols;
  const tabH = height / rows;
  ctx.save();
  ctx.strokeStyle = "rgba(18, 20, 21, 0.68)";
  ctx.lineWidth = Math.max(1, dpi / 300);
  ctx.setLineDash([Math.max(2, dpi * 0.012), Math.max(3, dpi * 0.014)]);
  for (let col = 0; col <= cols; col++) {
    const lineX = x + col * tabW;
    ctx.beginPath();
    ctx.moveTo(lineX, y);
    ctx.lineTo(lineX, y + height);
    ctx.stroke();
  }
  for (let row = 0; row <= rows; row++) {
    const lineY = y + row * tabH;
    ctx.beginPath();
    ctx.moveTo(x, lineY);
    ctx.lineTo(x + width, lineY);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNumbers(ctx, x, y, width, height, cols, rows, dpi) {
  const tabW = width / cols;
  const tabH = height / rows;
  ctx.save();
  ctx.fillStyle = "rgba(10, 12, 13, 0.55)";
  ctx.font = `${Math.max(5, dpi * 0.026)}px ui-monospace, monospace`;
  for (let index = 0; index < cols * rows; index++) {
    const labelX = x + (index % cols) * tabW + tabW * 0.12;
    const labelY = y + Math.floor(index / cols) * tabH + tabH * 0.3;
    ctx.fillText(String(index + 1), labelX, labelY);
  }
  ctx.restore();
}

function drawPaperTexture(ctx, width, height, dpi) {
  const dots = Math.floor(Math.max(width, height) * 0.12);
  for (let i = 0; i < dots; i++) {
    const alpha = 0.018 + (i % 5) * 0.006;
    ctx.fillStyle = `rgba(40, 34, 25, ${alpha})`;
    ctx.fillRect(Math.random() * width, Math.random() * height, Math.max(1, dpi / 220), Math.max(1, dpi / 220));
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

function isolateRepeatedImage(image, settings) {
  const output = document.createElement("canvas");
  const size = settings.outputPixels;
  output.width = size;
  output.height = size;
  const ctx = output.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = settings.background || "#f7f1df";
  ctx.fillRect(0, 0, size, size);

  if (settings.sampleMode === "average") {
    averageGridCells(ctx, image, settings, size);
  } else {
    const crop = getGridCrop(image, settings);
    const sample = getSampleCell(settings);
    const sx = crop.x + sample.col * (crop.cellW + crop.gutterX);
    const sy = crop.y + sample.row * (crop.cellH + crop.gutterY);
    drawImageFitFromSource(ctx, image, sx, sy, crop.cellW, crop.cellH, 0, 0, size, size, "cover");
  }

  if (settings.autoLevels || settings.sharpen) {
    const imageData = ctx.getImageData(0, 0, size, size);
    if (settings.autoLevels) applyAutoLevels(imageData.data);
    if (settings.sharpen) applyLightSharpen(imageData, size, size);
    ctx.putImageData(imageData, 0, 0);
  }

  return output;
}

function averageGridCells(ctx, image, settings, size) {
  const crop = getGridCrop(image, settings);
  const temp = document.createElement("canvas");
  temp.width = size;
  temp.height = size;
  const tempCtx = temp.getContext("2d", { willReadFrequently: true });
  const pixelCount = size * size * 4;
  const sums = new Float32Array(pixelCount);
  const maxSamples = 64;
  const totalCells = settings.rows * settings.cols;
  const step = Math.max(1, Math.floor(totalCells / maxSamples));
  let samples = 0;

  for (let index = 0; index < totalCells; index += step) {
    const row = Math.floor(index / settings.cols);
    const col = index % settings.cols;
    const sx = crop.x + col * (crop.cellW + crop.gutterX);
    const sy = crop.y + row * (crop.cellH + crop.gutterY);
    tempCtx.clearRect(0, 0, size, size);
    drawImageFitFromSource(tempCtx, image, sx, sy, crop.cellW, crop.cellH, 0, 0, size, size, "cover");
    const data = tempCtx.getImageData(0, 0, size, size).data;
    for (let i = 0; i < pixelCount; i++) sums[i] += data[i];
    samples += 1;
  }

  const averaged = ctx.createImageData(size, size);
  for (let i = 0; i < pixelCount; i += 4) {
    averaged.data[i] = sums[i] / samples;
    averaged.data[i + 1] = sums[i + 1] / samples;
    averaged.data[i + 2] = sums[i + 2] / samples;
    averaged.data[i + 3] = 255;
  }
  ctx.putImageData(averaged, 0, 0);
}

function getGridCrop(image, settings) {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  const marginX = width * (settings.marginX / 100);
  const marginY = height * (settings.marginY / 100);
  const availableW = Math.max(1, width - marginX * 2);
  const availableH = Math.max(1, height - marginY * 2);
  const gutterX = availableW * (settings.gutterX / 100);
  const gutterY = availableH * (settings.gutterY / 100);
  const cellW = Math.max(1, (availableW - gutterX * (settings.cols - 1)) / settings.cols);
  const cellH = Math.max(1, (availableH - gutterY * (settings.rows - 1)) / settings.rows);
  return {
    x: marginX,
    y: marginY,
    w: availableW,
    h: availableH,
    gutterX,
    gutterY,
    cellW,
    cellH
  };
}

function getSampleCell(settings) {
  if (settings.sampleMode === "first") return { row: 0, col: 0 };
  return {
    row: Math.floor((settings.rows - 1) / 2),
    col: Math.floor((settings.cols - 1) / 2)
  };
}

function drawImageFitFromSource(ctx, image, sx, sy, sw, sh, dx, dy, dw, dh, mode) {
  const sourceRatio = sw / sh;
  const targetRatio = dw / dh;
  let cropX = sx;
  let cropY = sy;
  let cropW = sw;
  let cropH = sh;
  let outX = dx;
  let outY = dy;
  let outW = dw;
  let outH = dh;

  if (mode === "cover") {
    if (sourceRatio > targetRatio) {
      cropW = sh * targetRatio;
      cropX = sx + (sw - cropW) / 2;
    } else {
      cropH = sw / targetRatio;
      cropY = sy + (sh - cropH) / 2;
    }
  } else if (sourceRatio > targetRatio) {
    outH = dw / sourceRatio;
    outY = dy + (dh - outH) / 2;
  } else {
    outW = dh * sourceRatio;
    outX = dx + (dw - outW) / 2;
  }

  ctx.drawImage(image, cropX, cropY, cropW, cropH, outX, outY, outW, outH);
}

function applyAutoLevels(data) {
  let low = 255;
  let high = 0;
  for (let i = 0; i < data.length; i += 4) {
    const luma = data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722;
    low = Math.min(low, luma);
    high = Math.max(high, luma);
  }
  const range = Math.max(1, high - low);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = clamp(((data[i] - low) / range) * 255, 0, 255);
    data[i + 1] = clamp(((data[i + 1] - low) / range) * 255, 0, 255);
    data[i + 2] = clamp(((data[i + 2] - low) / range) * 255, 0, 255);
  }
}

function applyLightSharpen(imageData, width, height) {
  const source = new Uint8ClampedArray(imageData.data);
  const kernel = [0, -0.35, 0, -0.35, 2.4, -0.35, 0, -0.35, 0];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const offset = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        let value = 0;
        let k = 0;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            value += source[((y + ky) * width + (x + kx)) * 4 + channel] * kernel[k];
            k += 1;
          }
        }
        imageData.data[offset + channel] = clamp(value, 0, 255);
      }
    }
  }
}

function applySharpenAmount(ctx, width, height, amount) {
  const strength = clamp(amount, 0, 100) / 100;
  if (strength <= 0) return;
  const imageData = ctx.getImageData(0, 0, width, height);
  const source = new Uint8ClampedArray(imageData.data);
  const side = strength * 0.62;
  const center = 1 + side * 4;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const offset = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const value =
          source[offset + channel] * center -
          source[offset - 4 + channel] * side -
          source[offset + 4 + channel] * side -
          source[offset - width * 4 + channel] * side -
          source[offset + width * 4 + channel] * side;
        imageData.data[offset + channel] = clamp(value, 0, 255);
      }
    }
  }
  ctx.putImageData(imageData, 0, 0);
}

function addPdfPage(doc, canvas, title, pageIndex) {
  if (pageIndex > 0) doc.addPage([8.5, 11], "portrait");
  doc.setFillColor("#f7f1df");
  doc.rect(0, 0, 8.5, 11, "F");
  doc.setTextColor("#111617");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`Blotter Plotter - ${title}`, 0.5, 0.45);
  const maxW = 7.5;
  const maxH = 9.2;
  const ratio = canvas.width / canvas.height;
  const drawW = ratio >= maxW / maxH ? maxW : maxH * ratio;
  const drawH = drawW / ratio;
  doc.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0.5 + (maxW - drawW) / 2, 0.75, drawW, drawH);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("Undosed art print. Perforation/proof guides are production references.", 0.5, Math.min(10.45, 0.95 + drawH));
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
    `Format: ${payload.sheet.name} (${payload.sheet.id})`,
    `Sheet: ${payload.sheet.w} x ${payload.sheet.h} in`,
    `Print area: ${payload.sheet.printW} x ${payload.sheet.printH} in`,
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

function looksLikeCardSheet(image) {
  const ratio = image.width / image.height;
  const largeEnough = image.width >= 900 && image.height >= 900;
  return largeEnough && ratio >= 0.45 && ratio <= 0.95;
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

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

function downloadCanvasPng(canvas, filename, dpi) {
  const pngDataUrl = canvas.toDataURL("image/png");
  const bytes = dataUrlToBytes(pngDataUrl);
  const withDpi = addPngDpi(bytes, dpi);
  const blob = new Blob([withDpi], { type: "image/png" });
  downloadBlob(blob, filename);
}

function dataUrlToBytes(dataUrl) {
  const binary = atob(dataUrl.split(",")[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function addPngDpi(bytes, dpi) {
  const ppm = Math.round(dpi / 0.0254);
  const chunkData = new Uint8Array(9);
  writeUint32(chunkData, 0, ppm);
  writeUint32(chunkData, 4, ppm);
  chunkData[8] = 1;
  const chunk = makePngChunk("pHYs", chunkData);
  const signature = bytes.slice(0, 8);
  let offset = 8;
  while (offset < bytes.length) {
    const length = readUint32(bytes, offset);
    const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
    if (type === "pHYs") {
      const before = bytes.slice(0, offset);
      const after = bytes.slice(offset + 12 + length);
      return concatBytes([before, chunk, after]);
    }
    if (type === "IDAT") {
      const before = bytes.slice(0, offset);
      const after = bytes.slice(offset);
      return concatBytes([before, chunk, after]);
    }
    offset += 12 + length;
  }
  return concatBytes([signature, chunk, bytes.slice(8)]);
}

function makePngChunk(type, data) {
  const typeBytes = new TextEncoder().encode(type);
  const chunk = new Uint8Array(12 + data.length);
  writeUint32(chunk, 0, data.length);
  chunk.set(typeBytes, 4);
  chunk.set(data, 8);
  writeUint32(chunk, 8 + data.length, crc32(chunk.slice(4, 8 + data.length)));
  return chunk;
}

function readUint32(bytes, offset) {
  return ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0;
}

function writeUint32(bytes, offset, value) {
  bytes[offset] = (value >>> 24) & 255;
  bytes[offset + 1] = (value >>> 16) & 255;
  bytes[offset + 2] = (value >>> 8) & 255;
  bytes[offset + 3] = value & 255;
}

function concatBytes(parts) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(total);
  let offset = 0;
  parts.forEach((part) => {
    output.set(part, offset);
    offset += part.length;
  });
  return output;
}

function crc32(bytes) {
  let crc = -1;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ -1) >>> 0;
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
