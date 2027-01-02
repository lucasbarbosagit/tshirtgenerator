import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 5;
const STEP = 1.2;

interface View {
  zoom: number;
  x: number;
  y: number;
}

/** O que a vista inicial mostra, em fracoes da foto. */
interface Focus {
  centerY: number;
  width: number;
  height: number;
  /** Pixels que os paineis abertos cobrem de cada lado. */
  left: number;
  right: number;
  /** E os que as barras cobrem em cima e embaixo. */
  bars: number;
}

interface Size {
  w: number;
  h: number;
}

const PHOTO_RATIO = 956 / 1088;

const clamp = (value: number, limit: number) =>
  Math.max(-limit, Math.min(limit, value));

/** A camiseta nunca some da tela: sobra pelo menos um pedaco dela. */
function keepInside({ zoom, x, y }: View, { w, h }: Size): View {
  return {
    zoom,
    x: clamp(x, (Math.max(w, h * PHOTO_RATIO) * zoom) / 2),
    y: clamp(y, (h * zoom) / 2),
  };
}

function fitView(focus: Focus, size: Size): View {
  if (size.h === 0) return { zoom: 1, x: 0, y: 0 };
  const room = size.w - focus.left - focus.right;
  const zoom = Math.max(
    MIN_ZOOM,
    Math.min(
      2,
      (size.h - focus.bars * 2) / (focus.height * size.h),
      (room * 0.94) / (focus.width * size.h * PHOTO_RATIO),
    ),
  );
  // No meio da tela; so sai dali se um painel fosse tampar alguma parte.
  const half = (focus.width * size.h * PHOTO_RATIO * zoom) / 2 + 12;
  const middle = size.w / 2;
  const x =
    half * 2 > room
      ? (focus.left - focus.right) / 2
      : Math.max(focus.left + half, Math.min(size.w - focus.right - half, middle)) -
        middle;
  return keepInside({ zoom, x, y: (0.5 - focus.centerY) * size.h * zoom }, size);
}

function zoomBy(view: View, factor: number, size: Size): View {
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, view.zoom * factor));
  const ratio = zoom / view.zoom;
  return keepInside({ zoom, x: view.x * ratio, y: view.y * ratio }, size);
}

export function useZoomPan(focus: Focus) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const panRef = useRef<{ x: number; y: number } | null>(null);
  const [size, setSize] = useState<Size>({ w: 0, h: 0 });
  /** null: a vista inicial, ate a pessoa mexer no zoom. */
  const [manual, setManual] = useState<View | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const fitted = fitView(focus, size);
  const view = manual ? keepInside(manual, size) : fitted;

  const zoomRef = useRef<(factor: number) => void>(() => undefined);
  useEffect(() => {
    zoomRef.current = (factor) =>
      setManual((prev) => zoomBy(prev ?? fitted, factor, size));
  });

  // O React registra onWheel como passivo; aqui e preciso preventDefault.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => {
      // Escondida atras do Look ou do 3D, a medida anterior continua valendo.
      if (canvas.clientHeight > 0) {
        setSize({ w: canvas.clientWidth, h: canvas.clientHeight });
      }
    });
    observer.observe(canvas);
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomRef.current(Math.exp(-clamp(event.deltaY, 100) * 0.0018));
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      observer.disconnect();
      canvas.removeEventListener("wheel", onWheel);
    };
  }, []);

  const endPan = () => {
    panRef.current = null;
    setIsPanning(false);
  };

  return {
    canvasRef,
    view,
    isPanning,
    zoomIn: () => setManual(zoomBy(view, STEP, size)),
    zoomOut: () => setManual(zoomBy(view, 1 / STEP, size)),
    resetZoom: () => setManual(null),
    panHandlers: {
      onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        panRef.current = {
          x: event.clientX - view.x,
          y: event.clientY - view.y,
        };
      },
      onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => {
        const start = panRef.current;
        if (!start) return;
        const next = { x: event.clientX - start.x, y: event.clientY - start.y };
        // Um clique com a mao tremida nao tira a estampa do lugar.
        if (!isPanning && Math.hypot(next.x - view.x, next.y - view.y) < 4) return;
        setIsPanning(true);
        setManual(keepInside({ zoom: view.zoom, ...next }, size));
      },
      onPointerUp: endPan,
      onPointerCancel: endPan,
    },
  };
}
