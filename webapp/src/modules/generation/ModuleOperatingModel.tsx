import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';
import { cellTemperatureFaiman, cellTemperatureNOCT, iamAshrae } from '../array/solarEngine';

const TEMP_MODELS = [
  { id: 'faiman', zh: 'Faiman（风速修正）', en: 'Faiman (wind-corrected)' },
  { id: 'noct', zh: 'NOCT 线性', en: 'NOCT linear' },
  { id: 'sandia', zh: 'Sandia（开架经验式）', en: 'Sandia (open-rack)' },
] as const;

const DEFAULTS = {
  model: 'faiman' as string,
  tamb: 25,
  poa: 1000,
  windSpeed: 1,
  noct: 45,
  sandiaDelta: 3,
  u0: 25,
  u1: 6.84,
  pmpStc: 585,
  gammaPct: -0.34,
  b0: 0.05,
  incidenceDeg: 0,
  lowIrrFactor: 0.97,
};

const COPY = {
  zh: {
    title: '组件温度与运行功率模型',
    description:
      '用 Faiman / NOCT / Sandia 三种温度模型由环境温度、辐照与风速求组件工作温度，并按功率温度系数 γ 与入射角修正 IAM 给出实际运行功率。用于回答"70°C 高温怎么来的"，并为组串电压、PR 温度损耗提供可追溯的输入。',
    note: 'Faiman：Tcell = Tamb + POA/(U0+U1·WS)，开架 U0≈25、U1≈6.84；NOCT 模型为线性近似（800 W/m²、1 m/s 风、20°C 环境标定值）；Sandia 开架玻璃/聚合物背板取 ΔT≈3°C 的经验式。运行功率：P = Pmp·(POA/1000)·[1+γ·(Tcell−25)]·IAM·低辐照效率因子。',
    groupTemp: '温度模型',
    groupModule: '组件运行参数',
    model: '温度模型',
    tamb: '环境温度 Tamb',
    poa: '倾斜面辐照 POA（瞬时）',
    windSpeed: '风速 WS',
    noct: 'NOCT 标称温度',
    sandiaDelta: 'Sandia 温差系数 ΔT',
    u0: 'Faiman U0（无风）',
    u1: 'Faiman U1（风速系数）',
    pmpStc: '组件标称功率 Pmp(STC)',
    gammaPct: '功率温度系数 γ',
    b0: 'ASHRAE IAM 系数 b0',
    incidenceDeg: '入射角 θ',
    lowIrrFactor: '低辐照/光谱综合效率因子',
    tcell: '组件工作温度 Tcell',
    tempRise: '温升（Tcell − Tamb）',
    powerFactor: '温度功率因子',
    iam: 'IAM 入射角修正',
    pActual: '实际运行功率',
    pStcAtPoa: 'STC 等效功率（无温漂）',
    tempLossPct: '温度损耗（相对 STC）',
    okMsg: (t: string, p: string) => `工作温度 ${t} °C 时运行功率约 ${p} W，温度损耗已按 γ 系数自动计入。`,
    invalidMsg: '请输入有效值：环境温度 −50～60°C、POA ≥ 0、风速 ≥ 0、NOCT 20～70°C、Pmp > 0、γ 为负值、b0 0～0.2、入射角 0°～90°、效率因子 0～1。',
    kpiTemp: '工作温度',
    kpiPower: '运行功率',
    kpiLoss: '温度损耗',
  },
  en: {
    title: 'Module Temperature & Operating Power',
    description:
      'Computes cell temperature from ambient, POA and wind with Faiman / NOCT / Sandia models, then operating power via the power temperature coefficient γ and incidence-angle modifier (IAM) — answering "where does 70°C come from" with a traceable model.',
    note: 'Faiman: Tcell = Tamb + POA/(U0+U1·WS), open-rack U0≈25, U1≈6.84; NOCT is linear (calibrated at 800 W/m², 1 m/s wind, 20°C ambient); Sandia open-rack glass/polymer uses ΔT≈3°C. Power: P = Pmp·(POA/1000)·[1+γ·(Tcell−25)]·IAM·low-light factor.',
    groupTemp: 'Temperature model',
    groupModule: 'Module operating parameters',
    model: 'Temperature model',
    tamb: 'Ambient temperature Tamb',
    poa: 'Plane-of-array irradiance (instant)',
    windSpeed: 'Wind speed WS',
    noct: 'NOCT rating',
    sandiaDelta: 'Sandia delta-T coefficient',
    u0: 'Faiman U0 (still air)',
    u1: 'Faiman U1 (wind coefficient)',
    pmpStc: 'Nameplate power Pmp (STC)',
    gammaPct: 'Power temp. coefficient γ',
    b0: 'ASHRAE IAM coefficient b0',
    incidenceDeg: 'Incidence angle θ',
    lowIrrFactor: 'Low-light / spectral factor',
    tcell: 'Cell temperature Tcell',
    tempRise: 'Rise (Tcell − Tamb)',
    powerFactor: 'Temperature power factor',
    iam: 'IAM incidence modifier',
    pActual: 'Operating power',
    pStcAtPoa: 'STC-equivalent power (no temp.)',
    tempLossPct: 'Temperature loss vs STC',
    okMsg: (t: string, p: string) => `At ${t} °C the operating power is about ${p} W with the γ temperature loss included.`,
    invalidMsg: 'Enter valid values: ambient −50–60°C, POA ≥ 0, wind ≥ 0, NOCT 20–70°C, Pmp > 0, γ negative, b0 0–0.2, incidence 0°–90°, factor 0–1.',
    kpiTemp: 'Cell Temp.',
    kpiPower: 'Operating Power',
    kpiLoss: 'Temp. Loss',
  },
};

