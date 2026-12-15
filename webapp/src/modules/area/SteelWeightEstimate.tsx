import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, PullValueButton, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const SECTIONS: Record<string, number> = {
  '4#角铁（3mm）': 1.85,
  '4#角铁（4mm）': 2.422,
  '5#角铁（4mm）': 3.059,
  '80×40×2.5 方管': 4.52,
  '60×40×2.5 方管': 3.73,
  '10#工字钢': 11.2,
  'C41×41×2.0 C型钢': 1.81,
  'C41×41×2.5 C型钢': 2.21,
  'C80×40×20×2.0 C型钢': 3.02,
  'C80×40×20×2.5 C型钢': 3.73,
  '10#槽钢': 10.007,
};

const SECTION_LABELS_EN: Record<string, string> = {
  '4#角铁（3mm）': 'Angle Steel #4 (3 mm)',
  '4#角铁（4mm）': 'Angle Steel #4 (4 mm)',
  '5#角铁（4mm）': 'Angle Steel #5 (4 mm)',
  '80×40×2.5 方管': 'RHS 80×40×2.5',
  '60×40×2.5 方管': 'RHS 60×40×2.5',
  '10#工字钢': 'I-Beam #10',
  'C41×41×2.0 C型钢': 'C-Channel 41×41×2.0',
  'C41×41×2.5 C型钢': 'C-Channel 41×41×2.5',
  'C80×40×20×2.0 C型钢': 'C-Purlin 80×40×20×2.0',
  'C80×40×20×2.5 C型钢': 'C-Purlin 80×40×20×2.5',
  '10#槽钢': 'U-Channel #10',
};

interface BomMember {
  role: string;
  sectionKey: string;
  customWeight: number;
  unitLength: number;
  qty: number;
}

const DEFAULT_ROLE_LABELS: Record<string, { zh: string; en: string }> = {
  post: { zh: '立柱', en: 'Post' },
  '立柱 / Post': { zh: '立柱', en: 'Post' },
  purlin: { zh: '檩条', en: 'Purlin' },
  '檩条 / Purlin': { zh: '檩条', en: 'Purlin' },
  brace: { zh: '斜撑/角撑', en: 'Brace' },
  '斜撑 / Brace': { zh: '斜撑/角撑', en: 'Brace' },
};

const DEFAULT_MEMBERS: BomMember[] = [
  { role: 'post', sectionKey: '80×40×2.5 方管', customWeight: 4.52, unitLength: 2.2, qty: 24 },
  { role: 'purlin', sectionKey: 'C80×40×20×2.5 C型钢', customWeight: 3.73, unitLength: 4.2, qty: 40 },
  { role: 'brace', sectionKey: '4#角铁（4mm）', customWeight: 2.422, unitLength: 1.5, qty: 24 },
];

const DEFAULTS = {
  members: DEFAULT_MEMBERS,
  lossMargin: 3,
  galvPct: 4,
  pricePerKg: 4.0,
  plantCapacityKw: 50,
};

