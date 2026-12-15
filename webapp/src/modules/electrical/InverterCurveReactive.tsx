import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const DEFAULTS = {
  acRatedKw: 320,
  peakEff: 98.5,
  effAt5: 94,
  effAt50: 98.2,
  operatingPowerKw: 256,
  targetPf: 0.95,
  pfMode: 'adjust' as string,
  dcInputKw: 384,
};

const COPY = {
  zh: {
    title: '逆变器效率曲线与无功能力',
    description:
      '按负载率给出逆变器效率（峰值/低载两点标定 + 二次曲线插值），并校核给定有功下的无功调节能力 Qmax = √(S²−P²)、功率因数可调范围与出口限额下的功率因果关系。用于容配比经济最优与并网无功调度校核。',
    note: '效率曲线用负载率二次形：η(x) 在 xopt≈0.5 附近取最大值，5% 负载点与峰值效率点标定。无功能力按视在容量圆约束 Qmax=√(Srated²−P²) 计，未计逆变器电流上限与直流电压窗口的耦合限幅；实际以厂家 PQ 运行点图为准。',
    groupInv: '逆变器参数',
    groupOp: '运行点',
    acRated: '交流额定容量 Srated',
    peakEff: '峰值效率（标定点）',
    effAt5: '5% 负载效率',
    effAt50: '50% 负载效率（可选标定，0=不标定用峰值插值）',
    operatingPower: '当前有功输出 P',
    dcInput: '直流输入功率（估算负载率用）',
    pfMode: '无功模式',
    modeAdjust: '可调 PF（按目标 PF 算所需 Q）',
    modeUnity: '单位功率因数（Q=0）',
    targetPf: '目标功率因数',
    loadRatio: '负载率 x = Pdc/Pac',
    effNow: '当前负载率效率 η',
    acOut: '当前有功输出 P',
    acFromDc: '直流可支撑交流出力 Pdc·η（限额内）',
    lossNow: '逆变转换损耗 Pdc·(1−η)',
    qRequired: '所需无功功率 Q（目标 PF）',
    qMax: '最大可提供无功 Qmax',
    pfAchievable: '可达功率因数范围',
    qMargin: '无功裕度（Qmax − Qreq）',
    okMsg: (q: string, m: string) => `目标 PF 下所需无功 ${q} kvar，距能力上限还有 ${m} kvar 裕度，调度可实现。`,
    dcShortMsg: (reqP: string, maxDcAc: string) => `目标有功 ${reqP} kW 超过当前直流输入可支撑上限 ${maxDcAc} kW，请核对直流输入或降负荷运行。`,
    qFailMsg: (q: string, mx: string) => `所需无功 ${q} kvar 超过能力上限 ${mx} kvar，当前有功下无法达到目标 PF，请降有功或增配 SVG/STATCOM。`,
    invalidMsg: '请输入有效值：额定容量/有功/直流输入须大于 0，有功不得超过额定，效率点 0～100%，目标 PF 在 (0, 1]。',
    kpiEff: '负载率效率',
    kpiQ: '无功能力 Qmax',
    kpiPf: '可达 PF 下限',
  },
  en: {
    title: 'Inverter Efficiency Curve & Reactive Capability',
    description:
      'Load-dependent inverter efficiency (peak/low-load calibrated quadratic) plus reactive capability Qmax = √(S²−P²), achievable power-factor range and export-limit checks — for DC/AC economic optimisation and grid reactive dispatch.',
    note: 'Efficiency uses a loading-ratio quadratic peaking near x≈0.5. Reactive capability follows the apparent-power circle; coupling limits (current/DC-voltage window) are excluded — use the manufacturer PQ operating-point chart for final design.',
    groupInv: 'Inverter parameters',
    groupOp: 'Operating point',
    acRated: 'AC rated apparent power Srated',
    peakEff: 'Peak efficiency (calibration)',
    effAt5: 'Efficiency at 5% load',
    effAt50: 'Efficiency at 50% load (0 = use peak interpolation)',
    operatingPower: 'Active output P',
    dcInput: 'DC input power (for loading ratio)',
    pfMode: 'Reactive mode',
    modeAdjust: 'Adjustable PF (compute required Q)',
    modeUnity: 'Unity PF (Q = 0)',
    targetPf: 'Target power factor',
    loadRatio: 'Loading ratio x = Pdc/Pac',
    effNow: 'Efficiency at this loading η',
    acOut: 'Active output P',
    acFromDc: 'AC supported by DC input Pdc·η',
    lossNow: 'Conversion loss Pdc·(1−η)',
    qRequired: 'Required reactive Q (target PF)',
    qMax: 'Max reactive capability Qmax',
    pfAchievable: 'Achievable PF range',
    qMargin: 'Reactive margin (Qmax − Qreq)',
    okMsg: (q: string, m: string) => `Target PF needs ${q} kvar with ${m} kvar margin to the capability limit — dispatch is feasible.`,
    dcShortMsg: (reqP: string, maxDcAc: string) => `Active power ${reqP} kW exceeds DC-supported AC cap ${maxDcAc} kW — raise DC input or derate P.`,
    qFailMsg: (q: string, mx: string) => `Required Q ${q} kvar exceeds the ${mx} kvar capability at this active power — reduce P or add SVG/STATCOM.`,
    invalidMsg: 'Enter valid values: rated/active/DC input > 0, active ≤ rated, efficiencies 0–100%, target PF in (0, 1].',
    kpiEff: 'Efficiency',
    kpiQ: 'Qmax Capability',
    kpiPf: 'Min Achievable PF',
  },
};

