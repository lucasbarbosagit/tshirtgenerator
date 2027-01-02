import { type CSSProperties, type ReactNode } from "react";
import { STYLES } from "../styles";
import { type StyleId } from "../types";
import { GALLERY_STYLES, STYLE_MARKS } from "./homeStyles";
import { Icon, type IconName } from "../Icon";

interface ChipProps {
  label: string;
  icon: IconName;
  color: string;
  isOn: boolean;
  onClick: () => void;
}

export function Chip({ label, icon, color, isOn, onClick }: ChipProps) {
  const style: CSSProperties & Record<"--mark", string> = { "--mark": color };
  return (
    <button type="button" className="chip" style={style} aria-pressed={isOn} onClick={onClick}>
      <Icon name={icon} />
      {label}
    </button>
  );
}

interface StyleBarProps {
  /** null mistura todos; undefined e quando a tela mostra outra coisa. */
  style: StyleId | null | undefined;
  onChange: (style: StyleId | null) => void;
  /** O que mais entra na mesma barra. */
  children?: ReactNode;
}

export function StyleBar({ style, onChange, children }: StyleBarProps) {
  return (
    <div className="chips glass" role="group" aria-label="Estilo">
      <Chip
        label="Tudo"
        icon="all"
        color="#fff"
        isOn={style === null}
        onClick={() => onChange(null)}
      />
      {GALLERY_STYLES.map((id) => (
        <Chip
          key={id}
          label={STYLES[id].label}
          icon={STYLE_MARKS[id]?.icon ?? "all"}
          color={STYLE_MARKS[id]?.color ?? "#fff"}
          isOn={style === id}
          onClick={() => onChange(id)}
        />
      ))}
      {children}
    </div>
  );
}
