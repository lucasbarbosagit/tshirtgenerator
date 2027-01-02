import { useCallback, useEffect, useRef, useState } from "react";
import { getMockup } from "../mockups";
import { randomSeed, showMainArt } from "../presets";
import { type GeneratorState, type StyleId } from "../types";
import { createDesign } from "./createOptions";
import { Icon, type IconName } from "../Icon";
import { MIXED_STYLES } from "./homeStyles";
import { createBrief } from "./parsePrompt";
import { makeGarment, type Garment } from "./garment";
import { ShirtReel, type Row } from "./ShirtReel";
import {
  getFacts,
  shuffle,
  toggleLock,
  type LockId,
  type Locks,
} from "./shuffle";

/** Camisetas de cada lado do centro. */
const SIDE = 3;
/** Quantas camisetas a fila anda ao embaralhar. */
const STRIDE = 3;
const SPARES = 4;
/** Espera antes de desenhar mais, em ms. */
const REST_TIME = 500;

/** Da um fundo a quem chegou, diferente do das vizinhas. */
function paint(items: Garment[]) {
  const painted = [...items];
  painted.forEach((garment, i) => {
    if (garment.color) return;
    const taken = [painted[i - 1]?.color, painted[i + 1]?.color];
    const near = [...taken, painted[i - 2]?.color, painted[i + 2]?.color];
    const color =
      garment.colors.find((option) => !near.includes(option)) ??
      garment.colors.find((option) => !taken.includes(option)) ??
      garment.colors[0];
    painted[i] = { ...garment, color };
  });
  return painted;
}

/** Sem estilo escolhido, os vizinhos mostram a variedade toda. */
function createExtras(chosen: StyleId | null) {
  let turn = randomSeed();
  return (around: GeneratorState[]) => {
    const style = chosen ?? MIXED_STYLES[turn++ % MIXED_STYLES.length];
    const titles = new Set(around.map((state) => getFacts(state).title));
    const create = () => createDesign(createBrief(style), randomSeed(), randomSeed());
    let state = create();
    // Ha estilo com poucas frases: se nao achar outra, a repetida serve.
    for (let i = 0; i < 12 && titles.has(getFacts(state).title); i++) state = create();
    return state;
  };
}

interface ShirtStageProps {
  style: StyleId | null;
  state: GeneratorState;
  previous: GeneratorState | undefined;
  /** As que ja sairam, para nao repetir. */
  seen: GeneratorState[];
  locks: Locks;
  onLocksChange: (locks: Locks) => void;
  onShow: (state: GeneratorState) => void;
  onBack: () => void;
  /** `color` e a do fundo, para o editor abrir igual. */
  onEdit: () => void;
  onStartBlank: () => void;
  onFindAlike: () => void;
}

