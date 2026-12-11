import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const DEFAULTS = {
  iscStc: 14.4,
  vocStc: 51.4,
  impStc: 13.6,
  vmpStc: 43.0,
  pmpStc: 585,
  alphaIsc: 0.05,
  betaVoc: -0.25,
  cellsInSeries: 144,
  ideality: 1.1,
  irradiance: 1000,
  temperature: 25,
  shadedFraction: 5,
  bypassDropPerDiode: 0.7,
  diodesPerPanel: 3,
};

const COPY = {
  zh: {
    title: '单二极管 I-V 模型与热斑估算',
    description:
      '用单二极管模型由 STC 铭牌参数反推 Iph、I0、Rs、Rsh 并求最大功率点，在任意辐照/温度下输出 Voc/Isc/Vmp/Imp/Pmp；并按遮挡比例估算旁路二极管导通后的功率损失与热斑温升风险。用于组件运行点校核与故障诊断基础量。',
    note: '五参数由铭牌四点 + 理想因子 n 标定（Rs 由 MPP 斜率近似、Rsh 由低辐照斜率近似，标定精度有限）；热斑估算按被遮挡电池反压经旁路二极管钳位（每子串一只二极管、压降约 0.7 V）的简化模型，温升需结合背板热阻与环境单独评估。',
    groupModule: '组件铭牌（STC）',
    groupCond: '工况',
    groupShade: '热斑/遮挡',
    iscStc: 'Isc(STC)',
    vocStc: 'Voc(STC)',
    impStc: 'Imp(STC)',
    vmpStc: 'Vmp(STC)',
    pmpStc: 'Pmp(STC)',
    alphaIsc: 'Isc 温度系数 α',
    betaVoc: 'Voc 温度系数 β',
    cells: '串联电池片数 Ns',
    ideality: '二极管理想因子 n',
    irradiance: '辐照度 G',
    temperature: '电池温度 Tcell',
    shadedFraction: '被遮挡电池比例（%）',
    bypassDrop: '旁路二极管压降（每只）',
    diodes: '旁路二极管数/组件',
    iph: '光生电流 Iph',
    i0: '反向饱和电流 I0',
    rs: '串联电阻 Rs',
    rsh: '并 shunt 电阻 Rsh',
    rshLabel: '并联电阻 Rsh',
    vocOut: 'Voc（工况）',
    iscOut: 'Isc（工况）',
    vmpOut: 'Vmp（工况）',
    impOut: 'Imp（工况）',
    pmpOut: 'Pmp（工况）',
    shadeLoss: '遮挡功率损失（旁路导通后）',
    hotspotRise: '热斑估算温升上限',
    okMsg: (p: string) => `工况下最大功率约 ${p} W；遮挡损失已按旁路二极管钳位折算，热斑温升须结合散热另行评估。`,
    invalidMsg: '请输入有效值：铭牌参数须大于 0 且 Voc>Vmp、Isc>Imp，温度系数 α≥0、β<0，辐照 0～1500，温度 −40～100°C，遮挡 0～50%。',
    kpiPmp: '工况 Pmp',
    kpiVoc: '工况 Voc',
    kpiLoss: '遮挡损失',
  },
  en: {
    title: 'Single-Diode I-V Model & Hotspot',
    description:
      'Extracts Iph, I0, Rs, Rsh from STC nameplate points and solves the maximum power point at arbitrary irradiance/temperature; estimates bypass-diode conduction loss and hotspot rise from the shaded fraction. For operating-point checks and fault-diagnosis basics.',
    note: 'Five parameters are calibrated from four nameplate points plus the ideality factor n (Rs from the MPP slope, Rsh from the low-light slope — approximate). Hotspot uses a bypass-clamped model (one diode per substring, ≈0.7 V drop); temperature rise needs a separate thermal assessment.',
    groupModule: 'Module nameplate (STC)',
    groupCond: 'Conditions',
    groupShade: 'Hotspot / shading',
    iscStc: 'Isc (STC)',
    vocStc: 'Voc (STC)',
    impStc: 'Imp (STC)',
    vmpStc: 'Vmp (STC)',
    pmpStc: 'Pmp (STC)',
    alphaIsc: 'Isc temp. coefficient α',
    betaVoc: 'Voc temp. coefficient β',
    cells: 'Series cells Ns',
    ideality: 'Diode ideality factor n',
    irradiance: 'Irradiance G',
    temperature: 'Cell temperature Tcell',
    shadedFraction: 'Shaded cell fraction (%)',
    bypassDrop: 'Bypass diode drop (each)',
    diodes: 'Bypass diodes per module',
    iph: 'Photocurrent Iph',
    i0: 'Saturation current I0',
    rs: 'Series resistance Rs',
    rsh: 'Shunt resistance Rsh',
    rshLabel: 'Shunt resistance Rsh',
    vocOut: 'Voc (at conditions)',
    iscOut: 'Isc (at conditions)',
    vmpOut: 'Vmp (at conditions)',
    impOut: 'Imp (at conditions)',
    pmpOut: 'Pmp (at conditions)',
    shadeLoss: 'Shading power loss (bypass on)',
    hotspotRise: 'Hotspot rise (upper estimate)',
    okMsg: (p: string) => `Maximum power ≈ ${p} W at these conditions; shading loss assumes bypass conduction — assess hotspot rise thermally.`,
    invalidMsg: 'Enter valid values: nameplate > 0 with Voc>Vmp and Isc>Imp, α≥0, β<0, irradiance 0–1500, temperature −40–100°C, shading 0–50%.',
    kpiPmp: 'Pmp (conditions)',
    kpiVoc: 'Voc (conditions)',
    kpiLoss: 'Shading Loss',
  },
};