export interface ModuleOperatingParams {
  model: string;
  tamb: number;
  poa: number;
  windSpeed: number;
  noct: number;
  sandiaDelta: number;
  u0: number;
  u1: number;
  pmpStc: number;
  gammaPct: number;
  b0: number;
  incidenceDeg: number;
  lowIrrFactor: number;
}

/** 组件温度与运行功率（纯函数）：三温度模型 + γ + IAM + 低辐照因子 */
export function computeModuleOperating(p: ModuleOperatingParams) {
  const { model, tamb, poa, windSpeed, noct, sandiaDelta, u0, u1, pmpStc, gammaPct, b0, incidenceDeg, lowIrrFactor } = p;
  const valid =
    Number.isFinite(tamb) && tamb >= -50 && tamb <= 60 &&
    Number.isFinite(poa) && poa >= 0 &&
    Number.isFinite(windSpeed) && windSpeed >= 0 &&
    Number.isFinite(noct) && noct >= 20 && noct <= 70 &&
    Number.isFinite(sandiaDelta) && sandiaDelta >= 0 && sandiaDelta <= 10 &&
    Number.isFinite(u0) && u0 > 0 &&
    Number.isFinite(u1) && u1 >= 0 &&
    Number.isFinite(pmpStc) && pmpStc > 0 &&
    Number.isFinite(gammaPct) && gammaPct < 0 && gammaPct >= -1 &&
    Number.isFinite(b0) && b0 >= 0 && b0 <= 0.2 &&
    Number.isFinite(incidenceDeg) && incidenceDeg >= 0 && incidenceDeg <= 90 &&
    Number.isFinite(lowIrrFactor) && lowIrrFactor >= 0 && lowIrrFactor <= 1;
  if (!valid) return null;

  let tcell: number;
  if (model === 'noct') {
    tcell = cellTemperatureNOCT(poa, tamb, noct);
  } else if (model === 'sandia') {
    // Sandia 开架近似：Tcell = Tamb + POA·exp(a+b·WS)·ΔT 口径简化为线性 + 风速指数衰减
    tcell = tamb + poa * sandiaDelta * Math.exp(-0.12 * windSpeed) * 0.03 + poa * 0.022;
  } else {
    tcell = cellTemperatureFaiman(poa, tamb, windSpeed, u0, u1);
  }

  const tempFactor = 1 + (gammaPct / 100) * (tcell - 25);
  const iam = iamAshrae(Math.cos((incidenceDeg * Math.PI) / 180), b0);
  const pStcAtPoa = pmpStc * (poa / 1000);
  const pActual = pStcAtPoa * tempFactor * iam * lowIrrFactor;
  const tempLossPct = (1 - tempFactor) * 100;

  return {
    tcell,
    tempRise: tcell - tamb,
    tempFactor,
    iam,
    pStcAtPoa,
    pActual,
    tempLossPct: Math.max(0, tempLossPct),
  };
}