const COPY = {
  zh: {
    galvPct: '镀锌层增重',
    galvPctHelp: '热浸镀锌层重量约占型钢净重的 3%～5%，按镀层标准取值；与下料损耗分别计算，互不重复',
    galvWeight: '镀锌层重量',
    title: '支架型钢 BOM 用量与重量/造价估算',
    description:
      '支持多构件型钢 BOM 清单（立柱、主梁、檩条、斜撑等可自由增删行），按各型钢单位理论重量（kg/m）、单根长度与数量汇总净重、含下料镀锌余量总用钢量、分项造价及单千瓦用钢指标。',
    note: '理论重量按型钢截面规格的常用参考值，实际应以钢厂质量证明书或国标型钢理论重量表为准；热浸镀锌增重与下料损耗一般合计取 3%～5%。常规固定式地面光伏支架整体用钢量约 35～55 t/MWp（35～55 kg/kWp）。',
    bomGroup: '支架型钢构件 BOM 清单',
    memberTitle: (n: number) => `构件 #${n}`,
    roleLabel: '构件名称',
    sectionKey: '型钢规格',
    customOption: '自定义理论重量',
    customWeight: '自定义 kg/m',
    customWeightWarn: '常用光伏支架单根型钢线密度一般为 0.5～30 kg/m',
    unitLength: '单根长度',
    qty: '根数',
    qtyUnit: '根',
    addMember: '+ 添加支架构件',
    removeMember: '删除构件',
    lossMargin: '下料损耗余量',
    lossWarn: '支架型钢下料损耗通常取 0%～10%（镀锌增重请在下方单独填写）',
    pricePerKg: '钢材综合单价',
    priceWarn: '常规热镀锌光伏型钢采购单价典型区间 2.5～12.0 元/kg',
    plantCapacity: '对应装机容量（用于核算单瓦指标）',
    pullCapacity: '从「场地布置容量估算」获取',
    currencyPerKg: '元/kg',
    currencyUnit: '元',
    currencyPerW: '元/W',
    kpiWeight: '含余量总重量',
    kpiCost: '预估总造价',
    kpiSpecific: '单千瓦用钢量',
    totalLength: '型钢汇总净长度',
    netWeight: '净用钢总重量',
    totalWeight: '含余量总用钢重量（kg）',
    totalWeightTon: '含余量总用钢重量（吨）',
    tonUnit: '吨',
    totalCost: '预估总采购成本',
    specificSteel: '折合单千瓦用钢指标',
    specificCost: '折合单瓦支架钢材造价',
    bomTableTitle: '分构件用量与造价明细',
    colRole: '构件',
    colLength: '总长(m)',
    colWeight: '含余量(kg)',
    colCost: '造价(元)',
    invalidInput: '请检查各构件行与全局参数：单位重量 > 0、单根长度 ≥ 0、根数 ≥ 0，损耗余量 [0, 50]%，单价 ≥ 0，装机容量 ≥ 0。',
  },
  en: {
    galvPct: 'Galvanising weight',
    galvPctHelp: 'Hot-dip zinc coating adds about 3%–5% to the net steel weight; applied separately from cutting loss',
    galvWeight: 'Zinc coating weight',
    title: 'Steel Mount BOM Weight & Cost Estimate',
    description:
      'Multi-member structural steel BOM estimator (add/remove posts, main beams, purlins, braces): aggregates net weight, total weight with cutting/galvanizing allowance, procurement cost, and kg/kWp intensity.',
    note: 'Theoretical weights are typical reference values for standard profiles; use mill certificates or national standard tables for final design. Cutting waste and hot-dip galvanizing typically add 3%–5%. Fixed-tilt ground mounts typically use 35–55 t/MWp (35–55 kg/kWp).',
    bomGroup: 'Mounting Steel Member BOM',
    memberTitle: (n: number) => `Member #${n}`,
    roleLabel: 'Member role',
    sectionKey: 'Steel section',
    customOption: 'Custom theoretical weight',
    customWeight: 'Custom kg/m',
    customWeightWarn: 'Typical PV mount section unit weight is 0.5–30 kg/m',
    unitLength: 'Unit length',
    qty: 'Qty',
    qtyUnit: 'pcs',
    addMember: '+ Add Steel Member',
    removeMember: 'Remove member',
    lossMargin: 'Cutting loss allowance',
    lossWarn: 'Typical cutting waste allowance is 0%–10% (enter galvanising separately below)',
    pricePerKg: 'Blended steel unit price',
    priceWarn: 'Typical galvanized PV steel price ranges from 2.5–12.0 CNY/kg',
    plantCapacity: 'Associated PV capacity (for specific metrics)',
    pullCapacity: 'Pull from "Site Layout Capacity"',
    currencyPerKg: 'CNY/kg',
    currencyUnit: 'CNY',
    currencyPerW: 'CNY/W',
    kpiWeight: 'Total Weight',
    kpiCost: 'Total Steel Cost',
    kpiSpecific: 'Specific Steel',
    totalLength: 'Total net steel length',
    netWeight: 'Total net steel weight',
    totalWeight: 'Total steel weight (incl. allowance)',
    totalWeightTon: 'Total steel weight (metric tons)',
    tonUnit: 't',
    totalCost: 'Estimated total procurement cost',
    specificSteel: 'Specific steel consumption',
    specificCost: 'Unit steel cost per watt',
    bomTableTitle: 'BOM Breakdown by Member',
    colRole: 'Member',
    colLength: 'Length(m)',
    colWeight: 'Total(kg)',
    colCost: 'Cost(CNY)',
    invalidInput: 'Check all member rows and global inputs: unit weight > 0, length ≥ 0, qty ≥ 0, allowance [0, 50]%, price ≥ 0, capacity ≥ 0.',
  },
};

