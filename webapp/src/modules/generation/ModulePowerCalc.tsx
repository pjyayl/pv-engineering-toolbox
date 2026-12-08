import React, { useEffect, useMemo, useState } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { cellDatabase } from './cellDatabase';
import { useSharedValues } from '../../state/sharedValues';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const CUSTOM_PRESETS_KEY = 'pv-toolbox:custom-cells';

const MODULE_TYPE_EN: Record<string, string> = {
  双面双玻: 'Bifacial Dual-Glass',
  '双面双玻(0BB)': 'Bifacial Dual-Glass (0BB)',
  单面双玻: 'Monofacial Dual-Glass',
  '单面双玻(0BB)': 'Monofacial Dual-Glass (0BB)',
  '单面双玻(BC)': 'Monofacial Dual-Glass (BC)',
  '双面双玻(BC)': 'Bifacial Dual-Glass (BC)',
  单玻: 'Single-Glass',
  黑色单玻组件: 'All-Black Single-Glass',
  黑色单面双玻组件: 'All-Black Monofacial Dual-Glass',
  黑色双面双玻组件: 'All-Black Bifacial Dual-Glass',
  黑色双面双玻: 'All-Black Bifacial Dual-Glass',
  透明组件: 'Transparent Module',
  轻质柔性组件: 'Lightweight Flexible',
};

const CELL_COUNT_PRESETS = [
  { eqCells: 54, zh: '108半片 (54整片)', en: '108 half-cut (54 eq.)' },
  { eqCells: 60, zh: '120半片 (60整片)', en: '120 half-cut (60 eq.)' },
  { eqCells: 66, zh: '132半片 (66整片)', en: '132 half-cut (66 eq.)' },
  { eqCells: 72, zh: '144半片 (72整片)', en: '144 half-cut (72 eq.)' },
  { eqCells: 78, zh: '156半片 (78整片)', en: '156 half-cut (78 eq.)' },
] as const;

const WAFER_PRESETS = [
  { id: 'm10', w: 182, h: 182, areaFactor: 99.5, label: '182×182 (M10)' },
  { id: 'm10r', w: 182.2, h: 183.75, areaFactor: 99.6, label: '182.2×183.75' },
  { id: 'g12r', w: 182.2, h: 210, areaFactor: 99.8, label: '182.2×210 (G12R)' },
  { id: 'g12', w: 210, h: 210, areaFactor: 99.9, label: '210×210 (G12)' },
] as const;

const TECH_CUSTOM_PRESETS = [
  { id: 'perc', eff: 23.4, ctm: 98.5, bifacial: true, label: 'PERC' },
  { id: 'topcon', eff: 25.6, ctm: 99.0, bifacial: true, label: 'TOPCon' },
  { id: 'hjt', eff: 26.0, ctm: 98.0, bifacial: true, label: 'HJT' },
  { id: 'bc', eff: 26.5, ctm: 99.8, bifacial: false, label: 'BC' },
] as const;

interface SavedCustomPreset {
  id: string;
  name: string;
  customCellW: number;
  customCellH: number;
  areaFactor: number;
  powerInputMode: 'efficiency' | 'manual';
  customEfficiency: number;
  manualCellPower: number;
  customCtm: number;
  isBifacialCustom: boolean;
  cellCount: number;
}

function loadSavedPresets(): SavedCustomPreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedCustomPreset =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.customCellW === 'number' &&
        typeof item.customCellH === 'number'
    );
  } catch {
    return [];
  }
}

const FIRST_ROW = cellDatabase[0];
const DEFAULTS = {
  calcMode: 'database' as 'database' | 'custom',
  size: FIRST_ROW[0],
  type: FIRST_ROW[1],
  efficiency: FIRST_ROW[2],
  moduleType: FIRST_ROW[4],
  customCellW: 182.2,
  customCellH: 183.75,
  areaFactor: 99.6,
  powerInputMode: 'efficiency' as 'efficiency' | 'manual',
  customEfficiency: 25.8,
  manualCellPower: 8.6,
  customCtm: 99.2,
  isBifacialCustom: true,
  cellCount: 72,
  bifacialMode: 'direct' as 'direct' | 'bnpi',
  bifacialGain: 10,
  bifaciality: 80,
  rearIrradiance: 135,
};

