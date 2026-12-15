import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const DEFAULTS = {
  standbyKw: 2,
  hvacKw: 8,
  hvacDutyPct: 60,
  transformerNoLoadKw: 1.5,
  chargeEff: 94,
  dischargeEff: 94,
  dailyThroughputKwh: 1600,
  electricityPrice: 0.7,
};

const COPY = {
  zh: {
    title: '储能自耗电与净往返效率',
    description:
      '核算集装箱储能的待机、BMS/EMS、空调与变压器空载自耗电，给出年自耗电量、电价成本与扣除自耗后的净往返效率。用于修正"铭牌往返效率"高估的真实套利收益。',
    note: '年自耗 =（待机功率 + 空调×占空比 + 变压器空载）× 8760h；净往返效率 ηnet = ηchg·ηdis − 自耗/日吞吐 的年化折算（自耗按充电量分摊）。空调占空比与环境温度强相关，极端气候需按月修正。',
    groupAux: '辅助耗电',
    groupCycle: '循环与电价',
    standby: '待机功率（BMS/EMS/PCS 待机合计）',
    hvac: '空调额定功率',
    hvacDuty: '空调运行占空比',
    trafoNoLoad: '升压变空载损耗',
    chargeEff: '充电效率',
    dischargeEff: '放电效率',
    dailyThroughput: '日均吞吐电量（充+放合计）',
    electricityPrice: '自耗电价（购电均价）',
    auxPower: '平均自耗功率',
    annualAux: '年自耗电量',
    annualCost: '年自耗电费',
    nameplateRte: '铭牌往返效率（充×放）',
    netRte: '净往返效率（含自耗）',
    auxShare: '自耗占吞吐比',
    okMsg: (n: string) => `扣除自耗后的净往返效率约 ${n}%，储能经济性测算请按该值而非铭牌值建模。`,
    invalidMsg: '请输入有效值：功率 ≥ 0、占空比 0～100%、效率 0～100%、吞吐 > 0、电价 ≥ 0。',
    kpiAux: '年自耗电量',
    kpiNet: '净往返效率',
    kpiCost: '年自耗电费',
  },
  en: {
    title: 'Storage Auxiliary Consumption & Net RTE',
    description:
      'Quantifies standby, BMS/EMS, HVAC and transformer no-load consumption of a containerized ESS — annual auxiliary energy, cost, and round-trip efficiency net of auxiliaries. Corrects the nameplate-RTE overstatement in arbitrage economics.',
    note: 'Annual aux = (standby + HVAC×duty + transformer no-load) × 8760 h; net RTE folds aux energy allocated per charge throughput. HVAC duty is strongly climate-dependent — correct monthly for extreme climates.',
    groupAux: 'Auxiliary loads',
    groupCycle: 'Cycling & price',
    standby: 'Standby power (BMS/EMS/PCS idle total)',
    hvac: 'HVAC rated power',
    hvacDuty: 'HVAC duty cycle',
    trafoNoLoad: 'Transformer no-load loss',
    chargeEff: 'Charge efficiency',
    dischargeEff: 'Discharge efficiency',
    dailyThroughput: 'Daily throughput (charge+discharge)',
    electricityPrice: 'Aux electricity price (avg. purchase)',
    auxPower: 'Average aux power',
    annualAux: 'Annual aux energy',
    annualCost: 'Annual aux cost',
    nameplateRte: 'Nameplate RTE (charge × discharge)',
    netRte: 'Net RTE (incl. aux)',
    auxShare: 'Aux share of throughput',
    okMsg: (n: string) => `Net RTE after auxiliaries is ≈${n}% — model storage economics with this value, not the nameplate.`,
    invalidMsg: 'Enter valid values: powers ≥ 0, duty 0–100%, efficiencies 0–100%, throughput > 0, price ≥ 0.',
    kpiAux: 'Annual Aux Energy',
    kpiNet: 'Net RTE',
    kpiCost: 'Annual Aux Cost',
  },
};

export interface AuxiliaryParams {
  standbyKw: number;
  hvacKw: number;
  hvacDutyPct: number;
  transformerNoLoadKw: number;
  chargeEff: number;
  dischargeEff: number;
  dailyThroughputKwh: number;
  electricityPrice: number;
}