export interface SteelMemberInput {
  role: string;
  sectionKey: string;
  customWeight: number;
  unitLength: number;
  qty: number;
}

export interface SteelWeightParams {
  members: SteelMemberInput[];
  lossMargin: number;
  galvPct: number;
  pricePerKg: number;
  plantCapacityKw: number;
}

export interface SteelWeightRow {
  role: string;
  sectionKey: string;
  rowLength: number;
  rowNetKg: number;
  rowTotalKg: number;
  rowCost: number;
}

/**
 * 支架型钢用量与重量（纯函数，供单元测试与界面共用）。
 * 下料损耗与镀锌增重各自只乘一次：total = Σ(net × (1+loss/100) × (1+galvPct/100))。
 */
export function computeSteelWeight(params: SteelWeightParams) {
  const { members, lossMargin, galvPct, pricePerKg, plantCapacityKw } = params;

  const globalValid =
    Number.isFinite(lossMargin) &&
    lossMargin >= 0 &&
    lossMargin <= 50 &&
    Number.isFinite(galvPct) &&
    galvPct >= 0 &&
    galvPct <= 15 &&
    Number.isFinite(pricePerKg) &&
    pricePerKg >= 0 &&
    Number.isFinite(plantCapacityKw) &&
    plantCapacityKw >= 0;
  if (!globalValid) return null;

  const cuttingFactor = 1 + lossMargin / 100;
  const galvFactor = 1 + galvPct / 100;

  const rows: SteelWeightRow[] = [];
  for (const m of members) {
    const activeKey = m.sectionKey === 'custom' || m.sectionKey in SECTIONS ? m.sectionKey : Object.keys(SECTIONS)[0];
    const wPerM = activeKey === 'custom' ? m.customWeight : (SECTIONS[activeKey] ?? 0);
    const validRow =
      Number.isFinite(wPerM) && wPerM > 0 && Number.isFinite(m.unitLength) && m.unitLength >= 0 && Number.isFinite(m.qty) && m.qty >= 0;
    if (!validRow) return null;
    const rowLength = m.unitLength * m.qty;
    const rowNetKg = rowLength * wPerM;
    const rowTotalKg = rowNetKg * cuttingFactor * galvFactor;
    rows.push({
      role: m.role,
      sectionKey: activeKey,
      rowLength,
      rowNetKg,
      rowTotalKg,
      rowCost: rowTotalKg * pricePerKg,
    });
  }

  const totalLength = rows.reduce((s, r) => s + r.rowLength, 0);
  const netWeight = rows.reduce((s, r) => s + r.rowNetKg, 0);
  const totalWeight = rows.reduce((s, r) => s + r.rowTotalKg, 0);
  const totalWeightTons = totalWeight / 1000;
  const totalCost = totalWeight * pricePerKg;
  const kgPerKw = plantCapacityKw > 0 ? totalWeight / plantCapacityKw : null;
  const costPerW = plantCapacityKw > 0 ? totalCost / (plantCapacityKw * 1000) : null;
  // 镀锌层自身重量 = 总重 − 总重/镀锌系数（与“镀锌层重量”标签一致）
  const galvWeight = totalWeight - totalWeight / galvFactor;

  return { rows, totalLength, netWeight, totalWeight, totalWeightTons, totalCost, kgPerKw, costPerW, galvWeight };
}

