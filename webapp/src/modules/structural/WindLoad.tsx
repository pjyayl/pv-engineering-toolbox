import { useEffect, useMemo } from 'react';
import { CalcPage, CalcGrid, CalcKpiItem, ResultRow, ResultMessage } from '../../components/CalcPanel';
import { NumberField, SelectField, PullValueButton } from '../../components/fields';
import WindDirectionDiagram from '../../components/visuals/WindDirectionDiagram';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const AREA_PRESETS = [
  { id: '182-54', area: 1.95, zh: '182-54片 (1.95 m²)', en: '182-54c (1.95 m²)' },
  { id: '182-72', area: 2.58, zh: '182-72片 (2.58 m²)', en: '182-72c (2.58 m²)' },
  { id: '210r-66', area: 2.7, zh: '210R-66片 (2.70 m²)', en: '210R-66c (2.70 m²)' },
  { id: '210-66', area: 3.1, zh: '210-66片 (3.10 m²)', en: '210-66c (3.10 m²)' },
] as const;

type TerrainCategory = 'A' | 'B' | 'C' | 'D';

function computeGbMuZ(terrain: TerrainCategory, heightZ: number): number {
  switch (terrain) {
    case 'A':
      return 1.284 * Math.pow(Math.max(5, heightZ) / 10, 0.24);
    case 'B':
      return 1.0 * Math.pow(Math.max(10, heightZ) / 10, 0.3);
    case 'C':
      return 0.544 * Math.pow(Math.max(15, heightZ) / 10, 0.44);
    case 'D':
      return 0.262 * Math.pow(Math.max(30, heightZ) / 10, 0.6);
  }
}

const DEFAULTS = {
  windSpeed: 30,
  muZMode: 'auto' as 'auto' | 'manual',
  terrain: 'B' as TerrainCategory,
  heightZ: 10,
  muZ: 1.0,
  muS: 1.3,
  cpi: -0.2,
  betaZ: 1.0,
  structType: 'envelope' as 'envelope' | 'main',
  betaGz: 1.7,
  loadDir: 'uplift' as 'uplift' | 'downward',
  gammaQStr: '1.5',
  panelArea: 2.58,
  ratedWindPa: 2400,
};