export interface InverterCurveParams {
  acRatedKw: number;
  peakEff: number;
  effAt5: number;
  effAt50: number;
  operatingPowerKw: number;
  dcInputKw: number;
  pfMode: string;
  targetPf: number;
}

/** 逆变器效率曲线与无功能力（纯函数） */
export function computeInverterCurve(p: InverterCurveParams) {
  const { acRatedKw, peakEff, effAt5, effAt50, operatingPowerKw, dcInputKw, pfMode, targetPf } = p;
  const valid =
    Number.isFinite(acRatedKw) && acRatedKw > 0 &&
    Number.isFinite(peakEff) && peakEff > 0 && peakEff <= 100 &&
    Number.isFinite(effAt5) && effAt5 > 0 && effAt5 <= 100 &&
    Number.isFinite(effAt50) && effAt50 >= 0 && effAt50 <= 100 &&
    Number.isFinite(operatingPowerKw) && operatingPowerKw >= 0 && operatingPowerKw <= acRatedKw &&
    Number.isFinite(dcInputKw) && dcInputKw > 0 &&
    Number.isFinite(targetPf) && targetPf > 0 && targetPf <= 1;
  if (!valid) return null;

  const x = Math.min(1.15, dcInputKw / acRatedKw);
  const xopt = 0.5;
  // 二次曲线：η(0.05)=effAt5、η(xopt)=peakEff（或 effAt50 标定），x>1 按峰值段外推钳制
  const etaNorm = (v: number) => Math.min(peakEff, Math.max(effAt5, v));
  let eta: number;
  if (x <= 0.05) {
    eta = effAt5;
  } else if (x <= xopt) {
    const t = (x - 0.05) / (xopt - 0.05);
    const peakHere = effAt50 > 0 ? effAt50 : peakEff;
    eta = effAt5 + (peakHere - effAt5) * (1 - Math.pow(1 - t, 2));
  } else {
    const t = Math.min(1, (x - xopt) / (1 - xopt));
    eta = peakEff - (peakEff - Math.max(effAt5, effAt50 || effAt5)) * Math.pow(t, 2);
  }
  eta = etaNorm(eta) / 100;

  const acOut = operatingPowerKw;
  const acMaxFromDc = Math.min(acRatedKw, dcInputKw * eta);
  const loss = dcInputKw * (1 - eta);
  const dcSufficient = operatingPowerKw <= dcInputKw * eta + 1e-6;
  const qMax = Math.sqrt(Math.max(0, acRatedKw * acRatedKw - operatingPowerKw * operatingPowerKw));
  const qRequired = pfMode === 'unity' ? 0 : operatingPowerKw * Math.tan(Math.acos(Math.min(1, targetPf)));
  const pfMinAchievable = acRatedKw > 0 ? operatingPowerKw / acRatedKw : 1;
  const qFeasible = qRequired <= qMax + 1e-9;

  return {
    loadRatio: x,
    eta,
    acOut,
    acMaxFromDc,
    dcSufficient,
    lossNow: Math.max(0, loss),
    qRequired,
    qMax,
    qMargin: qMax - qRequired,
    pfMinAchievable,
    qFeasible,
  };
}

