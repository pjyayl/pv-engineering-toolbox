import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

type DeviceType = 'fuse' | 'mccb' | 'mcb';

/** 上下级选择性所需最小额定电流比（工程经验值，同厂产品按厂家选择性配合表为准）。9 种组合全部列出，避免静默回落到默认值。 */
const REQUIRED_RATIO: Record<string, number> = {
  'fuse-fuse': 1.6,
  'fuse-mccb': 1.6,
  'fuse-mcb': 1.6,
  'mccb-mccb': 1.5,
  'mccb-mcb': 1.5,
  'mccb-fuse': 1.6,
  'mcb-mcb': 2.0,
  'mcb-mccb': 2.0,
  'mcb-fuse': 2.0,
};

/** gG 熔断器约定熔断电流系数 I2/In（IEC 60269-1: 1.6 In 内不熔断、1.9 In 内熔断） */
const FUSE_FACTOR = 1.6;

/** 常用标准额定电流序列（A） */
const STANDARD = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600];

const DEFAULTS = {
  upType: 'mccb' as DeviceType,
  upIn: 100,
  upMult: 10,
  downType: 'mcb' as DeviceType,
  downIn: 32,
  downMult: 10,
  ikLocalKa: 6,
};

const COPY = {
  zh: {
    title: '上下级保护选择性配合',
    description:
      '校核上级与下级保护电器的额定电流比是否满足选择性要求（熔断器 ≥1.6:1、断路器 ≥1.5～2:1），并判断电流选择性（上级瞬动整定值是否高于下级出口处的预期短路电流）。本模块不做时间—电流曲线的全段配合（无整定时间输入），时间选择性请以厂家配合曲线为准。用于汇流箱 → 配电箱 → 箱变的多级配合校核。',
    note: '比值法为工程经验判据，只保证额定电流层面的选择性；精确配合应以厂家选择性配合表（含限流型断路器、级联数据）为准。若上下级同为限流型电器，实际所需比值可小于表中值。',
    groupUp: '上级保护',
    groupDown: '下级保护',
    groupFault: '故障条件',
    upType: '上级电器类型',
    downType: '下级电器类型',
    fuse: '熔断器',
    mccb: '塑壳断路器 MCCB',
    mcb: '微型断路器 MCB',
    upIn: '上级额定电流 In1',
    downIn: '下级额定电流 In2',
    upMult: '上级瞬动整定倍数',
    upMultHelp: 'MCCB 常见 10 In（可调 6～12），MCB 按 B/C/D 型取 3/5/10；熔断器不按瞬动倍数，而按熔断系数 1.6 In 判断',
    downMult: '下级瞬动整定倍数',
    ikLocal: '下级出口预期短路电流',
    ikLocalHelp: '用于判断上级瞬动是否越级（电流选择性）',
    ratio: '额定电流比 In1/In2',
    reqRatio: '要求最小比值',
    verdict: '选择性判定',
    pass: '满足选择性',
    fail: '不满足选择性（有越级跳闸风险）',
    upTrip: '上级瞬动/熔断电流',
    downTrip: '下级瞬动电流',
    timeSel: '电流选择性（上级瞬动 vs 下级出口 Ik）',
    timeSelOk: '成立：上级瞬动值高于下级出口短路电流',
    timeSelBad: '不成立：短路时上级可能先跳闸',
    recUp: '建议上级最小额定',
    recUpHelp: '按标准额定序列向上取整',
    okMsg: (r: string, req: string) => `In1/In2 = ${r}，大于要求值 ${req}，额定电流层面满足选择性。`,
    failMsg: (r: string, req: string) => `In1/In2 = ${r}，低于要求值 ${req}，短路时上级可能先动作造成大范围停电。`,
    recMsg: (v: string) => `建议上级额定不小于 ${v} A（按标准序列）。`,
    upSmallMsg: '上级额定不大于下级，明显不满足选择性，请调整。',
    kpiRatio: '电流比',
    kpiVerdict: '选择性',
    kpiRecUp: '建议上级',
    ratioUnit: '倍',
  },
  en: {
    title: 'Upstream / Downstream Discrimination',
    description:
      'Verifies that the ratio of upstream to downstream protective device ratings gives discrimination (fuses ≥1.6:1, breakers ≥1.5–2:1), and checks current discrimination (upstream instantaneous setting above the downstream prospective fault current). Full time–current curve coordination (time grading) is not modelled here — use the manufacturer curves. For string combiner → panel → transformer chains.',
    note: 'The ratio method is a rule of thumb covering rating-level discrimination only; exact coordination requires the manufacturer selectivity tables (current-limiting devices, cascade data). For current-limiting pairs the required ratio may be lower.',
    groupUp: 'Upstream device',
    groupDown: 'Downstream device',
    groupFault: 'Fault condition',
    upType: 'Upstream device type',
    downType: 'Downstream device type',
    fuse: 'Fuse',
    mccb: 'MCCB (moulded case)',
    mcb: 'MCB (miniature)',
    upIn: 'Upstream rating In1',
    downIn: 'Downstream rating In2',
    upMult: 'Upstream instantaneous multiple',
    upMultHelp: 'MCCB typically 10 In (6–12 adjustable); MCB B/C/D = 3/5/10; fuses use the 1.6 In fusing factor, not an instantaneous multiple',
    downMult: 'Downstream instantaneous multiple',
    ikLocal: 'Prospective fault current at downstream',
    ikLocalHelp: 'Used to check whether the upstream instantaneous trips out of selectivity',
    ratio: 'Rating ratio In1/In2',
    reqRatio: 'Required minimum ratio',
    verdict: 'Discrimination',
    pass: 'Discrimination OK',
    fail: 'No discrimination (upstream may trip first)',
    upTrip: 'Upstream instantaneous / fusing current',
    downTrip: 'Downstream instantaneous current',
    timeSel: 'Current discrimination (upstream inst. vs downstream Ik)',
    timeSelOk: 'OK: upstream instantaneous is above the downstream fault current',
    timeSelBad: 'Not OK: upstream may trip first',
    recUp: 'Suggested minimum upstream rating',
    recUpHelp: 'Next standard rating upward',
    okMsg: (r: string, req: string) => `In1/In2 = ${r} > required ${req} — rating-level discrimination satisfied.`,
    failMsg: (r: string, req: string) => `In1/In2 = ${r} < required ${req} — the upstream device may trip first, causing wide-area outage.`,
    recMsg: (v: string) => `Suggested upstream rating ≥ ${v} A (standard series).`,
    upSmallMsg: 'Upstream rating is not larger than downstream — discrimination clearly not satisfied.',
    kpiRatio: 'Ratio',
    kpiVerdict: 'Discrimination',
    kpiRecUp: 'Suggested',
    ratioUnit: '×',
  },
};