const COPY = {
  zh: {
    cpi: '内压系数 Cpi',
    cpiHelp: '封闭建筑屋面取 −0.2～0（负值为风吸叠加），开敞/自由站立取 0',
    muSNet: '净体型系数（μs + Cpi）',
    wkNet: '净风压（含内压）',
    title: '风荷载计算',
    description:
      '按《建筑结构荷载规范》GB 50009 估算光伏支架与组件承受的风荷载标准值与设计值（wk = βz·μz·μs·w0），支持地貌类别 A/B/C/D 与高度 z 自动计算 μz，并与组件机械荷载等级校核。内压系数 Cpi 通过净体型系数（μs+Cpi）计入净风压，设计值、合力与校核均按净风压计算（负值取绝对值）。',
    note: '地貌自动模式下按 GB 50009-2012 功率指数公式计算高度变化系数 μz（A 类海面/海岸、B 类田野/乡村、C 类密集市区、D 类高层密集区）；GB 55001-2021 起风荷载分项系数一般取 1.5（旧规范 1.4）。内压 Cpi 为负表示风吸叠加，净系数绝对值随 |Cpi| 增大而增大，必须计入校核。算出的 wk 已同步可供配重压块反算使用。',
    areaPresets: '常见组件受风面积预设',
    windSpeed: '基本风速 v0（10m高, 50年一遇）',
    muZMode: '高度变化系数 μz 取值方式',
    muZAuto: '按地貌与高度自动计算',
    muZManual: '手动输入 μz',
    terrain: '地貌粗糙度类别',
    terrainA: 'A 类（近海海面/海岸/沙漠）',
    terrainB: 'B 类（田野/乡村/丛林/低矮村镇）',
    terrainC: 'C 类（有密集建筑群的城市市区）',
    terrainD: 'D 类（有密集高大建筑群的大城市中心）',
    heightZ: '支架/屋面离地高度 z',
    muZ: '风压高度变化系数 μz',
    muZComputed: '计算高度变化系数 μz（GB 50009）',
    muZHelp: '参照地貌类别 A/B/C/D 及安装高度查表取值',
    muS: '风荷载体型系数 |μs|',
    muSHelp: '与阵列倾角、位置（边列/中间列）相关，典型 1.2～2.0',
    betaZ: '风振系数 βz',
    loadDir: '校核工况方向（说明）',
    dirUplift: '风吸力（上掀工况，校核组件背面测试等级）',
    dirDownward: '风压力（下压工况，校核组件正面测试等级）',
    dirHint:
      '本模块按输入的 |μs| 校核单一工况，不随工况方向切换改变结果。风吸（上掀）与风压（下压）的体型系数符号/数值不同，需分别输入对应的 |μs| 各自校核：上掀工况取背面吸力型体系数并与背面额定荷载比较，下压工况取正面压力型体系数并与正面额定荷载比较。',
    gammaQ: '风荷载分项系数 γQ',
    gamma15: '1.5（GB 55001-2021 通用规范）',
    gamma14: '1.4（GB 50009-2012 参考）',
    panelArea: '单组件（或计算单元）迎风面积',
    pullArea: '从「组件面积与功率密度」获取组件面积',
    ratedWindPa: '组件额定风荷载（测试等级）',
    ratedWindHelp: '常规 IEC 61215 背面风吸测试多为 2400 Pa，正面多为 2400/5400 Pa',
    w0: '基本风压 w0',
    wk: '风荷载标准值 wk',
    wkPa: '标准值等效压强（Pa）',
    wDesign: '风荷载设计值 wd = γQ·|wk_net|（含内压）',
    cpiDelta: '内压增量贡献（含 Cpi 相对不含）',
    force: '单元风荷载合力标准值 Fk',
    forceDesign: '单元风荷载合力设计值 Fd',
    moduleCheck: '组件风载等级校核（wd vs 额定值）',
    margin: '安全余量',
    kpiWk: '风荷载标准值 wk',
    kpiFd: '合力设计值 Fd',
    kpiCheck: '组件风载校核',
    upliftTag: '上掀吸力',
    downTag: '下压风荷载',
    pass: '满足',
    fail: '超限',
    failMsg: '风荷载设计值超过所选组件额定测试等级，建议改用高风载加强型组件、减小支架悬挑或加密压块/导轨固定点。',
    invalidMsg: '请检查输入：风速、高度 z 与体型系数不能为负，μz、βz、迎风面积与额定荷载须大于 0，Cpi 须在 [-1, 1] 且 μs+Cpi > 0。',
    windLabel: 'wind',
  },
  en: {
    cpi: 'Internal pressure coefficient Cpi',
    cpiHelp: 'Enclosed roofs −0.2 to 0 (negative adds suction); open structures use 0',
    muSNet: 'Net shape coefficient (μs + Cpi)',
    wkNet: 'Net wind pressure incl. internal',
    title: 'Wind Load Calculation',
    description:
      'Estimates characteristic and ultimate design wind loads on a PV structure (wk = βz·μz·μs·w0) per GB 50009, with auto μz from terrain category A/B/C/D and height z, plus module rating verification. The internal coefficient Cpi enters via the net shape coefficient (μs+Cpi); design value, resultant force and the rating check use the net wind pressure (absolute value).',
    note: 'Auto mode calculates height variation coefficient μz via GB 50009-2012 power-law formulas (A coastal, B open/rural, C urban, D dense high-rise). Partial load factor γQ is 1.5 under GB 55001-2021 (1.4 under GB 50009-2012). A negative Cpi adds suction and enlarges the net coefficient magnitude — it must be included in the check. Computed wk is synced for Ballast Weight.',
    areaPresets: 'Common module windward area presets',
    windSpeed: 'Basic wind speed v0 (10m height, 50-yr return)',
    muZMode: 'Height variation coeff. μz mode',
    muZAuto: 'Auto from Terrain & Height z',
    muZManual: 'Manual μz input',
    terrain: 'Terrain roughness category',
    terrainA: 'Category A (Coastal / Sea / Open Desert)',
    terrainB: 'Category B (Open Field / Rural / Scattered Towns)',
    terrainC: 'Category C (Urban Area with Dense Buildings)',
    terrainD: 'Category D (City Center with High-Rise Clusters)',
    heightZ: 'Mounting / roof height above ground z',
    muZ: 'Height variation coefficient μz',
    muZComputed: 'Computed height coeff. μz (GB 50009)',
    muZHelp: 'Look up by terrain category A/B/C/D and mounting height',
    muS: 'Wind load shape coefficient |μs|',
    muSHelp: 'Depends on array tilt and row position (edge/middle), typically 1.2–2.0',
    betaZ: 'Wind vibration coefficient βz',
    loadDir: 'Check condition (note)',
    dirUplift: 'Wind uplift (suction, check rear rating)',
    dirDownward: 'Wind pressure (downward, check front rating)',
    dirHint:
      'This module checks one condition using the |μs| you enter — switching the condition does not change the result. Uplift (suction) and downward pressure use different shape coefficients, so run them separately: enter the rear suction |μs| and compare with the rear rating for uplift, then the front pressure |μs| and compare with the front rating for downward pressure.',
    gammaQ: 'Wind load partial factor γQ',
    gamma15: '1.5 (GB 55001-2021)',
    gamma14: '1.4 (GB 50009-2012)',
    panelArea: 'Windward area per module (or calculation unit)',
    pullArea: 'Pull module area from "Module Area & Power Density"',
    ratedWindPa: 'Module rated wind test load',
    ratedWindHelp: 'IEC 61215 rear uplift rating is typically 2400 Pa (front 2400/5400 Pa)',
    w0: 'Basic wind pressure w0',
    wk: 'Characteristic wind pressure wk',
    wkPa: 'Characteristic pressure (Pa)',
    wDesign: 'Ultimate design wd = γQ·|wk_net| (incl. internal)',
    cpiDelta: 'Internal-pressure increment vs no-Cpi case',
    force: 'Characteristic resultant wind force Fk',
    forceDesign: 'Ultimate design wind force Fd',
    moduleCheck: 'Module wind-rating check (wd vs rated)',
    margin: 'Safety margin',
    kpiWk: 'Characteristic wk',
    kpiFd: 'Design Force Fd',
    kpiCheck: 'Module Rating',
    upliftTag: 'Uplift',
    downTag: 'Downward',
    pass: 'Pass',
    fail: 'Exceeded',
    failMsg:
      'Ultimate design wind pressure exceeds the module rated wind test load — consider reinforced modules, tighter clamp spacing, or reduced cantilever.',
    invalidMsg: 'Check inputs: wind speed, height z, and μs must be ≥ 0; μz, βz, area, and rated wind load must be > 0; Cpi in [-1, 1] and μs+Cpi > 0.',
    windLabel: 'wind',
  },
};

