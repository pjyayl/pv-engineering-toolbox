import React from 'react';
import { AlertTriangleIcon, LinkPullIcon } from './Icons';

export const Field: React.FC<{
  label: string;
  unit?: string;
  help?: string;
  children: React.ReactNode;
}> = ({ label, unit, help, children }) => (
  <div className="field">
    <label className="field-label">
      <span>{label}</span>
      {unit ? <span className="field-label-unit">{unit}</span> : null}
    </label>
    {children}
    {help ? <div className="field-help">{help}</div> : null}
  </div>
);

/** 软性合理范围提示：值在范围外时显示一条琥珀色警示文案，但不阻止用户输入或计算 */
export interface RangeHint {
  min?: number;
  max?: number;
  message: string;
}

function isOutOfRange(value: number, hint?: RangeHint): boolean {
  if (!hint || !Number.isFinite(value)) return false;
  if (hint.min !== undefined && value < hint.min) return true;
  if (hint.max !== undefined && value > hint.max) return true;
  return false;
}

export const NumberField: React.FC<{
  label: string;
  unit?: string;
  help?: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  /** 超出常见工程取值范围时的友好提示（琥珀色警示，不阻断输入），例如功率因数、体型系数等经验取值区间 */
  rangeHint?: RangeHint;
}> = ({ label, unit, help, value, onChange, step, min, max, rangeHint }) => (
  <Field label={label} help={help}>
    <div className={`field-input-wrap ${unit ? 'has-unit' : ''}`}>
      <input
        type="number"
        className="field-input"
        value={Number.isFinite(value) ? value : ''}
        step={step ?? 'any'}
        min={min}
        max={max}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      {unit ? <span className="field-unit-tag">{unit}</span> : null}
    </div>
    {isOutOfRange(value, rangeHint) ? (
      <div className="field-warning" role="status">
        <AlertTriangleIcon size={13} className="field-warning-icon" />
        <span>{rangeHint!.message}</span>
      </div>
    ) : null}
  </Field>
);

export const SelectField: React.FC<{
  label: string;
  help?: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}> = ({ label, help, value, onChange, options }) => (
  <Field label={label} help={help}>
    <select className="field-input field-select" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </Field>
);

/**
 * "从 XX 计算器获取"按钮：当共享数值存在时渲染，点击把该数值写入当前字段。
 * 配合 state/sharedValues.ts 的 useSharedValues() 使用，用于计算器之间的参数联动。
 */
export const PullValueButton: React.FC<{
  label: string;
  value: number | null | undefined;
  onPull: (v: number) => void;
  formatValue?: (v: number) => string;
}> = ({ label, value, onPull, formatValue }) => {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  const display = formatValue ? formatValue(value) : value.toFixed(1);
  return (
    <button type="button" className="pull-value-btn" onClick={() => onPull(value)}>
      <LinkPullIcon size={12} />
      <span>{label}</span>
      <span className="pull-value-badge">{display}</span>
    </button>
  );
};