/** 自耗电与净往返效率（纯函数） */
export function computeAuxiliary(p: AuxiliaryParams) {
  const { standbyKw, hvacKw, hvacDutyPct, transformerNoLoadKw, chargeEff, dischargeEff, dailyThroughputKwh, electricityPrice } = p;
  const valid =
    Number.isFinite(standbyKw) && standbyKw >= 0 &&
    Number.isFinite(hvacKw) && hvacKw >= 0 &&
    Number.isFinite(hvacDutyPct) && hvacDutyPct >= 0 && hvacDutyPct <= 100 &&
    Number.isFinite(transformerNoLoadKw) && transformerNoLoadKw >= 0 &&
    Number.isFinite(chargeEff) && chargeEff > 0 && chargeEff <= 100 &&
    Number.isFinite(dischargeEff) && dischargeEff > 0 && dischargeEff <= 100 &&
    Number.isFinite(dailyThroughputKwh) && dailyThroughputKwh > 0 &&
    Number.isFinite(electricityPrice) && electricityPrice >= 0;
  if (!valid) return null;

  const auxPower = standbyKw + hvacKw * (hvacDutyPct / 100) + transformerNoLoadKw;
  const annualAux = auxPower * 8760;
  const annualCost = annualAux * electricityPrice;
  const nameplateRte = (chargeEff / 100) * (dischargeEff / 100) * 100;
  const annualThroughput = dailyThroughputKwh * 365;
  const auxShare = annualThroughput > 0 ? (annualAux / annualThroughput) * 100 : 0;
  const netRte = Math.max(0, nameplateRte - auxShare);

  return { auxPower, annualAux, annualCost, nameplateRte, netRte, auxShare };
}

export default function AuxiliaryConsumption() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('auxiliary-consumption', DEFAULTS);
  const { standbyKw, hvacKw, hvacDutyPct, transformerNoLoadKw, chargeEff, dischargeEff, dailyThroughputKwh, electricityPrice } = state;

  const result = useMemo(
    () =>
      computeAuxiliary({
        standbyKw, hvacKw, hvacDutyPct, transformerNoLoadKw,
        chargeEff, dischargeEff, dailyThroughputKwh, electricityPrice,
      }),
    [standbyKw, hvacKw, hvacDutyPct, transformerNoLoadKw, chargeEff, dischargeEff, dailyThroughputKwh, electricityPrice],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiAux, value: Math.round(result.annualAux).toLocaleString(), unit: 'kWh', tone: 'good' },
        { label: copy.kpiNet, value: result.netRte.toFixed(1), unit: '%', tone: result.netRte >= 80 ? 'good' : 'warn' },
        { label: copy.kpiCost, value: Math.round(result.annualCost).toLocaleString(), unit: locale === 'en' ? 'CNY/yr' : '元/年' },
      ]
    : [{ label: copy.kpiAux, value: '—', unit: 'kWh', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupAux}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.standby} unit="kW" value={standbyKw} onChange={(v) => setField('standbyKw', v)} step={0.5} min={0} />
              <NumberField label={copy.trafoNoLoad} unit="kW" value={transformerNoLoadKw} onChange={(v) => setField('transformerNoLoadKw', v)} step={0.1} min={0} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.hvac} unit="kW" value={hvacKw} onChange={(v) => setField('hvacKw', v)} step={1} min={0} />
              <NumberField label={copy.hvacDuty} unit="%" value={hvacDutyPct} onChange={(v) => setField('hvacDutyPct', v)} step={5} min={0} max={100} />
            </div>
            <div className="calc-group-label">{copy.groupCycle}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.chargeEff} unit="%" value={chargeEff} onChange={(v) => setField('chargeEff', v)} step={1} min={50} max={100} />
              <NumberField label={copy.dischargeEff} unit="%" value={dischargeEff} onChange={(v) => setField('dischargeEff', v)} step={1} min={50} max={100} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.dailyThroughput} unit={locale === 'en' ? 'kWh/day' : 'kWh/日'} value={dailyThroughputKwh} onChange={(v) => setField('dailyThroughputKwh', v)} step={100} min={1} />
              <NumberField label={copy.electricityPrice} unit={locale === 'en' ? 'CNY/kWh' : '元/kWh'} value={electricityPrice} onChange={(v) => setField('electricityPrice', v)} step={0.05} min={0} />
            </div>
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.auxPower} value={result.auxPower.toFixed(2)} unit="kW" />
              <ResultRow label={copy.annualAux} value={Math.round(result.annualAux).toLocaleString()} unit="kWh" tone="good" />
              <ResultRow label={copy.annualCost} value={Math.round(result.annualCost).toLocaleString()} unit={locale === 'en' ? 'CNY/yr' : '元/年'} />
              <ResultRow label={copy.nameplateRte} value={result.nameplateRte.toFixed(1)} unit="%" />
              <ResultRow label={copy.netRte} value={result.netRte.toFixed(1)} unit="%" tone={result.netRte >= 80 ? 'good' : 'warn'} />
              <ResultRow label={copy.auxShare} value={result.auxShare.toFixed(1)} unit="%" tone={result.auxShare <= 5 ? 'good' : 'warn'} />
              <ResultMessage tone="good">{copy.okMsg(result.netRte.toFixed(1))}</ResultMessage>
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}