export interface WindLoadParams {
  windSpeed: number;
  muZMode: 'auto' | 'manual';
  terrain: TerrainCategory;
  heightZ: number;
  muZ: number;
  muS: number;
  cpi: number;
  betaZ: number;
  structType: 'envelope' | 'main';
  betaGz: number;
  gammaQStr: string;
  panelArea: number;
  ratedWindPa: number;
}

/**
 * 风荷载标准值/设计值（纯函数）。
 * 计算口径：wk = β_eff · μz · |μs| · w0 —— 本模块只做单一工况（按输入的 μs 绝对值）校核，
 * 风吸（上掀）与风压（下压）需分别输入对应 μs 各自校核，loadDir 不参与计算。
 * 内压系数 Cpi 计入净体型系数（μs + Cpi）并参与设计值与等级校核；Cpi 为负（风吸叠加）时按绝对值计入。
 */
export function computeWindLoad(p: WindLoadParams) {
  const { windSpeed, muZMode, terrain, heightZ, muZ, muS, cpi, betaZ, structType, betaGz, gammaQStr, panelArea, ratedWindPa } = p;

  // 组件/压块/檩条属围护结构，按 GB 50009 8.1.1-2 用阵风系数 βgz；支架主体结构用风振系数 βz
  const betaEff = structType === 'envelope' ? betaGz : betaZ;
  const effectiveMuZ = muZMode === 'auto' ? (Number.isFinite(heightZ) && heightZ >= 0 ? computeGbMuZ(terrain, heightZ) : NaN) : muZ;
  const gammaQ = parseFloat(gammaQStr);
  const isValid =
    Number.isFinite(windSpeed) &&
    windSpeed >= 0 &&
    Number.isFinite(effectiveMuZ) &&
    effectiveMuZ > 0 &&
    Number.isFinite(muS) &&
    muS >= 0 &&
    Number.isFinite(cpi) &&
    cpi >= -1 &&
    cpi <= 1 &&
    Number.isFinite(betaZ) &&
    betaZ > 0 &&
    (structType === 'main' || (Number.isFinite(betaGz) && betaGz > 0)) &&
    Number.isFinite(gammaQ) &&
    gammaQ > 0 &&
    Number.isFinite(panelArea) &&
    panelArea > 0 &&
    Number.isFinite(ratedWindPa) &&
    ratedWindPa > 0 &&
    muS + cpi > 0;

  if (!isValid) return null;

  const w0 = (windSpeed * windSpeed) / 1600;
  const wk = betaEff * effectiveMuZ * muS * w0;
  const muSNet = muS + cpi;
  const wkNet = betaEff * effectiveMuZ * muSNet * w0;
  const wkPa = wk * 1000;
  // 设计值、合力与额定校核均按含内压的净风压计算，负值（风吸叠加）取绝对值计入
  const wDesign = gammaQ * Math.abs(wkNet);
  const wDesignPa = wDesign * 1000;
  const force = Math.abs(wkNet) * panelArea;
  const forceDesign = wDesign * panelArea;
  const forceKgf = (force * 1000) / 9.8;
  const pass = wDesignPa <= ratedWindPa;
  const marginPct = ((ratedWindPa - wDesignPa) / ratedWindPa) * 100;
  // 内压增量（标准值口径）：|wk_net| − wk，Cpi=0 时为 0
  const cpiDeltaKpa = Math.abs(wkNet) - wk;
  return { effectiveMuZ, w0, wk, wkPa, wDesign, wDesignPa, force, forceDesign, forceKgf, pass, marginPct, muSNet, wkNet, cpiDeltaKpa };
}

