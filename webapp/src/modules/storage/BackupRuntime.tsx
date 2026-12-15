import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const DEFAULTS = {
  mode: 'forward' as string,
  capacityKwh: 1000,
  loadKw: 400,
  dodPct: 90,
  dischargeEff: 94,
  reservePct: 5,
  targetHours: 1.5,
};

const COPY = {
  zh: {
    title: '储能后备供电时长',
    description:
      '正算给定容量能撑多久、反算目标时长需要多大容量，并在末端保留 SOC 安全裕度。用于重要负荷 UPS 级后备与微电网黑启动备用容量校核。',
    note: '可用比例 = 最大放电深度 DoD − 额外保留裕度（即满充 100% 起，在 DoD 基础上额外留出黑启动/防过放缓冲）；后备时长 = 可用能量 × 放电效率 / 负载功率。负载为恒定值口径，实际负荷曲线需逐时积分。',
    mode: '计算方向',
    modeForward: '正算：容量 → 时长',
    modeInverse: '反算：目标时长 → 容量',
    groupBatt: '电池参数',
    groupLoad: '负载与目标',
    capacity: '额定容量',
    loadKw: '后备负载功率',
    dod: '最大放电深度（DoD）',
    dischargeEff: '放电效率',
    reserve: '额外保留裕度 SOC',
    targetHours: '目标后备时长',
    usable: '可用能量',
    runtime: '后备时长',
    requiredCapacity: '所需额定容量',
    requiredUsable: '所需可用能量',
    okMsg: (h: string) => `后备时长约 ${h} 小时（含末端保留裕度），满足重要负荷的连续供电要求。`,
    shortMsg: (h: string, t: string) => `后备时长仅 ${h} 小时，不足目标 ${t} 小时，请增大容量或减小后备负载。`,
    invalidMsg: '请输入有效值：容量 ≥ 0、负载 > 0、DoD 0～100%、效率 0～100%、保留裕度 0～50%、目标时长 > 0，且保留裕度 < DoD。',
    kpiRuntime: '后备时长',
    kpiUsable: '可用能量',
    kpiCapacity: '所需容量',
  },
  en: {
    title: 'Storage Backup Runtime',
    description:
      'Forward: runtime from capacity; inverse: capacity from target runtime — with an end-of-discharge SOC reserve. For UPS-grade backup of critical loads and microgrid black-start reserve checks.',
    note: 'Usable fraction = DoD − extra reserve margin (extra black-start / over-discharge buffer beyond DoD floor); runtime = usable energy × discharge efficiency / load. Constant-load basis — integrate hourly profiles for real load curves.',
    mode: 'Direction',
    modeForward: 'Forward: capacity → runtime',
    modeInverse: 'Inverse: target runtime → capacity',
    groupBatt: 'Battery parameters',
    groupLoad: 'Load & target',
    capacity: 'Rated capacity',
    loadKw: 'Backup load power',
    dod: 'Max depth of discharge (DoD)',
    dischargeEff: 'Discharge efficiency',
    reserve: 'Extra end-of-discharge reserve SOC',
    targetHours: 'Target backup duration',
    usable: 'Usable energy',
    runtime: 'Backup runtime',
    requiredCapacity: 'Required rated capacity',
    requiredUsable: 'Required usable energy',
    okMsg: (h: string) => `Backup runtime ≈${h} h (incl. end reserve) — critical loads stay supplied.`,
    shortMsg: (h: string, t: string) => `Runtime is only ${h} h vs the ${t} h target — increase capacity or shed backup load.`,
    invalidMsg: 'Enter valid values: capacity ≥ 0, load > 0, DoD 0–100%, efficiency 0–100%, reserve 0–50% (< DoD), target > 0.',
    kpiRuntime: 'Runtime',
    kpiUsable: 'Usable Energy',
    kpiCapacity: 'Required Capacity',
  },
};

export interface BackupRuntimeParams {
  mode: string;
  capacityKwh: number;
  loadKw: number;
  dodPct: number;
  dischargeEff: number;
  reservePct: number;
  targetHours: number;
}

/** 后备时长正反算（纯函数） */
export function computeBackupRuntime(p: BackupRuntimeParams) {
  const { mode, capacityKwh, loadKw, dodPct, dischargeEff, reservePct, targetHours } = p;
  const valid =
    Number.isFinite(loadKw) && loadKw > 0 &&
    Number.isFinite(capacityKwh) && capacityKwh >= 0 &&
    Number.isFinite(dodPct) && dodPct > 0 && dodPct <= 100 &&
    Number.isFinite(dischargeEff) && dischargeEff > 0 && dischargeEff <= 100 &&
    Number.isFinite(reservePct) && reservePct >= 0 && reservePct <= 50 &&
    Number.isFinite(targetHours) && targetHours > 0 &&
    dodPct > reservePct;
  if (!valid) return null;

  const etaD = dischargeEff / 100;
  const usableFrac = (dodPct - reservePct) / 100;
  const usable = capacityKwh * usableFrac;
  const runtime = loadKw > 0 ? (usable * etaD) / loadKw : 0;
  const requiredUsable = (targetHours * loadKw) / etaD;
  const requiredCapacity = usableFrac > 0 ? requiredUsable / usableFrac : Infinity;

  return {
    usableFrac,
    usable,
    runtime,
    requiredUsable,
    requiredCapacity,
    meetsTarget: mode === 'forward' ? runtime >= targetHours : capacityKwh >= requiredCapacity,
  };
}