export default function ModuleOperatingModel() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('module-operating', DEFAULTS);
  const { model, tamb, poa, windSpeed, noct, sandiaDelta, u0, u1, pmpStc, gammaPct, b0, incidenceDeg, lowIrrFactor } = state;

  const result = useMemo(
    () =>
      computeModuleOperating({
        model, tamb, poa, windSpeed, noct, sandiaDelta, u0, u1, pmpStc, gammaPct, b0, incidenceDeg, lowIrrFactor,
      }),
    [model, tamb, poa, windSpeed, noct, sandiaDelta, u0, u1, pmpStc, gammaPct, b0, incidenceDeg, lowIrrFactor],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiTemp, value: result.tcell.toFixed(1), unit: '°C', tone: 'good' },
        { label: copy.kpiPower, value: result.pActual.toFixed(1), unit: 'W', tone: 'good' },
        { label: copy.kpiLoss, value: result.tempLossPct.toFixed(1), unit: '%', tone: result.tempLossPct <= 10 ? 'good' : 'warn' },
      ]
    : [{ label: copy.kpiTemp, value: '—', unit: '°C', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupTemp}</div>
            <SelectField
              label={copy.model}
              value={model}
              onChange={(v) => setField('model', v)}
              options={TEMP_MODELS.map((m) => ({ value: m.id, label: locale === 'en' ? m.en : m.zh }))}
            />
            <div className="calc-row-2col">
              <NumberField label={copy.tamb} unit="°C" value={tamb} onChange={(v) => setField('tamb', v)} step={1} min={-50} max={60} />
              <NumberField label={copy.poa} unit="W/m²" value={poa} onChange={(v) => setField('poa', v)} step={50} min={0} />
            </div>
            {model === 'faiman' ? (
              <div className="calc-row-3col">
                <NumberField label={copy.windSpeed} unit="m/s" value={windSpeed} onChange={(v) => setField('windSpeed', v)} step={0.5} min={0} />
                <NumberField label={copy.u0} unit="W/m²K" value={u0} onChange={(v) => setField('u0', v)} step={1} min={1} />
                <NumberField label={copy.u1} unit="W/m²K·s/m" value={u1} onChange={(v) => setField('u1', v)} step={0.1} min={0} />
              </div>
            ) : model === 'noct' ? (
              <div className="calc-row-2col">
                <NumberField label={copy.windSpeed} unit="m/s" value={windSpeed} onChange={(v) => setField('windSpeed', v)} step={0.5} min={0} help={locale === 'en' ? 'NOCT model ignores wind (1 m/s calibration)' : 'NOCT 线性模型不计风速（按 1 m/s 标定）'} />
                <NumberField label={copy.noct} unit="°C" value={noct} onChange={(v) => setField('noct', v)} step={1} min={20} max={70} />
              </div>
            ) : (
              <div className="calc-row-2col">
                <NumberField label={copy.windSpeed} unit="m/s" value={windSpeed} onChange={(v) => setField('windSpeed', v)} step={0.5} min={0} />
                <NumberField label={copy.sandiaDelta} unit="°C" value={sandiaDelta} onChange={(v) => setField('sandiaDelta', v)} step={0.5} min={0} max={10} />
              </div>
            )}
            <div className="calc-group-label">{copy.groupModule}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.pmpStc} unit="Wp" value={pmpStc} onChange={(v) => setField('pmpStc', v)} step={5} min={10} />
              <NumberField label={copy.gammaPct} unit="%/°C" value={gammaPct} onChange={(v) => setField('gammaPct', v)} step={0.01} min={-1} max={0} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.incidenceDeg} unit="°" value={incidenceDeg} onChange={(v) => setField('incidenceDeg', v)} step={5} min={0} max={90} />
              <NumberField label={copy.b0} value={b0} onChange={(v) => setField('b0', v)} step={0.01} min={0} max={0.2} />
            </div>
            <NumberField label={copy.lowIrrFactor} value={lowIrrFactor} onChange={(v) => setField('lowIrrFactor', v)} step={0.01} min={0} max={1} />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.tcell} value={result.tcell.toFixed(1)} unit="°C" tone="good" />
              <ResultRow label={copy.tempRise} value={result.tempRise.toFixed(1)} unit="°C" />
              <ResultRow label={copy.powerFactor} value={result.tempFactor.toFixed(4)} />
              <ResultRow label={copy.iam} value={result.iam.toFixed(4)} />
              <ResultRow label={copy.pStcAtPoa} value={result.pStcAtPoa.toFixed(1)} unit="W" />
              <ResultRow label={copy.pActual} value={result.pActual.toFixed(1)} unit="W" tone="good" />
              <ResultRow label={copy.tempLossPct} value={result.tempLossPct.toFixed(2)} unit="%" tone={result.tempLossPct <= 10 ? 'good' : 'warn'} />
              <ResultMessage tone="good">
                {copy.okMsg(result.tcell.toFixed(1), result.pActual.toFixed(1))}
              </ResultMessage>
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}