function nextStandard(v: number): number {
  return STANDARD.find((s) => s >= v - 1e-9) ?? STANDARD[STANDARD.length - 1];
}

export default function ProtectionCoordination() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('protection-coordination', DEFAULTS);
  const { upType, upIn, upMult, downType, downIn, downMult, ikLocalKa } = state;

  const result = useMemo(() => {
    // 瞬动倍数也必须校验：倍数为 NaN/负数/零会让瞬动电流算出 NaN 或负值却照常显示
    const valid =
      Number.isFinite(upIn) && upIn > 0 &&
      Number.isFinite(downIn) && downIn > 0 &&
      Number.isFinite(upMult) && upMult > 0 &&
      Number.isFinite(downMult) && downMult > 0 &&
      Number.isFinite(ikLocalKa) && ikLocalKa >= 0;
    if (!valid) return { valid: false as const };

    const key = `${upType}-${downType}`;
    const req = REQUIRED_RATIO[key] ?? 2.0;
    const ratio = upIn / downIn;
    const ok = ratio >= req - 1e-9;
    // 熔断器按熔断系数（gG 约 1.6 In 约定熔断电流）判断；断路器用“瞬动整定倍数 × In”。上下级口径一致。
    const upTripKa = upType === 'fuse' ? (upIn * FUSE_FACTOR) / 1000 : (upIn * upMult) / 1000;
    const downTripKa = downType === 'fuse' ? (downIn * FUSE_FACTOR) / 1000 : (downIn * downMult) / 1000;
    const currentSel = upTripKa >= ikLocalKa;
    const recUp = nextStandard(downIn * req);

    return { valid: true as const, req, ratio, ok, upTripKa, downTripKa, currentSel, recUp };
  }, [upType, upIn, downType, downIn, upMult, downMult, ikLocalKa]);

  const typeOptions = [
    { value: 'fuse', label: copy.fuse },
    { value: 'mccb', label: copy.mccb },
    { value: 'mcb', label: copy.mcb },
  ];

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        { label: copy.kpiRatio, value: result.ratio.toFixed(2), unit: copy.ratioUnit, tone: result.ok ? 'good' : 'bad' },
        {
          label: copy.kpiVerdict,
          value: result.ok ? copy.pass : copy.fail,
          tone: result.ok && result.currentSel ? 'good' : result.ok ? 'warn' : 'bad',
        },
        { label: copy.kpiRecUp, value: String(result.recUp), unit: 'A', tone: 'default' },
      ]
    : undefined;

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupUp}</div>
            <SelectField
              label={copy.upType}
              value={upType}
              onChange={(v) => setField('upType', v as DeviceType)}
              options={typeOptions}
            />
            <div className="calc-row-2col">
              <NumberField label={copy.upIn} unit="A" value={upIn} onChange={(v) => setField('upIn', v)} step={5} min={1} />
              <NumberField
                label={copy.upMult}
                help={copy.upMultHelp}
                value={upMult}
                onChange={(v) => setField('upMult', v)}
                step={0.5}
                min={1}
                rangeHint={{ min: 3, max: 12, message: copy.upMultHelp }}
              />
            </div>
            <div className="calc-group-label">{copy.groupDown}</div>
            <SelectField
              label={copy.downType}
              value={downType}
              onChange={(v) => setField('downType', v as DeviceType)}
              options={typeOptions}
            />
            <div className="calc-row-2col">
              <NumberField label={copy.downIn} unit="A" value={downIn} onChange={(v) => setField('downIn', v)} step={1} min={1} />
              <NumberField
                label={copy.downMult}
                value={downMult}
                onChange={(v) => setField('downMult', v)}
                step={0.5}
                min={1}
                rangeHint={{ min: 3, max: 12, message: copy.upMultHelp }}
              />
            </div>
            <div className="calc-group-label">{copy.groupFault}</div>
            <NumberField
              label={copy.ikLocal}
              unit="kA"
              help={copy.ikLocalHelp}
              value={ikLocalKa}
              onChange={(v) => setField('ikLocalKa', v)}
              step={0.5}
              min={0}
            />
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.ratio} value="—" />
              <ResultMessage tone="bad">{copy.upSmallMsg}</ResultMessage>
            </>
          ) : (
            <>
              <ResultRow label={copy.ratio} value={result.ratio.toFixed(2)} unit={copy.ratioUnit} tone={result.ok ? 'good' : 'bad'} />
              <ResultRow label={copy.reqRatio} value={result.req.toFixed(1)} unit={copy.ratioUnit} />
              <ResultRow label={copy.verdict} value={result.ok ? copy.pass : copy.fail} tone={result.ok ? 'good' : 'bad'} />
              <ResultRow label={copy.upTrip} value={result.upTripKa.toFixed(2)} unit="kA" />
              <ResultRow label={copy.downTrip} value={result.downTripKa.toFixed(2)} unit="kA" />
              <ResultRow
                label={copy.timeSel}
                value={result.currentSel ? copy.timeSelOk : copy.timeSelBad}
                tone={result.currentSel ? 'good' : 'warn'}
              />
              <ResultRow label={copy.recUp} value={String(result.recUp)} unit="A" />
              {result.ok ? (
                <ResultMessage tone="good">{copy.okMsg(result.ratio.toFixed(2), result.req.toFixed(1))}</ResultMessage>
              ) : (
                <ResultMessage tone="bad">{copy.failMsg(result.ratio.toFixed(2), result.req.toFixed(1))}</ResultMessage>
              )}
              {!result.ok ? <ResultMessage tone="warn">{copy.recMsg(String(result.recUp))}</ResultMessage> : null}
              {upIn <= downIn ? <ResultMessage tone="bad">{copy.upSmallMsg}</ResultMessage> : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}