export default function BackupRuntime() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('backup-runtime', DEFAULTS);
  const { mode, capacityKwh, loadKw, dodPct, dischargeEff, reservePct, targetHours } = state;

  const result = useMemo(
    () => computeBackupRuntime({ mode, capacityKwh, loadKw, dodPct, dischargeEff, reservePct, targetHours }),
    [mode, capacityKwh, loadKw, dodPct, dischargeEff, reservePct, targetHours],
  );

  const isForward = mode === 'forward';
  const kpis: CalcKpiItem[] = result
    ? isForward
      ? [
          { label: copy.kpiRuntime, value: result.runtime.toFixed(2), unit: 'h', tone: result.runtime >= targetHours ? 'good' : 'bad' },
          { label: copy.kpiUsable, value: result.usable.toFixed(0), unit: 'kWh' },
          { label: copy.kpiCapacity, value: Math.round(result.requiredCapacity).toLocaleString(), unit: 'kWh' },
        ]
      : [
          { label: copy.kpiCapacity, value: Math.round(result.requiredCapacity).toLocaleString(), unit: 'kWh', tone: 'good' },
          { label: copy.kpiUsable, value: result.requiredUsable.toFixed(0), unit: 'kWh' },
          { label: copy.kpiRuntime, value: targetHours.toFixed(2), unit: 'h' },
        ]
    : [{ label: copy.kpiRuntime, value: '—', unit: 'h', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <SelectField
              label={copy.mode}
              value={mode}
              onChange={(v) => setField('mode', v)}
              options={[
                { value: 'forward', label: copy.modeForward },
                { value: 'inverse', label: copy.modeInverse },
              ]}
            />
            <div className="calc-group-label">{copy.groupBatt}</div>
            <NumberField label={copy.capacity} unit="kWh" value={capacityKwh} onChange={(v) => setField('capacityKwh', v)} step={50} min={0} />
            <div className="calc-row-2col">
              <NumberField label={copy.dod} unit="%" value={dodPct} onChange={(v) => setField('dodPct', v)} step={1} min={10} max={100} />
              <NumberField label={copy.dischargeEff} unit="%" value={dischargeEff} onChange={(v) => setField('dischargeEff', v)} step={1} min={50} max={100} />
            </div>
            <NumberField label={copy.reserve} unit="%" value={reservePct} onChange={(v) => setField('reservePct', v)} step={1} min={0} max={50} />
            <div className="calc-group-label">{copy.groupLoad}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.loadKw} unit="kW" value={loadKw} onChange={(v) => setField('loadKw', v)} step={10} min={1} />
              <NumberField label={copy.targetHours} unit="h" value={targetHours} onChange={(v) => setField('targetHours', v)} step={0.5} min={0.25} max={48} />
            </div>
          </>
        }
        results={
          result ? (
            isForward ? (
              <>
                <ResultRow label={copy.usable} value={result.usable.toFixed(0)} unit="kWh" />
                <ResultRow label={copy.runtime} value={result.runtime.toFixed(2)} unit="h" tone={result.runtime >= targetHours ? 'good' : 'bad'} />
                <ResultRow label={copy.requiredCapacity} value={Math.round(result.requiredCapacity).toLocaleString()} unit="kWh" />
                {result.runtime >= targetHours ? (
                  <ResultMessage tone="good">{copy.okMsg(result.runtime.toFixed(2))}</ResultMessage>
                ) : (
                  <ResultMessage tone="bad">{copy.shortMsg(result.runtime.toFixed(2), targetHours.toFixed(2))}</ResultMessage>
                )}
              </>
            ) : (
              <>
                <ResultRow label={copy.requiredUsable} value={result.requiredUsable.toFixed(0)} unit="kWh" />
                <ResultRow label={copy.requiredCapacity} value={Math.round(result.requiredCapacity).toLocaleString()} unit="kWh" tone="good" />
                <ResultRow label={copy.runtime} value={targetHours.toFixed(2)} unit="h" />
                <ResultMessage tone="good">{copy.okMsg(targetHours.toFixed(2))}</ResultMessage>
              </>
            )
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}
