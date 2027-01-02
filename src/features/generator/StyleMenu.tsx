import { type CSSProperties } from "react";
import { GALLERY_STYLES, STYLE_MARKS } from "./home/homeStyles";
import { Icon } from "./Icon";
import { STYLES } from "./styles";
import { type StyleId } from "./types";

const MENU: readonly StyleId[] = [...GALLERY_STYLES, "blank"];

interface StyleMenuProps {
  value: StyleId;
  onChange: (style: StyleId) => void;
}

/** Os mesmos estilos da home, com os mesmos icones. */
export function StyleMenu({ value, onChange }: StyleMenuProps) {
  // Arte salva em um estilo pausado: ele aparece para dar para sair dele.
  const styles = MENU.includes(value) ? MENU : [...MENU, value];
  return (
    <div className="style-menu" role="group" aria-label="Estilo">
      {styles.map((id) => {
        const mark = STYLE_MARKS[id] ?? { icon: "plus", color: "#fff" };
        const style: CSSProperties & Record<"--mark", string> = { "--mark": mark.color };
        return (
          <button
            key={id}
            type="button"
            style={style}
            aria-pressed={id === value}
            onClick={() => {
              if (id !== value) onChange(id);
            }}
          >
            <Icon name={mark.icon} />
            {STYLES[id].label}
          </button>
        );
      })}
    </div>
  );
}
