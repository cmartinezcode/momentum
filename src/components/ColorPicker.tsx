import { Check } from 'lucide-react';

interface ColorPickerProps {
  colors: readonly string[];
  value: string;
  onChange: (color: string) => void;
  labels: Record<string, string>;
}

export default function ColorPicker({ colors, value, onChange, labels }: ColorPickerProps) {
  return (
    <div className="swatches" role="group" aria-label="Color">
      {colors.map((color) => (
        <button
          key={color}
          type="button"
          className={`swatch color-${color} ${value === color ? 'is-active' : ''}`}
          aria-label={labels[color] ?? color}
          aria-pressed={value === color}
          onClick={() => onChange(color)}
        >
          {value === color && <Check size={15} strokeWidth={3} />}
        </button>
      ))}
    </div>
  );
}