export interface SingleDiodeParams {
  iscStc: number;
  vocStc: number;
  impStc: number;
  vmpStc: number;
  pmpStc: number;
  alphaIscPctPerC: number;
  betaVocPctPerC: number;
  cellsInSeries: number;
  ideality: number;
  irradiance: number;
  temperature: number;
  shadedFractionPct: number;
  bypassDropPerDiode: number;
  diodesPerPanel: number;
}

/**
 * 单二极管模型（纯函数）：
 * I = Iph − I0·[exp((V+I·Rs)/(n·Ns·Vt)) − 1] − (V+I·Rs)/Rsh
 * 五参数标定：Iph≈Isc；I0 由 Voc 点反推（代入 V=Voc、I=0）；Rs 由 MPP 点斜率近似（取能使 MPP 电流方程成立的 Rs 二分）；
 * Rsh 取经验低辐照斜率值（200 Ω·Ns/144 归一）。工况点用 Lambert W 等价的二分求解 I(V) 并扫描求 MPP。
 */
export function computeSingleDiode(p: SingleDiodeParams) {
  const {
    iscStc, vocStc, impStc, vmpStc, pmpStc, alphaIscPctPerC, betaVocPctPerC,
    cellsInSeries, ideality, irradiance, temperature,
    shadedFractionPct, bypassDropPerDiode, diodesPerPanel,
  } = p;
  const valid =
    Number.isFinite(iscStc) && iscStc > 0 &&
    Number.isFinite(vocStc) && vocStc > 0 &&
    Number.isFinite(impStc) && impStc > 0 && impStc < iscStc &&
    Number.isFinite(vmpStc) && vmpStc > 0 && vmpStc < vocStc &&
    Number.isFinite(pmpStc) && pmpStc > 0 &&
    Number.isFinite(alphaIscPctPerC) && alphaIscPctPerC >= 0 &&
    Number.isFinite(betaVocPctPerC) && betaVocPctPerC < 0 &&
    Number.isFinite(cellsInSeries) && cellsInSeries >= 1 &&
    Number.isFinite(ideality) && ideality > 0 && ideality <= 3 &&
    Number.isFinite(irradiance) && irradiance >= 0 && irradiance <= 1500 &&
    Number.isFinite(temperature) && temperature >= -40 && temperature <= 100 &&
    Number.isFinite(shadedFractionPct) && shadedFractionPct >= 0 && shadedFractionPct <= 50 &&
    Number.isFinite(bypassDropPerDiode) && bypassDropPerDiode >= 0 &&
    Number.isFinite(diodesPerPanel) && diodesPerPanel >= 1;
  if (!valid) return null;

  const kB = 1.380649e-23;
  const q = 1.602176634e-19;
  const vtAt = (tC: number) => (kB * (tC + 273.15)) / q;
  const vtStc = vtAt(25);
  const ns = Math.round(cellsInSeries);
  const a = ideality * ns;

  // STC 标定
  const iphStc = iscStc;
  const i0Stc = iscStc / (Math.exp(vocStc / (a * vtStc)) - 1);
  // Rs：代入 MPP 点方程二分求解（使 I(Vmp)=Imp）
  const diodeCurrent = (v: number, i: number, rs: number, iph: number, i0: number, rsh: number, vt: number) =>
    iph - i0 * (Math.exp((v + i * rs) / (a * vt)) - 1) - (v + i * rs) / rsh;
  const rshStc = 200 * (ns / 144);
  let rs = 0.3;
  {
    let lo = 0;
    let hi = 2;
    for (let k = 0; k < 80; k += 1) {
      const mid = (lo + hi) / 2;
      const iAtMpp = diodeCurrent(vmpStc, impStc, mid, iphStc, i0Stc, rshStc, vtStc);
      // I(V) 随 Rs 增大而减小；目标 I=Imp
      if (iAtMpp > impStc) lo = mid;
      else hi = mid;
    }
    rs = (lo + hi) / 2;
  }

  // 工况参数
  const gRatio = irradiance / 1000;
  const iph = iphStc * gRatio * (1 + (alphaIscPctPerC / 100) * (temperature - 25));
  const vt = vtAt(temperature);
  const eg = 1.121; // 硅禁带宽度 eV（近似，I0 温度修正）
  const i0 = i0Stc * Math.exp((eg * q * (1 / (kB * 298.15) - 1 / (kB * (temperature + 273.15)))) / ideality);
  const vocCond = vocStc * (1 + (betaVocPctPerC / 100) * (temperature - 25)) * (irradiance > 0 ? 1 + (a * vt / vocStc) * Math.log(Math.max(gRatio, 1e-6)) : 0);
  const iscCond = iph;

  // I(V) 二分求解 + MPP 扫描
  const currentAt = (v: number) => {
    let lo = 0;
    let hi = iph * 1.05 + 1;
    for (let k = 0; k < 90; k += 1) {
      const mid = (lo + hi) / 2;
      const pred = diodeCurrent(v, mid, rs, iph, i0, rshStc, vt);
      if (pred > mid) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  let bestP = 0;
  let bestV = 0;
  let bestI = 0;
  const vMax = Math.max(vocCond, vocStc * 1.1);
  for (let k = 0; k <= 200; k += 1) {
    const v = (vMax * k) / 200;
    const i = currentAt(v);
    const pw = v * i;
    if (pw > bestP) {
      bestP = pw;
      bestV = v;
      bestI = i;
    }
  }

  // 热斑/遮挡：被遮比例子串旁路导通后，功率损失 ≈ 被遮子串电压份额 + 二极管压降损耗
  const nd = Math.max(1, Math.round(diodesPerPanel));
  const shadedCells = (shadedFractionPct / 100) * ns;
  const substringsHit = Math.min(nd, Math.max(0, Math.ceil(shadedCells / (ns / nd))));
  const voltageLost = substringsHit * (bestV / nd + bypassDropPerDiode);
  const shadeLossW = Math.max(0, voltageLost * bestI);
  const hotspotRise = shadedFractionPct > 0 ? (shadeLossW * 0.35) / Math.max(1, shadedCells) * 8 : 0;

  return {
    iph,
    i0,
    rs,
    rsh: rshStc,
    vocOut: vocCond,
    iscOut: iscCond,
    vmpOut: bestV,
    impOut: bestI,
    pmpOut: bestP,
    shadeLossW,
    hotspotRise,
  };
}

export default function SingleDiodeModel() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('single-diode', DEFAULTS);
  const {
    iscStc, vocStc, impStc, vmpStc, pmpStc, alphaIsc, betaVoc,
    cellsInSeries, ideality, irradiance, temperature,
    shadedFraction, bypassDropPerDiode, diodesPerPanel,
  } = state;

  const result = useMemo(
    () =>
      computeSingleDiode({
        iscStc, vocStc, impStc, vmpStc, pmpStc,
        alphaIscPctPerC: alphaIsc, betaVocPctPerC: betaVoc,
        cellsInSeries, ideality, irradiance, temperature,
        shadedFractionPct: shadedFraction, bypassDropPerDiode, diodesPerPanel,
      }),
    [iscStc, vocStc, impStc, vmpStc, pmpStc, alphaIsc, betaVoc, cellsInSeries, ideality, irradiance, temperature, shadedFraction, bypassDropPerDiode, diodesPerPanel],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiPmp, value: result.pmpOut.toFixed(1), unit: 'W', tone: 'good' },
        { label: copy.kpiVoc, value: result.vocOut.toFixed(1), unit: 'V' },
        { label: copy.kpiLoss, value: result.shadeLossW.toFixed(1), unit: 'W', tone: result.shadeLossW <= 20 ? 'good' : 'warn' },
      ]
    : [{ label: copy.kpiPmp, value: '—', unit: 'W', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupModule}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.iscStc} unit="A" value={iscStc} onChange={(v) => setField('iscStc', v)} step={0.1} min={0.1} />
              <NumberField label={copy.vocStc} unit="V" value={vocStc} onChange={(v) => setField('vocStc', v)} step={0.1} min={1} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.impStc} unit="A" value={impStc} onChange={(v) => setField('impStc', v)} step={0.1} min={0.1} />
              <NumberField label={copy.vmpStc} unit="V" value={vmpStc} onChange={(v) => setField('vmpStc', v)} step={0.1} min={1} />
            </div>
            <NumberField label={copy.pmpStc} unit="W" value={pmpStc} onChange={(v) => setField('pmpStc', v)} step={5} min={10} />
            <div className="calc-row-2col">
              <NumberField label={copy.alphaIsc} unit="%/°C" value={alphaIsc} onChange={(v) => setField('alphaIsc', v)} step={0.01} min={0} />
              <NumberField label={copy.betaVoc} unit="%/°C" value={betaVoc} onChange={(v) => setField('betaVoc', v)} step={0.01} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.cells} value={cellsInSeries} onChange={(v) => setField('cellsInSeries', Math.round(v))} step={1} min={1} />
              <NumberField label={copy.ideality} value={ideality} onChange={(v) => setField('ideality', v)} step={0.05} min={0.8} max={2} />
            </div>
            <div className="calc-group-label">{copy.groupCond}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.irradiance} unit="W/m²" value={irradiance} onChange={(v) => setField('irradiance', v)} step={50} min={0} max={1500} />
              <NumberField label={copy.temperature} unit="°C" value={temperature} onChange={(v) => setField('temperature', v)} step={1} min={-40} max={100} />
            </div>
            <div className="calc-group-label">{copy.groupShade}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.shadedFraction} unit="%" value={shadedFraction} onChange={(v) => setField('shadedFraction', v)} step={1} min={0} max={50} />
              <NumberField label={copy.diodes} value={diodesPerPanel} onChange={(v) => setField('diodesPerPanel', Math.round(v))} step={1} min={1} />
            </div>
            <NumberField label={copy.bypassDrop} unit="V" value={bypassDropPerDiode} onChange={(v) => setField('bypassDropPerDiode', v)} step={0.1} min={0} />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.iph} value={result.iph.toFixed(3)} unit="A" />
              <ResultRow label={copy.i0} value={result.i0.toExponential(3)} unit="A" />
              <ResultRow label={copy.rs} value={result.rs.toFixed(4)} unit="Ω" />
              <ResultRow label={copy.rshLabel} value={result.rsh.toFixed(1)} unit="Ω" />
              <ResultRow label={copy.vocOut} value={result.vocOut.toFixed(2)} unit="V" />
              <ResultRow label={copy.iscOut} value={result.iscOut.toFixed(3)} unit="A" />
              <ResultRow label={copy.vmpOut} value={result.vmpOut.toFixed(2)} unit="V" />
              <ResultRow label={copy.impOut} value={result.impOut.toFixed(3)} unit="A" />
              <ResultRow label={copy.pmpOut} value={result.pmpOut.toFixed(1)} unit="W" tone="good" />
              <ResultRow label={copy.shadeLoss} value={result.shadeLossW.toFixed(1)} unit="W" tone={result.shadeLossW <= 20 ? 'good' : 'warn'} />
              <ResultRow label={copy.hotspotRise} value={result.hotspotRise.toFixed(1)} unit="°C" tone={result.hotspotRise <= 30 ? 'default' : 'warn'} />
              <ResultMessage tone="good">{copy.okMsg(result.pmpOut.toFixed(1))}</ResultMessage>
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}