/** Topo da home: as camisetas, os cadeados e o botao que embaralha. */
export function ShirtStage({
  style,
  state,
  previous,
  seen,
  locks,
  onLocksChange,
  onShow,
  onBack,
  onEdit,
  onStartBlank,
  onFindAlike,
}: ShirtStageProps) {
  const [row, setRow] = useState<Row | null>(null);
  const [note, setNote] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const stageRef = useRef<HTMLElement>(null);
  const first = useRef(state);
  const [nextExtra] = useState(() => createExtras(style));
  /** Camisetas prontas fora da tela, para as pontas nunca ficarem vazias. */
  const spares = useRef<Garment[]>([]);
  const rowRef = useRef<Row | null>(null);
  /** Muda quando o preparo em andamento deve parar. */
  const fillTurn = useRef(0);
  const fillTimer = useRef(0);
  const isMoving = useRef(false);
  /** Embaralhar no meio da corrida vale para quando ela terminar. */
  const wantsDraw = useRef(false);

  const show = useCallback((next: Row) => {
    const painted = { ...next, items: paint(next.items) };
    rowRef.current = painted;
    setRow(painted);
  }, []);

  /** Completa as pontas da fila com as que ja estao prontas. */
  const pad = useCallback((current: Row): Row => {
    const items = [...current.items];
    let { at, from } = current;
    while (spares.current.length > 0) {
      const left = Math.min(at, from);
      const right = items.length - 1 - Math.max(at, from);
      if (left >= SIDE && right >= SIDE) break;
      const garment = spares.current.shift();
      if (!garment) break;
      if (right <= left) {
        items.push(garment);
      } else {
        items.unshift(garment);
        at++;
        from++;
      }
    }
    return { items, at, from };
  }, []);

  const stopFilling = useCallback(() => {
    fillTurn.current++;
    window.clearTimeout(fillTimer.current);
  }, []);

  /** Com a fila parada, desenha o que falta: uma camiseta de cada vez. */
  const fill = useCallback(async () => {
    const turn = ++fillTurn.current;
    while (turn === fillTurn.current) {
      const isFull = (rowRef.current?.items.length ?? 0) > SIDE * 2;
      if (isFull && spares.current.length >= SPARES) return;
      const around = [...(rowRef.current?.items ?? []), ...spares.current].map(
        (garment) => garment.state,
      );
      const garment = await makeGarment(nextExtra(around), async () => {
        while (isMoving.current) {
          await new Promise((resolve) => window.setTimeout(resolve, 100));
        }
      });
      spares.current.push(garment);
      if (!isFull && turn === fillTurn.current && rowRef.current) {
        show(pad(rowRef.current));
      }
    }
  }, [nextExtra, pad, show]);

  useEffect(() => {
    let isCurrent = true;
    const start = async () => {
      const center = await makeGarment(first.current);
      if (!isCurrent) return;
      show({ items: [center], at: 0, from: 0 });
      await fill();
    };
    start().catch(() => {
      if (isCurrent) setNote("Não deu para montar esta arte. Embaralhe de novo.");
    });
    return () => {
      isCurrent = false;
      stopFilling();
    };
  }, [fill, show, stopFilling]);

  const settle = useCallback(() => {
    const current = rowRef.current;
    isMoving.current = false;
    if (!current) return;
    const start = Math.max(0, current.at - SIDE);
    const end = current.at + SIDE + 1;
    const at = current.at - start;
    // A fila da a volta: quem sai por uma ponta volta depois pela outra.
    spares.current = [
      ...spares.current,
      ...current.items.slice(0, start),
      ...current.items.slice(end),
    ]
      .slice(-SPARES)
      .map((garment) => ({ ...garment, color: "" }));
    show({
      items: current.items.slice(start, end),
      at,
      from: at,
    });
    setIsBusy(false);
    // Desenhar trava alguns quadros: da tempo de passar para outra.
    fillTimer.current = window.setTimeout(() => {
      fill().catch(() => undefined);
    }, REST_TIME);
  }, [fill, show]);

  /** `build` monta a fila nova; a fila anda ate a camiseta escolhida. */
  const run = async (build: (current: Row) => Promise<Row> | Row, commit: () => void) => {
    if (!rowRef.current || isBusy) return;
    stopFilling();
    setNote("");
    setIsBusy(true);
    try {
      const next = pad(await build(rowRef.current));
      isMoving.current = true;
      show(next);
      commit();
    } catch {
      setIsBusy(false);
      setNote("Não deu para montar esta arte. Embaralhe de novo.");
    }
  };

  /** A nova entra no meio das outras, algumas camisetas adiante. */
  const draw = () => {
    if (isBusy || !row) {
      wantsDraw.current = true;
      return;
    }
    const next = shuffle(state, { ...locks, style: locks.style || style !== null }, seen);
    if (!next) {
      setNote("Com esses cadeados só existe esta. Solte um para continuar.");
      return;
    }
    void run(
      async ({ items, at }) => {
        const garment = await makeGarment(next);
        const place = Math.min(at + STRIDE, items.length);
        return { items: items.toSpliced(place, 0, garment), at: place, from: at };
      },
      () => onShow(next),
    );
  };

  const goBack = () => {
    if (!previous) return;
    void run(async ({ items, at }) => {
      const garment = await makeGarment(previous);
      const place = Math.max(at - STRIDE + 1, 0);
      return { items: items.toSpliced(place, 0, garment), at: place, from: at + 1 };
    }, onBack);
  };

  const choose = (index: number) => {
    if (!row) return;
    if (index === row.at) {
      onEdit();
      return;
    }
    const chosen = row.items[index]?.state;
    if (!chosen) return;
    void run(
      ({ items, at }) => ({ items, at: index, from: at }),
      () => onShow(chosen),
    );
  };

  useEffect(() => {
    if (isBusy || !row || !wantsDraw.current) return;
    wantsDraw.current = false;
    draw();
  });

  const pass = (step: number) => {
    if (row) choose(row.at + step);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const { target } = event;
      // Em botao, link e campo, a tecla ja tem uso. Com a galeria na tela,
      // espaco continua rolando a pagina.
      if (target instanceof Element && target.closest("button, a, input")) return;
      const box = stageRef.current?.getBoundingClientRect();
      if (!box || box.bottom < window.innerHeight / 2) return;
      if (event.code === "Space") {
        event.preventDefault();
        draw();
      } else if (event.key === "ArrowLeft") {
        pass(-1);
      } else if (event.key === "ArrowRight") {
        pass(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const facts = getFacts(state);
  const cells: { id: LockId; icon: IconName; name: string; value: string }[] = [
    {
      id: "subject",
      icon: "image",
      name: facts.subject.name,
      value: facts.subject.label,
    },
    { id: "text", icon: "text", name: "Frase", value: facts.title },
    { id: "color", icon: "drop", name: "Cor", value: facts.paletteLabel },
  ];

  return (
    <section
      className="stage"
      aria-label="Embaralhador"
      ref={stageRef}
    >
      {row ? (
        <ShirtReel row={row} onChoose={choose} onSettled={settle} />
      ) : (
        // Guarda o lugar: sem isto, no celular os botoes subiriam para o topo.
        <div className="reel" data-loading aria-hidden="true">
          <span className="lane" />
          <img className="garment" src={getMockup(showMainArt(state)).hung} alt="" />
        </div>
      )}
      <button
        type="button"
        className="stage-pass prev glass"
        aria-label="Camiseta anterior"
        onClick={() => pass(-1)}
      >
        <Icon name="next" />
      </button>
      <button
        type="button"
        className="stage-pass next glass"
        aria-label="Próxima camiseta"
        onClick={() => pass(1)}
      >
        <Icon name="next" />
      </button>
      <p className="stage-note" role="status">
        {note}
      </p>
      <div className="stage-bar glass">
        <div className="stage-locks" role="group" aria-label="O que fica ao embaralhar">
          {cells.map(({ id, icon, name, value }) => (
            <button
              key={id}
              type="button"
              className="lock"
              aria-pressed={locks[id]}
              aria-label={`Travar ${name.toLowerCase()}: ${value}`}
              title={
                locks[id] ? "Clique para soltar" : "Trave para manter ao embaralhar"
              }
              onClick={() => {
                setNote("");
                onLocksChange(toggleLock(locks, id));
              }}
            >
              <span className="lock-name">
                <Icon name={icon} />
                {name}
                <Icon name={locks[id] ? "locked" : "unlocked"} />
              </span>
              <span className="lock-value" key={value}>
                {value}
              </span>
            </button>
          ))}
        </div>
        <button type="button" className="stage-draw" title="Espaço" onClick={draw}>
          <Icon name="shuffle" />
          Embaralhar
        </button>
        <button type="button" className="stage-edit" onClick={onEdit}>
          <Icon name="pencil" />
          Editar esta
        </button>
        <button type="button" className="stage-blank" onClick={onStartBlank}>
          <Icon name="plus" />
          Do zero
        </button>
      </div>
      <button
        type="button"
        className="stage-corner back glass"
        disabled={!previous}
        onClick={goBack}
      >
        <Icon name="undo" />
        Voltar
      </button>
      <button type="button" className="stage-corner alike glass" onClick={onFindAlike}>
        <Icon name="similar" />
        Ver parecidas
      </button>
    </section>
  );
}
