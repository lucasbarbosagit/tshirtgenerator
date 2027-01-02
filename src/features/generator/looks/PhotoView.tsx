import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "../exporters";

interface PhotoViewProps {
  width: number;
  height: number;
  /** O que a foto mostra, para leitores de tela. */
  label: string;
  fileName: string;
  /** Monta a foto; precisa ser estavel, porque cada mudanca refaz tudo. */
  draw: () => Promise<CanvasImageSource>;
  note?: string;
  onMessage: (message: string) => void;
}

/** Foto montada com a arte, com o botao de salvar. */
export function PhotoView({
  width,
  height,
  label,
  fileName,
  draw,
  note,
  onMessage,
}: PhotoViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    // Espera a pessoa parar de mexer antes de refazer a foto.
    const timer = window.setTimeout(() => {
      draw()
        .then((result) => {
          const canvas = canvasRef.current;
          if (!isCurrent || !canvas) return;
          canvas.getContext("2d")?.drawImage(result, 0, 0);
          setIsReady(true);
        })
        .catch((error: unknown) => {
          console.warn("Foto indisponivel", error);
          if (isCurrent) onMessage("Não foi possível montar essa foto");
        });
    }, 120);
    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [draw, onMessage]);

  const save = () => {
    canvasRef.current?.toBlob(
      (blob) => {
        if (!blob) {
          onMessage("Não foi possível salvar a foto");
          return;
        }
        downloadBlob(blob, fileName);
        onMessage("Foto salva");
      },
      "image/jpeg",
      0.92,
    );
  };

  return (
    <div className="look-view">
      <canvas
        ref={canvasRef}
        className="look-photo"
        width={width}
        height={height}
        role="img"
        aria-label={label}
      />
      {!isReady && <p className="shirt-3d-status">Vestindo a camiseta...</p>}
      <div className="look-bar">
        <button type="button" className="btn" disabled={!isReady} onClick={save}>
          Salvar foto
        </button>
      </div>
      {note && <p className="hint">{note}</p>}
    </div>
  );
}
