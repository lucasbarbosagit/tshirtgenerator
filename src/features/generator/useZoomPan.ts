import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

const ZOOM_STEPS = [0.5, 0.6, 0.75, 0.9, 1, 1.2, 1.5, 1.75, 2, 2.5, 3, 4];

interface View {
  zoom: number;
  x: number;
  y: number;
}

const INITIAL_VIEW: View = { zoom: 1, x: 0, y: 0 };

function stepView(view: View, direction: 1 | -1): View {
  const index = ZOOM_STEPS.indexOf(view.zoom) + direction;
  const zoom = ZOOM_STEPS[Math.max(0, Math.min(ZOOM_STEPS.length - 1, index))];
  if (zoom <= 1) return { zoom, x: 0, y: 0 };
  const ratio = zoom / view.zoom;
  return { zoom, x: view.x * ratio, y: view.y * ratio };
}

export function useZoomPan() {
  const canvasRef = useRef<HTMLDivElement>(null);
  const panRef = useRef<{ x: number; y: number } | null>(null);
  const [view, setView] = useState(INITIAL_VIEW);
  const [isPanning, setIsPanning] = useState(false);

  // O React registra onWheel como passivo; aqui e preciso preventDefault.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let travelled = 0;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      travelled += event.deltaY;
      if (Math.abs(travelled) < 40) return;
      const direction = travelled < 0 ? 1 : -1;
      travelled = 0;
      setView((prev) => stepView(prev, direction));
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, []);

  const endPan = () => {
    panRef.current = null;
    setIsPanning(false);
  };

  return {
    canvasRef,
    view,
    isPanning,
    zoomIn: () => setView((prev) => stepView(prev, 1)),
    zoomOut: () => setView((prev) => stepView(prev, -1)),
    resetZoom: () => setView(INITIAL_VIEW),
    panHandlers: {
      onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => {
        if (view.zoom <= 1 || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        panRef.current = {
          x: event.clientX - view.x,
          y: event.clientY - view.y,
        };
        setIsPanning(true);
      },
      onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => {
        const start = panRef.current;
        if (!start) return;
        const x = event.clientX - start.x;
        const y = event.clientY - start.y;
        setView((prev) => ({ ...prev, x, y }));
      },
      onPointerUp: endPan,
      onPointerCancel: endPan,
    },
  };
}
