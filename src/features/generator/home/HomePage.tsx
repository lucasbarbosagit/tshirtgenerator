import { type Dispatch, type SetStateAction } from "react";
import { type GeneratorController } from "../useGeneratorState";
import { addToDeck, createSession, createWall, type HomeSession } from "./session";
import { ShirtStage } from "./ShirtStage";
import { StyleBar } from "./StyleBar";
import "./home.css";

interface HomePageProps {
  generator: GeneratorController;
  session: HomeSession;
  onSessionChange: Dispatch<SetStateAction<HomeSession>>;
  onOpenEditor: () => void;
  onOpenGallery: () => void;
  onStartBlank: () => void;
}

export function HomePage({
  generator,
  session,
  onSessionChange,
  onOpenEditor,
  onOpenGallery,
  onStartBlank,
}: HomePageProps) {
  const { deck, position, locks, style } = session;
  const current = deck[position];
  const change = (values: Partial<HomeSession>) =>
    onSessionChange((prev) => ({ ...prev, ...values }));

  return (
    <div className="home create">
      <StyleBar
        style={style}
        onChange={(next) =>
          onSessionChange((prev) => ({ ...createSession(next), id: prev.id }))
        }
      />
      <ShirtStage
        key={style}
        style={style}
        state={current}
        previous={deck[position - 1]}
        seen={deck}
        locks={locks}
        onLocksChange={(next) => change({ locks: next })}
        onShow={(state) => onSessionChange((prev) => addToDeck(prev, state))}
        onBack={() => change({ position: position - 1 })}
        onEdit={() => {
          generator.openDesign(current);
          onOpenEditor();
        }}
        onStartBlank={onStartBlank}
        onFindAlike={() => {
          change({ wall: createWall({ kind: "alike", like: current }), scroll: 0 });
          onOpenGallery();
        }}
      />
    </div>
  );
}