export default function WindLoad() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values, setValue } = useSharedValues();
  const { state, setField, reset } = useCalcState('wind-load', DEFAULTS);
  const { windSpeed, muZMode, terrain, heightZ, muZ, muS, betaZ, structType, betaGz, gammaQStr, panelArea, ratedWindPa, cpi } = state;

  const result = useMemo(
    () =>
      computeWindLoad({
        windSpeed,
        muZMode,
        terrain,
        heightZ,
        muZ,
        muS,
        cpi,
        betaZ,
        structType,
        betaGz,
        gammaQStr,
        panelArea,
        ratedWindPa,
      }),
    [windSpeed, muZMode, terrain, heightZ, muZ, muS, cpi, betaZ, structType, betaGz, gammaQStr, panelArea, ratedWindPa],
  );

  useEffect(() => {
    setValue('designWindKpa', result && Number.isFinite(result.wk) ? result.wk : null);
  }, [result, setValue]);

  const kpis: CalcKpiItem[] = [
    { label: copy.kpiWk, value: result ? result.wk.toFixed(3) : '—', unit: result ? 'kN/m²' : undefined, tone: result ? 'good' : 'bad' },
    { label: copy.kpiFd, value: result ? result.forceDesign.toFixed(2) : '—', unit: result ? 'kN' : undefined },
    {
      label: copy.kpiCheck,
      value: result ? (result.pass ? `${copy.pass} (${result.marginPct.toFixed(0)}%)` : copy.fail) : '—',
      tone: result ? (result.pass ? 'good' : 'bad') : 'bad',
    },
  ];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <div className="calc-diagram-wrap">
        <WindDirectionDiagram
          labels={{
            w0: `w0=${result ? result.w0.toFixed(3) : '-'} kN/m²`,
            wk: `wk=${result ? result.wk.toFixed(3) : '-'} kN/m²`,
            force: `F=${result ? result.force.toFixed(2) : '-'} kN`,
            wind: copy.windLabel,
          }}
        />
      </div>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <NumberField
              label={copy.windSpeed}
              unit="m/s"
              value={windSpeed}
              onChange={(v) => setField('windSpeed', v)}
              step={0.5}
              min={0}
              rangeHint={{ min: 15, max: 55, message: locale === 'en' ? 'Basic wind speed is typically 15–55 m/s' : '基本风速通常在 15～55 m/s 之间' }}
            />
            <div className="field">
              <label className="field-label">
                <span>{copy.muZMode}</span>
              </label>
              <div className="segmented-control">
                <button
                  type="button"
                  className={`segmented-btn ${muZMode === 'auto' ? 'active' : ''}`}
                  onClick={() => setField('muZMode', 'auto')}
                >
                  {copy.muZAuto}
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${muZMode === 'manual' ? 'active' : ''}`}
                  onClick={() => setField('muZMode', 'manual')}
                >
                  {copy.muZManual}
                </button>
              </div>
            </div>
            {muZMode === 'auto' ? (
              <>
                <SelectField
                  label={copy.terrain}
                  value={terrain}
                  onChange={(v) => setField('terrain', v as TerrainCategory)}
                  options={[
                    { value: 'A', label: copy.terrainA },
                    { value: 'B', label: copy.terrainB },
                    { value: 'C', label: copy.terrainC },
                    { value: 'D', label: copy.terrainD },
                  ]}
                />
                <NumberField
                  label={copy.heightZ}
                  unit="m"
                  value={heightZ}
                  onChange={(v) => setField('heightZ', v)}
                  step={0.5}
                  min={0}
                  rangeHint={{ min: 1, max: 100, message: locale === 'en' ? 'Mounting height z is typically 1–100 m' : '离地安装高度 z 通常在 1～100 m 之间' }}
                />
              </>
            ) : (
              <NumberField
                label={copy.muZ}
                value={muZ}
                onChange={(v) => setField('muZ', v)}
                step={0.05}
                min={0.1}
                help={copy.muZHelp}
                rangeHint={{ min: 0.5, max: 2.5, message: locale === 'en' ? 'Height coefficient μz is typically 0.5–2.5' : '高度变化系数 μz 通常在 0.5～2.5 之间' }}
              />
            )}
            <NumberField
              label={copy.muS}
              value={muS}
              onChange={(v) => setField('muS', v)}
              step={0.05}
              min={0}
              help={copy.muSHelp}
              rangeHint={{
                min: 1.0,
                max: 2.2,
                message:
                  locale === 'en'
                    ? 'Shape coefficient is typically 1.0–2.2 — please verify this value'
                    : '体型系数通常在 1.0～2.2 之间，超出该范围请核实取值',
              }}
            />
            <NumberField
              label={copy.cpi}
              help={copy.cpiHelp}
              value={cpi}
              onChange={(v) => setField('cpi', v)}
              step={0.05}
              min={-1}
              max={1}
              rangeHint={{ min: -0.5, max: 0.2, message: copy.cpiHelp }}
            />
            <SelectField
              label={locale === 'en' ? 'Structure type (GB 50009 8.1.1)' : '结构类型（GB 50009 8.1.1）'}
              value={structType}
              onChange={(v) => setField('structType', v as 'envelope' | 'main')}
              options={[
                { value: 'envelope', label: locale === 'en' ? 'Envelope — module / clamp / purlin (βgz)' : '围护结构——组件/压块/檩条（βgz）' },
                { value: 'main', label: locale === 'en' ? 'Main structure — support frame (βz)' : '主体结构——支架（βz）' },
              ]}
              help={
                locale === 'en'
                  ? 'Envelope components use the gust factor βgz; main structures use the wind-vibration coefficient βz'
                  : '围护构件按阵风系数 βgz 取值，主体结构按风振系数 βz 取值；两者不可混用'
              }
            />
            {structType === 'envelope' ? (
              <NumberField
                label={locale === 'en' ? 'Gust factor βgz' : '阵风系数 βgz'}
                value={betaGz}
                onChange={(v) => setField('betaGz', v)}
                step={0.02}
                min={1}
                max={4}
                help={
                  locale === 'en'
                    ? 'GB 50009 Table 8.6.1: about 1.6 (A, 15 m), 1.7 (B, 10 m), 2.1 (C, 10 m), 2.8 (D, 10 m) — look up by terrain and height'
                    : 'GB 50009 表 8.6.1：A 类 15 m 约 1.6、B 类 10 m 约 1.7、C 类 10 m 约 2.1、D 类 10 m 约 2.8，按地貌与高度查表'
                }
                rangeHint={{ min: 1.4, max: 3.2, message: locale === 'en' ? 'βgz is typically 1.6–2.8' : '阵风系数通常 1.6～2.8' }}
              />
            ) : (
              <NumberField
                label={copy.betaZ}
                value={betaZ}
                onChange={(v) => setField('betaZ', v)}
                step={0.05}
                min={0.5}
                rangeHint={{ min: 1.0, max: 2.0, message: locale === 'en' ? 'Wind vibration coefficient βz is typically 1.0–2.0' : '风振系数 βz 通常在 1.0～2.0 之间' }}
              />
            )}
            <div className="field">
              <div className="field-label">
                <span>{copy.loadDir}</span>
              </div>
              <div className="field-help">{copy.dirHint}</div>
            </div>
            <SelectField
              label={copy.gammaQ}
              value={gammaQStr}
              onChange={(v) => setField('gammaQStr', v)}
              options={[
                { value: '1.5', label: copy.gamma15 },
                { value: '1.4', label: copy.gamma14 },
              ]}
            />
            <div className="calc-group-label">{copy.areaPresets}</div>
            <div className="preset-bar">
              {AREA_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn ${Math.abs(panelArea - p.area) < 0.01 ? 'active' : ''}`}
                  onClick={() => setField('panelArea', p.area)}
                >
                  {locale === 'en' ? p.en : p.zh}
                </button>
              ))}
            </div>
            <NumberField
              label={copy.panelArea}
              unit="m²"
              value={panelArea}
              onChange={(v) => setField('panelArea', v)}
              step={0.01}
              min={0.1}
              rangeHint={{ min: 0.5, max: 10, message: locale === 'en' ? 'Single-module or unit windward area is typically 0.5–10 m²' : '单组件或计算单元迎风面积通常在 0.5～10 m² 之间' }}
            />
            <PullValueButton
              label={copy.pullArea}
              value={values.moduleAreaM2}
              onPull={(v) => setField('panelArea', Math.round(v * 1000) / 1000)}
              formatValue={(v) => `${v.toFixed(2)} m²`}
            />
            <NumberField
              label={copy.ratedWindPa}
              unit="Pa"
              value={ratedWindPa}
              onChange={(v) => setField('ratedWindPa', v)}
              step={100}
              min={200}
              help={copy.ratedWindHelp}
              rangeHint={{ min: 1200, max: 6000, message: locale === 'en' ? 'Module wind test load is typically 1200–6000 Pa' : '组件风载测试等级通常在 1200～6000 Pa 之间' }}
            />
          </>
        }
        results={
          result ? (
            <>
              {muZMode === 'auto' ? <ResultRow label={copy.muZComputed} value={result.effectiveMuZ.toFixed(3)} /> : null}
              <ResultRow label={copy.w0} value={result.w0.toFixed(4)} unit="kN/m²" />
              <ResultRow label={copy.muSNet} value={result.muSNet.toFixed(2)} />
              <ResultRow label={copy.wkNet} value={Math.abs(result.wkNet).toFixed(4)} unit="kN/m²" tone={result.wkNet < 0 ? 'warn' : 'default'} />
              <ResultRow
                label={copy.cpiDelta}
                value={result.cpiDeltaKpa.toFixed(4)}
                unit="kN/m²"
                tone="default"
              />
              <ResultRow label={copy.wk} value={result.wk.toFixed(4)} unit="kN/m²" tone="good" />
              <ResultRow label={copy.wkPa} value={result.wkPa.toFixed(0)} unit="Pa" />
              <ResultRow label={copy.wDesign} value={`${result.wDesign.toFixed(4)} (${result.wDesignPa.toFixed(0)} Pa)`} unit="kN/m²" />
              <ResultRow label={copy.force} value={`${result.force.toFixed(3)} (${result.forceKgf.toFixed(1)} kgf)`} unit="kN" tone="good" />
              <ResultRow label={copy.forceDesign} value={result.forceDesign.toFixed(3)} unit="kN" />
              <ResultRow
                label={copy.moduleCheck}
                value={`${result.pass ? copy.pass : copy.fail} (${copy.margin} ${result.marginPct.toFixed(1)}%)`}
                tone={result.pass ? 'good' : 'bad'}
              />
              {!result.pass ? <ResultMessage tone="bad">{copy.failMsg}</ResultMessage> : null}
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}