export default function SteelWeightEstimate() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values } = useSharedValues();
  const { state, setField, setState, reset } = useCalcState('steel-weight', DEFAULTS);
  const { lossMargin, pricePerKg, plantCapacityKw, galvPct } = state;
  const members: BomMember[] = Array.isArray(state.members) && state.members.length > 0 ? state.members : DEFAULT_MEMBERS;

  const updateMember = (idx: number, patch: Partial<BomMember>) => {
    setState((prev) => {
      const list = Array.isArray(prev.members) && prev.members.length > 0 ? prev.members : DEFAULT_MEMBERS;
      return {
        ...prev,
        members: list.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
      };
    });
  };

  const addMember = () => {
    setState((prev) => {
      const list = Array.isArray(prev.members) && prev.members.length > 0 ? prev.members : DEFAULT_MEMBERS;
      return {
        ...prev,
        members: [
          ...list,
          {
            role: locale === 'zh' ? `新增构件 ${list.length + 1}` : `Member ${list.length + 1}`,
            sectionKey: 'C41×41×2.5 C型钢',
            customWeight: 2.21,
            unitLength: 2.0,
            qty: 10,
          },
        ],
      };
    });
  };

  const removeMember = (idx: number) => {
    setState((prev) => {
      const list = Array.isArray(prev.members) && prev.members.length > 0 ? prev.members : DEFAULT_MEMBERS;
      if (list.length <= 1) return prev;
      return {
        ...prev,
        members: list.filter((_, i) => i !== idx),
      };
    });
  };

  const formatRole = (rawRole: string) => DEFAULT_ROLE_LABELS[rawRole]?.[locale] ?? rawRole;

  const result = useMemo(
    () => computeSteelWeight({ members, lossMargin, galvPct, pricePerKg, plantCapacityKw }),
    [members, lossMargin, pricePerKg, plantCapacityKw, galvPct],
  );

  const formatSectionOption = (k: string) => {
    const label = locale === 'en' ? (SECTION_LABELS_EN[k] ?? k) : k;
    return locale === 'en' ? `${label} (${SECTIONS[k]} kg/m)` : `${label}（${SECTIONS[k]} kg/m）`;
  };

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiWeight, value: result.totalWeight.toFixed(1), unit: 'kg', tone: 'good' },
        {
          label: copy.kpiCost,
          value: result.totalCost.toLocaleString(undefined, { maximumFractionDigits: 0 }),
          unit: copy.currencyUnit,
          tone: 'good',
        },
        {
          label: copy.kpiSpecific,
          value: result.kgPerKw !== null ? result.kgPerKw.toFixed(2) : '—',
          unit: result.kgPerKw !== null ? 'kg/kWp' : undefined,
        },
      ]
    : [{ label: copy.kpiWeight, value: '—', unit: 'kg', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.bomGroup}</div>
            {members.map((m, idx) => {
              const activeKey = m.sectionKey === 'custom' || m.sectionKey in SECTIONS ? m.sectionKey : Object.keys(SECTIONS)[0];
              return (
                <div key={idx} className="bom-card">
                  <div className="bom-row">
                    <div className="conduit-wire-col">
                      <div className="field">
                        <label className="field-label" htmlFor={`steel-role-${idx}`}>
                          <span>{copy.memberTitle(idx + 1)} · {copy.roleLabel}</span>
                        </label>
                        <input
                          id={`steel-role-${idx}`}
                          type="text"
                          className="field-input"
                          value={formatRole(m.role)}
                          onChange={(e) => updateMember(idx, { role: e.target.value })}
                        />
                      </div>
                    </div>
                    {members.length > 1 ? (
                      <button
                        type="button"
                        className="calc-remove-btn"
                        title={copy.removeMember}
                        aria-label={copy.removeMember}
                        onClick={() => removeMember(idx)}
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                  <SelectField
                    label={copy.sectionKey}
                    value={activeKey}
                    onChange={(v) => updateMember(idx, { sectionKey: v })}
                    options={[
                      ...Object.keys(SECTIONS).map((k) => ({ value: k, label: formatSectionOption(k) })),
                      { value: 'custom', label: copy.customOption },
                    ]}
                  />
                  <div className={activeKey === 'custom' ? 'calc-row-3col' : 'calc-row-2col'}>
                    {activeKey === 'custom' ? (
                      <NumberField
                        label={copy.customWeight}
                        unit="kg/m"
                        value={m.customWeight}
                        onChange={(v) => updateMember(idx, { customWeight: v })}
                        step={0.01}
                        min={0.01}
                        rangeHint={{ min: 0.5, max: 30, message: copy.customWeightWarn }}
                      />
                    ) : null}
                    <NumberField
                      label={copy.unitLength}
                      unit="m"
                      value={m.unitLength}
                      onChange={(v) => updateMember(idx, { unitLength: v })}
                      step={0.1}
                      min={0}
                    />
                    <NumberField
                      label={copy.qty}
                      unit={copy.qtyUnit}
                      value={m.qty}
                      onChange={(v) => updateMember(idx, { qty: v })}
                      step={1}
                      min={0}
                    />
                  </div>
                </div>
              );
            })}
            <button type="button" className="calc-action-btn" onClick={addMember}>
              {copy.addMember}
            </button>

            <div className="calc-row-2col">
              <NumberField
                label={copy.lossMargin}
                unit="%"
                value={lossMargin}
                onChange={(v) => setField('lossMargin', v)}
                step={0.5}
                min={0}
                max={50}
                rangeHint={{ min: 0, max: 10, message: copy.lossWarn }}
              />
              <NumberField
                label={copy.pricePerKg}
                unit={copy.currencyPerKg}
                value={pricePerKg}
                onChange={(v) => setField('pricePerKg', v)}
                step={0.1}
                min={0}
                rangeHint={{ min: 2.5, max: 12, message: copy.priceWarn }}
              />
            </div>
            <NumberField
              label={copy.plantCapacity}
              unit="kWp"
              value={plantCapacityKw}
              onChange={(v) => setField('plantCapacityKw', v)}
              step={5}
              min={0}
            />
            <PullValueButton
              label={copy.pullCapacity}
              value={values.plantCapacityKw}
              onPull={(v) => setField('plantCapacityKw', Number(v.toFixed(1)))}
              formatValue={(v) => `${v.toFixed(1)} kWp`}
            />
            <NumberField
              label={copy.galvPct}
              unit="%"
              help={copy.galvPctHelp}
              value={galvPct}
              onChange={(v) => setField('galvPct', v)}
              step={0.5}
              min={0}
              max={15}
            />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.totalLength} value={result.totalLength.toFixed(1)} unit="m" />
              <ResultRow label={copy.netWeight} value={result.netWeight.toFixed(1)} unit="kg" />
              <ResultRow label={copy.totalWeight} value={result.totalWeight.toFixed(1)} unit="kg" tone="good" />
              <ResultRow label={copy.galvWeight} value={result.galvWeight.toFixed(1)} unit="kg" />
              <ResultRow label={copy.totalWeightTon} value={result.totalWeightTons.toFixed(3)} unit={copy.tonUnit} />
              <ResultRow
                label={copy.totalCost}
                value={result.totalCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                unit={copy.currencyUnit}
                tone="good"
              />
              {result.kgPerKw !== null ? (
                <ResultRow label={copy.specificSteel} value={result.kgPerKw.toFixed(2)} unit="kg/kWp" />
              ) : null}
              {result.costPerW !== null ? (
                <ResultRow label={copy.specificCost} value={result.costPerW.toFixed(3)} unit={copy.currencyPerW} />
              ) : null}

              <div className="calc-group-label">{copy.bomTableTitle}</div>
              <table className="calc-subtable">
                <thead>
                  <tr>
                    <th>{copy.colRole}</th>
                    <th>{copy.colLength}</th>
                    <th>{copy.colWeight}</th>
                    <th>{copy.colCost}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((r, i) => (
                    <tr key={i}>
                      <td>{formatRole(r.role) || r.sectionKey}</td>
                      <td>{r.rowLength.toFixed(1)}</td>
                      <td>{r.rowTotalKg.toFixed(1)}</td>
                      <td>{r.rowCost.toFixed(0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <>
              <ResultRow label={copy.totalWeight} value="—" unit="kg" tone="bad" />
              <ResultMessage tone="bad">{copy.invalidInput}</ResultMessage>
            </>
          )
        }
      />
    </CalcPage>
  );
}
