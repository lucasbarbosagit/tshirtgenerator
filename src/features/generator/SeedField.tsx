import { useState } from "react";

const formatSeed = (seed: number) => String(seed).padStart(5, "0");

interface SeedFieldProps {
  seed: number;
  isDisabled: boolean;
  onCommit: (seed: number) => void;
}

export function SeedField({ seed, isDisabled, onCommit }: SeedFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft && Number(draft) !== seed) onCommit(Number(draft));
    setDraft(null);
  };

  return (
    <input
      type="text"
      className="seed-input"
      inputMode="numeric"
      disabled={isDisabled}
      aria-label="Seed"
      title="Digite uma seed e aperte Enter"
      value={draft ?? formatSeed(seed)}
      onFocus={(event) => event.target.select()}
      onChange={(event) =>
        setDraft(event.target.value.replace(/\D/g, "").slice(0, 5))
      }
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit();
        if (event.key === "Escape") setDraft(null);
      }}
    />
  );
}