export default function InverterCurveReactive() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('inverter-curve-reactive', DEFAULTS);
  const { acRatedKw, peakEff, effAt5, effAt50, operatingPowerKw, dcInputKw, pfMode, targetPf } = state;

  const result = useMemo(
    () =>
      computeInverterCurve({
        acRatedKw, peakEff, effAt5, effAt50, operatingPowerKw, dcInputKw, pfMode, targetPf,
      }),
    [acRatedKw, peakEff, effAt5, effAt50, operatingPowerKw, dcInputKw, pfMode, targetPf],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiEff, value: (result.eta * 100).toFixed(1), unit: '%', tone: 'good' },
        { label: copy.kpiQ, value: result.qMax.toFixed(0), unit: 'kvar', tone: 'good' },
        { label: copy.kpiPf, value: result.pfMinAchievable.toFixed(3), tone: result.pfMinAchievable <= targetPf ? 'good' : 'warn' },
      ]
    : [{ label: copy.kpiEff, value: '—', unit: '%', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupInv}</div>
            <NumberField label={copy.acRated} unit="kVA" value={acRatedKw} onChange={(v) => setField('acRatedKw', v)} step={10} min={1} />
            <div className="calc-row-3col">
              <NumberField label={copy.peakEff} unit="%" value={peakEff} onChange={(v) => setField('peakEff', v)} step={0.1} min={80} max={100} />
              <NumberField label={copy.effAt5} unit="%" value={effAt5} onChange={(v) => setField('effAt5', v)} step={0.5} min={50} max={100} />
              <NumberField label={copy.effAt50} unit="%" value={effAt50} onChange={(v) => setField('effAt50', v)} step={0.1} min={0} max={100} />
            </div>
            <div className="calc-group-label">{copy.groupOp}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.operatingPower} unit="kW" value={operatingPowerKw} onChange={(v) => setField('operatingPowerKw', v)} step={10} min={0} />
              <NumberField label={copy.dcInput} unit="kW" value={dcInputKw} onChange={(v) => setField('dcInputKw', v)} step={10} min={1} />
            </div>
            <SelectField
              label={copy.pfMode}
              value={pfMode}
              onChange={(v) => setField('pfMode', v)}
              options={[
                { value: 'adjust', label: copy.modeAdjust },
                { value: 'unity', label: copy.modeUnity },
              ]}
            />
            {pfMode === 'adjust' ? (
              <NumberField label={copy.targetPf} value={targetPf} onChange={(v) => setField('targetPf', v)} step={0.01} min={0.5} max={1} />
            ) : null}
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.loadRatio} value={result.loadRatio.toFixed(3)} />
              <ResultRow label={copy.effNow} value={(result.eta * 100).toFixed(2)} unit="%" tone="good" />
              <ResultRow label={copy.acOut} value={result.acOut.toFixed(1)} unit="kW" />
              <ResultRow label={copy.acFromDc} value={result.acMaxFromDc.toFixed(1)} unit="kW" tone={result.dcSufficient ? 'default' : 'warn'} />
              <ResultRow label={copy.lossNow} value={result.lossNow.toFixed(1)} unit="kW" tone="warn" />
              <ResultRow label={copy.qRequired} value={result.qRequired.toFixed(1)} unit="kvar" />
              <ResultRow label={copy.qMax} value={result.qMax.toFixed(1)} unit="kvar" tone="good" />
              <ResultRow label={copy.pfAchievable} value={`${result.pfMinAchievable.toFixed(3)} ～ 1.000`} />
              <ResultRow label={copy.qMargin} value={result.qMargin.toFixed(1)} unit="kvar" tone={result.qFeasible ? 'good' : 'bad'} />
              {!result.dcSufficient ? (
                <ResultMessage tone="warn">{copy.dcShortMsg(operatingPowerKw.toFixed(1), result.acMaxFromDc.toFixed(1))}</ResultMessage>
              ) : null}
              {result.qFeasible ? (
                <ResultMessage tone="good">{copy.okMsg(result.qRequired.toFixed(1), result.qMargin.toFixed(1))}</ResultMessage>
              ) : (
                <ResultMessage tone="bad">{copy.qFailMsg(result.qRequired.toFixed(1), result.qMax.toFixed(1))}</ResultMessage>
              )}
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}