const COPY = {
  zh: {
    title: '组件功率计算（CTM 法）',
    description:
      '支持「预设库查表」与「自由参数自定义」双模式：按电池尺寸、有效面积、效率与 CTM 系数计算组件 STC 功率、CTM 封装损益、5W 功率档位及冲刺下一档所需 Δη / ΔCTM，并支持 BNPI 双面功率与效率敏感性分析。',
    note: '数据库中单片功率为完整电池片（未切半）的参考功率（144 半片 = 72 整片，132 半片 = 66 整片）。自由参数模式下可按 STC 公式 P_cell = 面积(m²) × 1000 × η% 自动计算，也可手动输入单片功率与 CTM 值并保存个人常用配方至本地浏览器。BNPI 标准参考背面辐照度 135 W/m²。算出的标称功率已自动同步至下游计算器。',
    modeDb: '预设库查表',
    modeCustom: '自由参数自定义',
    customizeBtn: '基于当前预设自定义 →',
    size: '电池片尺寸',
    type: '电池片类型',
    efficiency: '电池片效率',
    moduleType: '组件版型',
    waferPresetLabel: '硅片尺寸快捷预设',
    cellW: '电池片宽度',
    cellH: '电池片高度',
    areaFactor: '有效面积系数（倒角折算）',
    areaFactorHelp: '直角硅片取 100%，常规倒角/切角硅片约 99.0%～99.8%',
    areaFactorWarn: '有效面积系数典型取值 98%～100%',
    techPresetLabel: '工艺路线参考 & 0BB 辅助',
    obbHelper: '0BB (+0.6% CTM)',
    powerModeAuto: '按效率自动算单片功率',
    powerModeManual: '手动输入单片功率',
    customEfficiency: '电池片效率 η',
    customEffWarn: '常规晶硅电池片量产效率一般为 20%～28%',
    manualCellPower: '手动单片整片功率',
    customCtm: 'CTM 封装系数',
    customCtmWarn: '常规组件 CTM 通常在 92%～103% 之间',
    customBifacialToggle: '组件类型（是否计入背面双面增益）',
    customBifacialYes: '双面组件（计入背面增益）',
    customBifacialNo: '单面组件（仅正面功率）',
    savedPresetsLabel: '自定义配方管理（本地保存）',
    presetNamePlaceholder: '输入配方名称（留空则自动命名）',
    savePresetBtn: '保存为常用配方',
    deletePresetTitle: '删除该配方',
    cellCountPreset: '常见半片版型预设（自动折算等效整片数）',
    cellCount: '等效整片电池数量',
    cellCountHelp: '144半片 = 72整片，132半片 = 66整片，108半片 = 54整片',
    cellCountWarn: '常规晶体硅组件等效整片数量一般为 36～96 片（对应 72～192 半片），请确认未直接填入半片总数',
    bifacialModeLabel: '双面增益计算方式',
    bifacialDirect: '直接背面增益 (%)',
    bifacialBnpi: 'BNPI 标准 (φ × G_rear)',
    bifacialGain: '背面增益参考',
    bifacialGainWarn: '常规双面组件背面实际增益一般为 0%～25%',
    bifaciality: '双面率 φ',
    bifacialityWarn: 'PERC 双面率约 70%，TOPCon 约 80%～85%，HJT 约 85%～90%',
    rearIrradiance: '背面辐照度 G_rear',
    rearIrradianceWarn: 'IEC BNPI 标准测试条件取 135 W/m²，现场实测通常 50～250 W/m²',
    kpiNameplate: '正面标称功率',
    kpiBin: '5W 功率档位',
    kpiBifacial: '双面等效功率',
    kpiCtmDelta: 'CTM 封装损益',
    cellAreaCm2: '单片电池有效面积',
    impliedEff: '反算电池片效率 η',
    cellPower: '单片整片功率',
    ctm: 'CTM 值',
    ctmDelta: 'CTM 封装功率损益 ΔP',
    cellCountResult: '等效整片数',
    cellUnit: '片',
    activeArea: '电池片有效总面积',
    modulePower: '组件正面标称功率（STC）',
    binLabel: '对应 5W 分档铭牌',
    nextBinGap: (nextW: number) => `距下一档（${nextW} W）功率差`,
    nextBinReq: (nextW: number) => `升至 ${nextW} W 所需 ΔCTM / Δη`,
    bifacialPower: (mode: string, gainPct: number) =>
      mode === 'bnpi' ? `BNPI 双面等效功率 (+${gainPct.toFixed(1)}%)` : `计入背面增益等效功率 (+${gainPct.toFixed(1)}%)`,
    sensitivityTitle: '电池片效率敏感性分析（±0.2% 档位推演）',
    colDelta: '效率偏移',
    colEff: '效率 (%)',
    colCellW: '单片 (W)',
    colModW: '组件 (W)',
    colBinW: '5W 档位',
    baseTag: '基准',
    invalidInput: '请输入有效的正数参数：电池尺寸 > 0、面积系数 (0, 100]、效率 > 0、单片功率 > 0、CTM > 0、整片数 > 0。',
  },
  en: {
    title: 'Module Power (CTM Method)',
    description:
      'Supports both Database Lookup and Custom Cell & CTM modes: computes STC nameplate wattage, CTM packaging gain/loss ΔP, 5W power binning with ΔCTM/Δη gap to the next bin, BNPI bifacial output, and an efficiency sensitivity table.',
    note: 'Database per-cell wattage is for one full (uncut) cell (144 half-cut = 72 eq. full cells). Custom mode computes P_cell = Area(m²) × 1000 × η% or accepts direct cell wattage, and lets you save custom recipes to localStorage. BNPI standard uses 135 W/m² rear irradiance. Computed power syncs automatically downstream.',
    modeDb: 'Database Lookup',
    modeCustom: 'Custom Cell & CTM',
    customizeBtn: 'Customize from Current Preset →',
    size: 'Cell size',
    type: 'Cell technology',
    efficiency: 'Cell efficiency',
    moduleType: 'Module variant',
    waferPresetLabel: 'Wafer dimension presets',
    cellW: 'Cell width',
    cellH: 'Cell height',
    areaFactor: 'Effective area factor (chamfer)',
    areaFactorHelp: 'Full square = 100%; chamfered wafers typically 99.0%–99.8%',
    areaFactorWarn: 'Effective area factor is typically 98%–100%',
    techPresetLabel: 'Technology baseline & 0BB helper',
    obbHelper: '0BB (+0.6% CTM)',
    powerModeAuto: 'Auto from Efficiency (η%)',
    powerModeManual: 'Manual Cell Wattage (W)',
    customEfficiency: 'Cell efficiency η',
    customEffWarn: 'Commercial c-Si cell efficiency is typically 20%–28%',
    manualCellPower: 'Manual full-cell wattage',
    customCtm: 'CTM packaging ratio',
    customCtmWarn: 'Typical module CTM ratio ranges from 92%–103%',
    customBifacialToggle: 'Module structure (bifacial rear gain)',
    customBifacialYes: 'Bifacial (include rear gain)',
    customBifacialNo: 'Monofacial (front STC only)',
    savedPresetsLabel: 'Saved custom recipes (localStorage)',
    presetNamePlaceholder: 'Recipe name (auto-generated if blank)',
    savePresetBtn: 'Save Custom Preset',
    deletePresetTitle: 'Delete preset',
    cellCountPreset: 'Common half-cut layout presets (equivalent full cells)',
    cellCount: 'Equivalent full-cell count',
    cellCountHelp: '144 half-cut = 72 eq., 132 = 66 eq., 108 = 54 eq.',
    cellCountWarn: 'Equivalent full-cell count is typically 36–96 (72–192 half-cut pieces)',
    bifacialModeLabel: 'Bifacial calculation mode',
    bifacialDirect: 'Direct Rear Gain (%)',
    bifacialBnpi: 'BNPI (φ × G_rear)',
    bifacialGain: 'Direct rear-side gain',
    bifacialGainWarn: 'Typical field bifacial gain is 0%–25%',
    bifaciality: 'Bifaciality factor φ',
    bifacialityWarn: 'Typical φ: PERC ~70%, TOPCon 80%–85%, HJT 85%–90%',
    rearIrradiance: 'Rear irradiance G_rear',
    rearIrradianceWarn: 'IEC BNPI standard uses 135 W/m²; field range 50–250 W/m²',
    kpiNameplate: 'STC Nameplate',
    kpiBin: '5W Nameplate Bin',
    kpiBifacial: 'Bifacial Output',
    kpiCtmDelta: 'CTM Gain / Loss',
    cellAreaCm2: 'Single-cell effective area',
    impliedEff: 'Implied cell efficiency η',
    cellPower: 'Full-cell power',
    ctm: 'CTM ratio',
    ctmDelta: 'CTM packaging gain/loss ΔP',
    cellCountResult: 'Equivalent full cells',
    cellUnit: 'cells',
    activeArea: 'Total active cell area',
    modulePower: 'Front STC nameplate power',
    binLabel: '5W power binning grade',
    nextBinGap: (nextW: number) => `Gap to next bin (${nextW} W)`,
    nextBinReq: (nextW: number) => `ΔCTM / Δη to reach ${nextW} W`,
    bifacialPower: (mode: string, gainPct: number) =>
      mode === 'bnpi'
        ? `BNPI bifacial equivalent power (+${gainPct.toFixed(1)}%)`
        : `Bifacial equivalent power (+${gainPct.toFixed(1)}%)`,
    sensitivityTitle: 'Cell Efficiency Sensitivity (±0.2% step)',
    colDelta: 'Δη',
    colEff: 'Eff (%)',
    colCellW: 'Cell (W)',
    colModW: 'Module (W)',
    colBinW: '5W Bin',
    baseTag: 'Base',
    invalidInput: 'Enter valid positive inputs: cell dimensions > 0, area factor in (0, 100], efficiency > 0, cell power > 0, CTM > 0, count > 0.',
  },
};

