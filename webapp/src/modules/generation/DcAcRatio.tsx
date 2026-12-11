import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, PullValueButton } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';
import { useSharedValues } from '../../state/sharedValues';

const DEFAULTS = {
  dcKwp: 1000,
  acKw: 800,
  peakSunHours: 1350,
  peakRatio: 1.0,
  tempDeratePct: 10,
  systemEff: 0.82,
};

const COPY = {
  zh: {
    title: '容配比与超配削峰损失',
    description:
      '按晴空正弦出力模型估算直流侧超配比（DC/AC）引起的逆变器削峰损失，给出限功率前后的年发电量、交流侧等效满发小时，以及削峰损失控制在 2% / 3% / 5% 以内所允许的最大超配比。',
    note: '模型假设日内出力为晴空正弦分布（单峰、无云），并按组件高温降额与逆变器效率折算峰值出力。实际辐照含云后出力更"平"，削峰损失通常略低于本估算；沙尘、遮挡严重的站点误差更大。超配最优值还需结合组件与逆变器价差、电价综合判断，本计算只给物理损失。',
    groupDc: '直流侧',
    groupAc: '交流侧',
    groupLocal: '当地条件',
    dcKwp: '组件装机容量（DC）',
    acKw: '逆变器额定容量（AC）',
    pullDc: '从「场地布置容量估算」获取装机',
    peakSunHours: '年等效峰值日照小时',
    peakSunHoursHelp: '年水平面总辐照 ÷ 1000，如 1350 kWh/m² → 1350 h',
    peakRatio: '峰值辐照出力比',
    peakRatioHelp: '当地最强辐照与 1000 W/m² 的比值，一般 0.95～1.10',
    tempDeratePct: '峰值出力综合折减',
    tempDerateHelp: '组件高温降额 + 线损 + 逆变器效率等，晴热地区 8%～14%',
    ratio: '容配比 DC/AC',
    ratioHint: '行业常见 1.10～1.40',
    k: '峰值出力与 AC 之比',
    kHelp: 'k ≥ 1 表示逆变器永不限功率',
    clipLoss: '削峰损失',
    energyDc: '未限功率年发电量（含系统效率）',
    energyAc: '限功率后年发电量',
    systemEff: '系统综合效率（PR 口径）',
    systemEffHelp: '与「年发电量估算」的 PR 同口径；未限功率电量 = 装机 × 峰值小时 × PR，避免与其它模块口径打架',
    acHours: '交流侧等效满发小时',
    maxRatio2: '损失 ≤2% 的最大容配比',
    maxRatio3: '损失 ≤3% 的最大容配比',
    maxRatio5: '损失 ≤5% 的最大容配比',
    lossAt: '该容配比下的削峰损失',
    okMsg: (l: string, e: string) => `当前削峰损失 ${l}%，限功率后年发电量 ${e} kWh。`,
    noClipMsg: '峰值出力低于逆变器额定，逆变器不会限功率（相当于 AC 配置偏大，可考虑降低 AC 容量以节省投资）。',
    overMsg: '容配比偏高，削峰损失明显，建议核算组件与逆变器价差后再决定是否降低超配。',
    bigMsg: 'AC 容量大于 DC 峰值出力，属于"欠配"，逆变器长期不能满载，一般不作推荐。',
    kpiRatio: '容配比',
    kpiLoss: '削峰损失',
    kpiHours: 'AC 满发小时',
    energyUnit: 'kWh/年',
  },
  en: {
    title: 'DC/AC Ratio & Clipping Loss',
    description:
      'Estimates inverter clipping loss from DC oversizing using a clear-sky sinusoidal generation model, giving annual energy before/after clipping, AC-side equivalent full-load hours, and the maximum DC/AC ratio that keeps clipping loss within 2% / 3% / 5%.',
    note: 'Assumes a single-peak clear-sky sinusoidal daily profile, with module temperature derating and inverter efficiency folded into the peak output. With cloud cover the real profile is flatter and clipping loss is usually somewhat lower; dusty or heavily shaded sites deviate more. The economic optimum also depends on module/inverter price ratio and tariffs — this tool gives physical loss only.',
    groupDc: 'DC side',
    groupAc: 'AC side',
    groupLocal: 'Site conditions',
    dcKwp: 'Array DC capacity',
    acKw: 'Inverter rated AC capacity',
    pullDc: 'Pull array capacity from Site Layout Capacity',
    peakSunHours: 'Annual peak sun hours',
    peakSunHoursHelp: 'Annual global horizontal irradiation ÷ 1000, e.g. 1350 kWh/m² → 1350 h',
    peakRatio: 'Peak irradiance output ratio',
    peakRatioHelp: 'Local peak irradiance over 1000 W/m², typically 0.95–1.10',
    tempDeratePct: 'Peak output derating',
    tempDerateHelp: 'Module temperature derating + wiring + inverter efficiency, 8%–14% in hot climates',
    ratio: 'DC/AC ratio',
    ratioHint: 'Industry typical 1.10–1.40',
    k: 'Peak output over AC rating',
    kHelp: 'k ≥ 1 means the inverter never clips',
    clipLoss: 'Clipping loss',
    energyDc: 'Annual energy before clipping (incl. system eff.)',
    energyAc: 'Annual energy after clipping',
    systemEff: 'System efficiency (PR basis)',
    systemEffHelp: 'Same basis as PR in Annual Generation; pre-clip energy = capacity × peak hours × PR',
    acHours: 'AC equivalent full-load hours',
    maxRatio2: 'Max ratio for ≤2% loss',
    maxRatio3: 'Max ratio for ≤3% loss',
    maxRatio5: 'Max ratio for ≤5% loss',
    lossAt: 'Clipping loss at this ratio',
    okMsg: (l: string, e: string) => `Clipping loss ${l}%; annual energy after clipping ${e} kWh.`,
    noClipMsg: 'Peak output is below the inverter rating — no clipping (AC may be oversized; consider reducing AC capacity to save cost).',
    overMsg: 'High DC/AC ratio with noticeable clipping — weigh module vs inverter price before reducing oversizing.',
    bigMsg: 'AC capacity exceeds DC peak output (undersized DC ratio); the inverter never runs full — generally not recommended.',
    kpiRatio: 'DC/AC',
    kpiLoss: 'Clip loss',
    kpiHours: 'AC full hours',
    energyUnit: 'kWh/yr',
  },
};

