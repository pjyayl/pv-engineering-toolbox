import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangleIcon, LinkPullIcon } from './Icons';

export const Field: React.FC<{
  label: string;
  unit?: string;
  help?: string;
  /** 关联控件的 id：让 <label> 真正绑定到输入框（提供可访问名称） */
  htmlFor?: string;
  children: React.ReactNode;
}> = ({ label, unit, help, htmlFor, children }) => (
  <div className="field">
    <label className="field-label" htmlFor={htmlFor}>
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
}> = ({ label, unit, help, value, onChange, step, min, max, rangeHint }) => {
  const id = useId();
  /**
   * 输入过程中的原始字符串。保留它才能输入负号、小数点等中间态：
   * `parseFloat('-')` 是 NaN，直接回写会把输入框清空，负值就永远输不进去。
   */
  const [draft, setDraft] = useState<string | null>(null);
  const lastEmitted = useRef<number | null>(null);

  // 外部改写（重置、预设、联动拉取）时丢弃草稿；由本组件 onChange 引发的值变化则保留草稿
  useEffect(() => {
    if (draft === null) return;
    if (lastEmitted.current !== null && lastEmitted.current === value) return;
    setDraft(null);
  }, [value, draft]);

  const display = draft ?? (Number.isFinite(value) ? String(value) : '');

  return (
    <Field label={label} help={help} unit={unit} htmlFor={id}>
      <div className={`field-input-wrap ${unit ? 'has-unit' : ''}`}>
        <input
          id={id}
          type="number"
          className="field-input"
          value={display}
          step={step ?? 'any'}
          min={min}
          max={max}
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            if (raw.trim() === '') return; // 空输入不落 NaN，保留上一次有效值
            const parsed = Number(raw);
            if (!Number.isFinite(parsed)) return; // "-" / "." 等中间态：只更新草稿
            lastEmitted.current = parsed;
            onChange(parsed);
          }}
          onBlur={() => setDraft(null)}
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
};

export const SelectField: React.FC<{
  label: string;
  help?: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}> = ({ label, help, value, onChange, options }) => {
  const id = useId();
  return (
    <Field label={label} help={help} htmlFor={id}>
      <select id={id} className="field-input field-select" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
};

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