function parseCellDimensions(sizeStr: string): { w: number; h: number } {
  const parts = sizeStr.split('*').map((s) => parseFloat(s.trim()));
  if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) {
    return { w: 182, h: 182 };
  }
  return { w: parts[0], h: parts[1] };
}

export default function ModulePowerCalc() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { setValue } = useSharedValues();
  const { state, setField, setState, reset } = useCalcState('module-power', DEFAULTS);

  const [savedPresets, setSavedPresets] = useState<SavedCustomPreset[]>(loadSavedPresets);
  const [presetNameInput, setPresetNameInput] = useState('');

  const sizes = useMemo(() => Array.from(new Set(cellDatabase.map((r) => r[0]))), []);
  const activeSize = sizes.includes(state.size) ? state.size : sizes[0];

  const types = useMemo(
    () => Array.from(new Set(cellDatabase.filter((r) => r[0] === activeSize).map((r) => r[1]))),
    [activeSize]
  );
  const activeType = types.includes(state.type) ? state.type : types[0];

  const efficiencies = useMemo(
    () =>
      Array.from(
        new Set(cellDatabase.filter((r) => r[0] === activeSize && r[1] === activeType).map((r) => r[2]))
      ).sort((a, b) => b - a),
    [activeSize, activeType]
  );
  const activeEfficiency = efficiencies.includes(state.efficiency) ? state.efficiency : efficiencies[0];

  const moduleOptions = useMemo(
    () => cellDatabase.filter((r) => r[0] === activeSize && r[1] === activeType && r[2] === activeEfficiency),
    [activeSize, activeType, activeEfficiency]
  );
  const activeModuleType = moduleOptions.some((m) => m[4] === state.moduleType)
    ? state.moduleType
    : (moduleOptions[0]?.[4] ?? '');

  // Atomic cascading handlers so restored useCalcState values are never clobbered
  const handleSizeChange = (nextSize: string) => {
    const nextTypes = Array.from(new Set(cellDatabase.filter((r) => r[0] === nextSize).map((r) => r[1])));
    const nextType = nextTypes.includes(activeType) ? activeType : nextTypes[0];
    const nextEffs = Array.from(
      new Set(cellDatabase.filter((r) => r[0] === nextSize && r[1] === nextType).map((r) => r[2]))
    ).sort((a, b) => b - a);
    const nextEff = nextEffs.includes(activeEfficiency) ? activeEfficiency : nextEffs[0];
    const nextMods = cellDatabase.filter((r) => r[0] === nextSize && r[1] === nextType && r[2] === nextEff);
    const nextMod = nextMods.some((m) => m[4] === activeModuleType) ? activeModuleType : (nextMods[0]?.[4] ?? '');
    setState((prev) => ({ ...prev, size: nextSize, type: nextType, efficiency: nextEff, moduleType: nextMod }));
  };

  const handleTypeChange = (nextType: string) => {
    const nextEffs = Array.from(
      new Set(cellDatabase.filter((r) => r[0] === activeSize && r[1] === nextType).map((r) => r[2]))
    ).sort((a, b) => b - a);
    const nextEff = nextEffs.includes(activeEfficiency) ? activeEfficiency : nextEffs[0];
    const nextMods = cellDatabase.filter((r) => r[0] === activeSize && r[1] === nextType && r[2] === nextEff);
    const nextMod = nextMods.some((m) => m[4] === activeModuleType) ? activeModuleType : (nextMods[0]?.[4] ?? '');
    setState((prev) => ({ ...prev, type: nextType, efficiency: nextEff, moduleType: nextMod }));
  };

  const handleEfficiencyChange = (nextEffStr: string) => {
    const nextEff = parseFloat(nextEffStr);
    const nextMods = cellDatabase.filter((r) => r[0] === activeSize && r[1] === activeType && r[2] === nextEff);
    const nextMod = nextMods.some((m) => m[4] === activeModuleType) ? activeModuleType : (nextMods[0]?.[4] ?? '');
    setState((prev) => ({ ...prev, efficiency: nextEff, moduleType: nextMod }));
  };

  const selectedRow = moduleOptions.find((m) => m[4] === activeModuleType);
  const dbCellPower = selectedRow?.[3] ?? 0;
  const dbCtm = selectedRow?.[5] ?? 0;
  const isBifacialDb = activeModuleType.includes('双面') || activeModuleType.includes('透明');

  const handleCustomizeFromPreset = () => {
    const dims = parseCellDimensions(activeSize);
    const rectAreaM2 = (dims.w / 1000) * (dims.h / 1000);
    const theoreticalW = rectAreaM2 * 1000 * (activeEfficiency / 100);
    const impliedFactor = theoreticalW > 0 ? Math.min(100, Math.max(95, (dbCellPower / theoreticalW) * 100)) : 100;
    setState((prev) => ({
      ...prev,
      calcMode: 'custom',
      customCellW: dims.w,
      customCellH: dims.h,
      areaFactor: Number(impliedFactor.toFixed(2)),
      powerInputMode: 'efficiency',
      customEfficiency: activeEfficiency,
      manualCellPower: dbCellPower,
      customCtm: dbCtm,
      isBifacialCustom: isBifacialDb,
    }));
  };

  const handleSavePreset = () => {
    if (
      !Number.isFinite(state.customCellW) ||
      state.customCellW <= 0 ||
      !Number.isFinite(state.customCellH) ||
      state.customCellH <= 0
    ) {
      return;
    }
    const autoName = `${state.customCellW}×${state.customCellH} · ${state.customEfficiency}% · CTM ${state.customCtm}%`;
    const newPreset: SavedCustomPreset = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: presetNameInput.trim() || autoName,
      customCellW: state.customCellW,
      customCellH: state.customCellH,
      areaFactor: state.areaFactor,
      powerInputMode: state.powerInputMode,
      customEfficiency: state.customEfficiency,
      manualCellPower: state.manualCellPower,
      customCtm: state.customCtm,
      isBifacialCustom: state.isBifacialCustom,
      cellCount: state.cellCount,
    };
    const next = [newPreset, ...savedPresets].slice(0, 12);
    setSavedPresets(next);
    setPresetNameInput('');
    try {
      localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleDeletePreset = (id: string) => {
    const next = savedPresets.filter((p) => p.id !== id);
    setSavedPresets(next);
    try {
      localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleLoadSavedPreset = (p: SavedCustomPreset) => {
    setState((prev) => ({
      ...prev,
      calcMode: 'custom',
      customCellW: p.customCellW,
      customCellH: p.customCellH,
      areaFactor: p.areaFactor,
      powerInputMode: p.powerInputMode,
      customEfficiency: p.customEfficiency,
      manualCellPower: p.manualCellPower,
      customCtm: p.customCtm,
      isBifacialCustom: p.isBifacialCustom,
      cellCount: p.cellCount,
    }));
  };

  const {
    calcMode,
    customCellW,
    customCellH,
    areaFactor,
    powerInputMode,
    customEfficiency,
    manualCellPower,
    customCtm,
    isBifacialCustom,
    cellCount,
    bifacialMode,
    bifacialGain,
    bifaciality,
    rearIrradiance,
  } = state;

  const isBifacial = calcMode === 'database' ? isBifacialDb : isBifacialCustom;

  const computed = useMemo(() => {
    const commonValid =
      Number.isFinite(cellCount) &&
      cellCount > 0 &&
      Number.isFinite(bifacialGain) &&
      bifacialGain >= 0 &&
      bifacialGain <= 100 &&
      Number.isFinite(bifaciality) &&
      bifaciality >= 0 &&
      bifaciality <= 100 &&
      Number.isFinite(rearIrradiance) &&
      rearIrradiance >= 0 &&
      rearIrradiance <= 1000;
    if (!commonValid) return null;

    let cellAreaM2 = 0;
    let effPct = 0;
    let cellPower = 0;
    let ctm = 0;

    if (calcMode === 'database') {
      if (!selectedRow) return null;
      const dims = parseCellDimensions(activeSize);
      cellAreaM2 = (dims.w / 1000) * (dims.h / 1000);
      effPct = activeEfficiency;
      cellPower = dbCellPower;
      ctm = dbCtm;
    } else {
      const customValid =
        Number.isFinite(customCellW) &&
        customCellW > 0 &&
        Number.isFinite(customCellH) &&
        customCellH > 0 &&
        Number.isFinite(areaFactor) &&
        areaFactor > 0 &&
        areaFactor <= 100 &&
        Number.isFinite(customCtm) &&
        customCtm > 0 &&
        customCtm <= 150 &&
        (powerInputMode === 'efficiency'
          ? Number.isFinite(customEfficiency) && customEfficiency > 0 && customEfficiency <= 50
          : Number.isFinite(manualCellPower) && manualCellPower > 0);
      if (!customValid) return null;

      cellAreaM2 = (customCellW / 1000) * (customCellH / 1000) * (areaFactor / 100);
      ctm = customCtm;
      if (powerInputMode === 'efficiency') {
        effPct = customEfficiency;
        cellPower = cellAreaM2 * 1000 * (customEfficiency / 100);
      } else {
        cellPower = manualCellPower;
        effPct = cellAreaM2 > 0 ? (manualCellPower / (cellAreaM2 * 1000)) * 100 : 0;
      }
    }

    const rawTotalCellPower = cellPower * cellCount;
    const modulePower = rawTotalCellPower * (ctm / 100);
    const ctmDeltaW = modulePower - rawTotalCellPower;
    const activeAreaM2 = cellAreaM2 * cellCount;
    const cellAreaCm2 = cellAreaM2 * 10000;

    const binPowerW = Math.floor(modulePower / 5) * 5;
    const nextBinW = binPowerW + 5;
    const gapToNextBinW = nextBinW - modulePower;
    const neededDeltaCtmPct = rawTotalCellPower > 0 ? (gapToNextBinW / rawTotalCellPower) * 100 : 0;
    const neededDeltaEffPct =
      activeAreaM2 > 0 && ctm > 0 ? (gapToNextBinW / (activeAreaM2 * 1000 * (ctm / 100))) * 100 : null;

    const effectiveRearGainPct =
      bifacialMode === 'bnpi' ? (bifaciality / 100) * (rearIrradiance / 1000) * 100 : bifacialGain;
    const bifacialPower = isBifacial ? modulePower * (1 + effectiveRearGainPct / 100) : modulePower;

    const sensitivityRows = [-0.2, -0.1, 0, 0.1, 0.2].map((delta) => {
      const rowEff = Math.max(0.1, effPct + delta);
      const rowCellPower = effPct > 0 ? cellPower * (rowEff / effPct) : cellAreaM2 * 1000 * (rowEff / 100);
      const rowModPower = rowCellPower * cellCount * (ctm / 100);
      const rowBin = Math.floor(rowModPower / 5) * 5;
      return { delta, rowEff, rowCellPower, rowModPower, rowBin };
    });

    return {
      cellAreaCm2,
      activeAreaM2,
      effPct,
      cellPower,
      ctm,
      modulePower,
      ctmDeltaW,
      binPowerW,
      nextBinW,
      gapToNextBinW,
      neededDeltaCtmPct,
      neededDeltaEffPct,
      effectiveRearGainPct,
      bifacialPower,
      sensitivityRows,
    };
  }, [
    calcMode,
    selectedRow,
    activeSize,
    activeEfficiency,
    dbCellPower,
    dbCtm,
    customCellW,
    customCellH,
    areaFactor,
    powerInputMode,
    customEfficiency,
    manualCellPower,
    customCtm,
    cellCount,
    bifacialMode,
    bifacialGain,
    bifaciality,
    rearIrradiance,
    isBifacial,
  ]);

  // 把算出的组件标称功率同步写入跨计算器共享值，供"组件面积与功率密度""场地布置容量估算"等一键取用
  useEffect(() => {
    setValue('modulePowerW', computed && computed.modulePower > 0 ? computed.modulePower : null);
  }, [computed, setValue]);

  const formatModuleLabel = (rawName: string, ctmVal: number) => {
    const display = locale === 'en' ? (MODULE_TYPE_EN[rawName] ?? rawName) : rawName;
    return locale === 'en' ? `${display} (CTM ${ctmVal}%)` : `${display}（CTM ${ctmVal}%）`;
  };

  const kpis: CalcKpiItem[] = computed
    ? [
        { label: copy.kpiNameplate, value: computed.modulePower.toFixed(1), unit: 'W', tone: 'good' },
        { label: copy.kpiBin, value: String(computed.binPowerW), unit: 'W', tone: 'good' },
        isBifacial
          ? { label: copy.kpiBifacial, value: computed.bifacialPower.toFixed(1), unit: 'W', tone: 'good' }
          : {
              label: copy.kpiCtmDelta,
              value: `${computed.ctmDeltaW >= 0 ? '+' : ''}${computed.ctmDeltaW.toFixed(1)}`,
              unit: 'W',
              tone: computed.ctmDeltaW >= 0 ? 'good' : 'warn',
            },
      ]
    : [{ label: copy.kpiNameplate, value: '—', unit: 'W', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="segmented-control mb-sm">
              <button
                type="button"
                className={`segmented-btn ${calcMode === 'database' ? 'active' : ''}`}
                onClick={() => setField('calcMode', 'database')}
              >
                {copy.modeDb}
              </button>
              <button
                type="button"
                className={`segmented-btn ${calcMode === 'custom' ? 'active' : ''}`}
                onClick={() => setField('calcMode', 'custom')}
              >
                {copy.modeCustom}
              </button>
            </div>

            {calcMode === 'database' ? (
              <>
                <SelectField
                  label={copy.size}
                  value={activeSize}
                  onChange={handleSizeChange}
                  options={sizes.map((s) => ({ value: s, label: `${s} mm` }))}
                />
                <SelectField
                  label={copy.type}
                  value={activeType}
                  onChange={handleTypeChange}
                  options={types.map((t) => ({ value: t, label: t }))}
                />
                <SelectField
                  label={copy.efficiency}
                  value={String(activeEfficiency)}
                  onChange={handleEfficiencyChange}
                  options={efficiencies.map((e) => ({ value: String(e), label: `${e}%` }))}
                />
                <SelectField
                  label={copy.moduleType}
                  value={activeModuleType}
                  onChange={(v) => setField('moduleType', v)}
                  options={moduleOptions.map((m) => ({ value: m[4], label: formatModuleLabel(m[4], m[5]) }))}
                />
                <button type="button" className="calc-action-btn" onClick={handleCustomizeFromPreset}>
                  {copy.customizeBtn}
                </button>
              </>
            ) : (
              <>
                <div className="calc-group-label">{copy.waferPresetLabel}</div>
                <div className="preset-bar">
                  {WAFER_PRESETS.map((p) => {
                    const isActive = customCellW === p.w && customCellH === p.h;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`preset-btn ${isActive ? 'active' : ''}`}
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            customCellW: p.w,
                            customCellH: p.h,
                            areaFactor: p.areaFactor,
                          }))
                        }
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
                <div className="conduit-wire-row">
                  <div className="conduit-wire-col">
                    <NumberField
                      label={copy.cellW}
                      unit="mm"
                      value={customCellW}
                      onChange={(v) => setField('customCellW', v)}
                      step={0.1}
                      min={10}
                    />
                  </div>
                  <div className="conduit-wire-col">
                    <NumberField
                      label={copy.cellH}
                      unit="mm"
                      value={customCellH}
                      onChange={(v) => setField('customCellH', v)}
                      step={0.1}
                      min={10}
                    />
                  </div>
                </div>
                <NumberField
                  label={copy.areaFactor}
                  unit="%"
                  help={copy.areaFactorHelp}
                  value={areaFactor}
                  onChange={(v) => setField('areaFactor', v)}
                  step={0.1}
                  min={50}
                  max={100}
                  rangeHint={{ min: 98, max: 100, message: copy.areaFactorWarn }}
                />

                <div className="calc-group-label">{copy.techPresetLabel}</div>
                <div className="preset-bar">
                  {TECH_CUSTOM_PRESETS.map((p) => {
                    const isActive =
                      powerInputMode === 'efficiency' &&
                      Math.abs(customEfficiency - p.eff) < 0.01 &&
                      Math.abs(customCtm - p.ctm) < 0.05;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`preset-btn ${isActive ? 'active' : ''}`}
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            powerInputMode: 'efficiency',
                            customEfficiency: p.eff,
                            customCtm: p.ctm,
                            isBifacialCustom: p.bifacial,
                          }))
                        }
                      >
                        {p.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    className="calc-action-btn"
                    onClick={() => setField('customCtm', Math.min(115, Number((customCtm + 0.6).toFixed(2))))}
                  >
                    {copy.obbHelper}
                  </button>
                </div>

                <div className="segmented-control mb-sm">
                  <button
                    type="button"
                    className={`segmented-btn ${powerInputMode === 'efficiency' ? 'active' : ''}`}
                    onClick={() => setField('powerInputMode', 'efficiency')}
                  >
                    {copy.powerModeAuto}
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${powerInputMode === 'manual' ? 'active' : ''}`}
                    onClick={() => setField('powerInputMode', 'manual')}
                  >
                    {copy.powerModeManual}
                  </button>
                </div>

                {powerInputMode === 'efficiency' ? (
                  <NumberField
                    label={copy.customEfficiency}
                    unit="%"
                    value={customEfficiency}
                    onChange={(v) => setField('customEfficiency', v)}
                    step={0.1}
                    min={5}
                    max={45}
                    rangeHint={{ min: 20, max: 28, message: copy.customEffWarn }}
                  />
                ) : (
                  <NumberField
                    label={copy.manualCellPower}
                    unit="W"
                    value={manualCellPower}
                    onChange={(v) => setField('manualCellPower', v)}
                    step={0.01}
                    min={0.1}
                  />
                )}

                <NumberField
                  label={copy.customCtm}
                  unit="%"
                  value={customCtm}
                  onChange={(v) => setField('customCtm', v)}
                  step={0.1}
                  min={50}
                  max={115}
                  rangeHint={{ min: 92, max: 103, message: copy.customCtmWarn }}
                />

                <SelectField
                  label={copy.customBifacialToggle}
                  value={isBifacialCustom ? 'yes' : 'no'}
                  onChange={(v) => setField('isBifacialCustom', v === 'yes')}
                  options={[
                    { value: 'yes', label: copy.customBifacialYes },
                    { value: 'no', label: copy.customBifacialNo },
                  ]}
                />

                <div className="calc-group-label">{copy.savedPresetsLabel}</div>
                <div className="field">
                  <input
                    type="text"
                    className="field-input"
                    value={presetNameInput}
                    placeholder={copy.presetNamePlaceholder}
                    onChange={(e) => setPresetNameInput(e.target.value)}
                  />
                </div>
                <button type="button" className="calc-action-btn" onClick={handleSavePreset}>
                  + {copy.savePresetBtn}
                </button>
                {savedPresets.length > 0 ? (
                  <div className="preset-bar">
                    {savedPresets.map((p) => (
                      <span key={p.id} className="preset-chip">
                        <button type="button" className="preset-btn" onClick={() => handleLoadSavedPreset(p)}>
                          {p.name}
                        </button>
                        <button
                          type="button"
                          className="preset-chip-del"
                          title={copy.deletePresetTitle}
                          aria-label={copy.deletePresetTitle}
                          onClick={() => handleDeletePreset(p.id)}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}
              </>
            )}

            <div className="calc-group-label">{copy.cellCountPreset}</div>
            <div className="preset-bar">
              {CELL_COUNT_PRESETS.map((p) => (
                <button
                  key={p.eqCells}
                  type="button"
                  className={`preset-btn ${cellCount === p.eqCells ? 'active' : ''}`}
                  onClick={() => setField('cellCount', p.eqCells)}
                >
                  {p[locale]}
                </button>
              ))}
            </div>
            <NumberField
              label={copy.cellCount}
              unit={copy.cellUnit}
              help={copy.cellCountHelp}
              value={cellCount}
              onChange={(v) => setField('cellCount', v)}
              step={1}
              min={1}
              rangeHint={{ min: 36, max: 96, message: copy.cellCountWarn }}
            />

            {isBifacial ? (
              <>
                <div className="calc-group-label">{copy.bifacialModeLabel}</div>
                <div className="segmented-control mb-sm">
                  <button
                    type="button"
                    className={`segmented-btn ${bifacialMode === 'direct' ? 'active' : ''}`}
                    onClick={() => setField('bifacialMode', 'direct')}
                  >
                    {copy.bifacialDirect}
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${bifacialMode === 'bnpi' ? 'active' : ''}`}
                    onClick={() => setField('bifacialMode', 'bnpi')}
                  >
                    {copy.bifacialBnpi}
                  </button>
                </div>
                {bifacialMode === 'direct' ? (
                  <NumberField
                    label={copy.bifacialGain}
                    unit="%"
                    value={bifacialGain}
                    onChange={(v) => setField('bifacialGain', v)}
                    step={1}
                    min={0}
                    max={50}
                    rangeHint={{ min: 0, max: 25, message: copy.bifacialGainWarn }}
                  />
                ) : (
                  <>
                    <NumberField
                      label={copy.bifaciality}
                      unit="%"
                      value={bifaciality}
                      onChange={(v) => setField('bifaciality', v)}
                      step={1}
                      min={0}
                      max={100}
                      rangeHint={{ min: 65, max: 90, message: copy.bifacialityWarn }}
                    />
                    <NumberField
                      label={copy.rearIrradiance}
                      unit="W/m²"
                      value={rearIrradiance}
                      onChange={(v) => setField('rearIrradiance', v)}
                      step={5}
                      min={0}
                      max={500}
                      rangeHint={{ min: 50, max: 250, message: copy.rearIrradianceWarn }}
                    />
                  </>
                )}
              </>
            ) : null}
          </>
        }
        results={
          computed ? (
            <>
              <ResultRow label={copy.cellAreaCm2} value={computed.cellAreaCm2.toFixed(2)} unit="cm²" />
              {calcMode === 'custom' && powerInputMode === 'manual' ? (
                <ResultRow label={copy.impliedEff} value={computed.effPct.toFixed(2)} unit="%" />
              ) : null}
              <ResultRow label={copy.cellPower} value={computed.cellPower.toFixed(3)} unit="W" />
              <ResultRow label={copy.ctm} value={computed.ctm.toFixed(2)} unit="%" />
              <ResultRow
                label={copy.ctmDelta}
                value={`${computed.ctmDeltaW >= 0 ? '+' : ''}${computed.ctmDeltaW.toFixed(2)}`}
                unit="W"
                tone={computed.ctmDeltaW >= 0 ? 'good' : 'warn'}
              />
              <ResultRow label={copy.cellCountResult} value={String(cellCount)} unit={copy.cellUnit} />
              {computed.activeAreaM2 > 0 ? (
                <ResultRow label={copy.activeArea} value={computed.activeAreaM2.toFixed(4)} unit="m²" />
              ) : null}
              <ResultRow label={copy.modulePower} value={computed.modulePower.toFixed(2)} unit="W" tone="good" />
              <ResultRow label={copy.binLabel} value={String(computed.binPowerW)} unit="W" tone="good" />
              <ResultRow label={copy.nextBinGap(computed.nextBinW)} value={computed.gapToNextBinW.toFixed(2)} unit="W" />
              <ResultRow
                label={copy.nextBinReq(computed.nextBinW)}
                value={
                  computed.neededDeltaEffPct !== null
                    ? `+${computed.neededDeltaCtmPct.toFixed(2)}% / +${computed.neededDeltaEffPct.toFixed(2)}%`
                    : `+${computed.neededDeltaCtmPct.toFixed(2)}%`
                }
              />
              {isBifacial ? (
                <ResultRow
                  label={copy.bifacialPower(bifacialMode, computed.effectiveRearGainPct)}
                  value={computed.bifacialPower.toFixed(2)}
                  unit="W"
                  tone="good"
                />
              ) : null}

              <div className="calc-group-label">{copy.sensitivityTitle}</div>
              <table className="calc-subtable">
                <thead>
                  <tr>
                    <th>{copy.colDelta}</th>
                    <th>{copy.colEff}</th>
                    <th>{copy.colCellW}</th>
                    <th>{copy.colModW}</th>
                    <th>{copy.colBinW}</th>
                  </tr>
                </thead>
                <tbody>
                  {computed.sensitivityRows.map((r) => (
                    <tr key={r.delta}>
                      <td>{r.delta === 0 ? copy.baseTag : `${r.delta > 0 ? '+' : ''}${r.delta.toFixed(1)}%`}</td>
                      <td>{r.rowEff.toFixed(2)}%</td>
                      <td>{r.rowCellPower.toFixed(2)}</td>
                      <td>{r.rowModPower.toFixed(1)}</td>
                      <td>{r.rowBin} W</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <>
              <ResultRow label={copy.modulePower} value="—" unit="W" tone="bad" />
              <ResultMessage tone="bad">{copy.invalidInput}</ResultMessage>
            </>
          )
        }
      />
    </CalcPage>
  );
}