/**
 * 削峰损失解析解：出力为半波正弦 P(t)=P_pk·sin(πt/T) 时，
 * 令 k=AC/P_pk，超出 AC 的能量占比 L(k) = √(1−k²) − k·(π/2 − asin k)
 */
function clipLoss(k: number): number {
  if (!(k > 0)) return 1;
  if (k >= 1) return 0;
  return Math.sqrt(1 - k * k) - k * (Math.PI / 2 - Math.asin(k));
}

/** 给定允许损失，反解 k（二分，L 随 k 单调递减） */
function kForLoss(target: number): number {
  let lo = 0.001;
  let hi = 0.9999;
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    if (clipLoss(mid) > target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export default function DcAcRatio() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('dc-ac-ratio', DEFAULTS);
  const { dcKwp, acKw, peakSunHours, peakRatio, tempDeratePct, systemEff } = state;
  const { values } = useSharedValues();

  const result = useMemo(() => {
    const valid =
      Number.isFinite(dcKwp) &&
      dcKwp > 0 &&
      Number.isFinite(acKw) &&
      acKw > 0 &&
      Number.isFinite(peakSunHours) &&
      peakSunHours > 0 &&
      Number.isFinite(peakRatio) &&
      peakRatio > 0 &&
      Number.isFinite(tempDeratePct) &&
      tempDeratePct >= 0 &&
      tempDeratePct < 60 &&
      Number.isFinite(systemEff) &&
      systemEff > 0 &&
      systemEff <= 1;
    if (!valid) return { valid: false as const };

    const peakFactor = peakRatio * (1 - tempDeratePct / 100);
    const pPeak = dcKwp * peakFactor;
    const k = acKw / pPeak;
    const loss = k >= 1 ? 0 : clipLoss(k);
    const ratio = dcKwp / acKw;
    const eDc = dcKwp * peakSunHours * systemEff;
    const eAc = eDc * (1 - loss);
    const acHours = eAc / acKw;

    const maxRatioFor = (target: number) => {
      const kt = kForLoss(target);
      return peakFactor > 0 ? 1 / (kt * peakFactor) : 0;
    };

    return {
      valid: true as const,
      peakFactor,
      pPeak,
      k,
      loss,
      ratio,
      eDc,
      eAc,
      acHours,
      maxRatio2: maxRatioFor(0.02),
      maxRatio3: maxRatioFor(0.03),
      maxRatio5: maxRatioFor(0.05),
    };
  }, [dcKwp, acKw, peakSunHours, peakRatio, tempDeratePct, systemEff]);

  const lossTone: 'default' | 'good' | 'warn' | 'bad' = !result.valid
    ? 'default'
    : result.loss <= 0.02
      ? 'good'
      : result.loss <= 0.05
        ? 'warn'
        : 'bad';

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        { label: copy.kpiRatio, value: result.ratio.toFixed(2), unit: '×', tone: result.ratio <= 1.4 ? 'good' : 'warn' },
        { label: copy.kpiLoss, value: (result.loss * 100).toFixed(2), unit: '%', tone: lossTone },
        { label: copy.kpiHours, value: result.acHours.toFixed(0), unit: 'h' },
      ]
    : undefined;

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupDc}</div>
            <NumberField
              label={copy.dcKwp}
              unit="kWp"
              value={dcKwp}
              onChange={(v) => setField('dcKwp', v)}
              step={10}
              min={0.1}
            />
            <PullValueButton
              label={copy.pullDc}
              value={values.plantCapacityKw}
              onPull={(v) => setField('dcKwp', v)}
              formatValue={(v) => v.toFixed(0)}
            />
            <div className="calc-group-label">{copy.groupAc}</div>
            <NumberField label={copy.acKw} unit="kW" value={acKw} onChange={(v) => setField('acKw', v)} step={5} min={0.1} />
            <div className="calc-group-label">{copy.groupLocal}</div>
            <NumberField
              label={copy.peakSunHours}
              unit="h"
              help={copy.peakSunHoursHelp}
              value={peakSunHours}
              onChange={(v) => setField('peakSunHours', v)}
              step={10}
              min={100}
              rangeHint={{ min: 800, max: 2200, message: copy.peakSunHoursHelp }}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.peakRatio}
                help={copy.peakRatioHelp}
                value={peakRatio}
                onChange={(v) => setField('peakRatio', v)}
                step={0.01}
                min={0.5}
                rangeHint={{ min: 0.9, max: 1.15, message: copy.peakRatioHelp }}
              />
              <NumberField
                label={copy.tempDeratePct}
                unit="%"
                help={copy.tempDerateHelp}
                value={tempDeratePct}
                onChange={(v) => setField('tempDeratePct', v)}
                step={0.5}
                min={0}
                max={50}
              />
            </div>
            <NumberField
              label={copy.systemEff}
              help={copy.systemEffHelp}
              value={systemEff}
              onChange={(v) => setField('systemEff', v)}
              step={0.01}
              min={0.5}
              max={1}
            />
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.ratio} value="—" />
              <ResultMessage tone="bad">{copy.ratioHint}</ResultMessage>
            </>
          ) : (
            <>
              <ResultRow label={copy.ratio} value={result.ratio.toFixed(2)} unit="×" />
              <ResultRow label={copy.k} value={result.k.toFixed(2)} />
              <ResultRow label={copy.clipLoss} value={(result.loss * 100).toFixed(2)} unit="%" tone={lossTone} />
              <ResultRow label={copy.energyDc} value={Math.round(result.eDc).toLocaleString()} unit={copy.energyUnit} />
              <ResultRow label={copy.energyAc} value={Math.round(result.eAc).toLocaleString()} unit={copy.energyUnit} tone="good" />
              <ResultRow label={copy.acHours} value={result.acHours.toFixed(0)} unit="h" />
              <ResultRow label={copy.maxRatio2} value={result.maxRatio2.toFixed(2)} unit="×" />
              <ResultRow label={copy.maxRatio3} value={result.maxRatio3.toFixed(2)} unit="×" />
              <ResultRow label={copy.maxRatio5} value={result.maxRatio5.toFixed(2)} unit="×" />
              <ResultMessage tone="good">{copy.okMsg((result.loss * 100).toFixed(2), Math.round(result.eAc).toLocaleString())}</ResultMessage>
              {result.loss === 0 ? <ResultMessage tone="warn">{copy.noClipMsg}</ResultMessage> : null}
              {result.loss > 0.05 ? <ResultMessage tone="bad">{copy.overMsg}</ResultMessage> : null}
              {result.ratio < 1 ? <ResultMessage tone="warn">{copy.bigMsg}</ResultMessage> : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}
