import { createContext, useContext } from 'react';

/**
 * 跨计算器共享的数值集合。每个 key 对应某个计算器"产出"的典型结果，
 * 供其他相关计算器一键取用，避免用户来回手动抄数字。
 *
 * 新增一条联动时：
 * 1. 在这里加一个 key；
 * 2. 产出方计算器用 useEffect 把结果 setValue 进去；
 * 3. 消费方计算器用 values.xxx 配合 components/fields.tsx 的 PullValueButton 读取。
 *
 * 注意：只建立单向的"产出方 → 消费方"关系。不要让两个计算器互相把同名字段都写入
 * 同一个 key（双向覆盖），否则哪个页面后挂载就会用它的默认值覆盖另一个，产生意外的数据丢失。
 */
export interface SharedValues {
  /** 组件标称功率（W），来自"组件功率计算（CTM法）" */
  modulePowerW: number | null;
  /** 单块组件面积（m²），来自"组件面积与功率密度计算" */
  moduleAreaM2: number | null;
  /** 电站装机容量（kWp），来自"场地布置容量估算" */
  plantCapacityKw: number | null;
  /** 建议安装倾角（°），来自"组件最佳安装倾角估算" */
  tiltAngleDeg: number | null;
  /** 预计年发电量（kWh/年），来自"年发电量估算" */
  annualEnergyKwh: number | null;
  /** 阵列排间距 pitch（m），来自"阵列前后排间距" */
  rowPitchM: number | null;
  /** 单串组串 STC 功率（kWp），来自"组串数量计算" */
  stringPowerKw: number | null;
  /** 阵风设计风压 wk（kPa），来自"风荷载计算" */
  designWindKpa: number | null;
  /** 项目纬度（°），来自"组件最佳安装倾角估算" */
  siteLatitudeDeg: number | null;
  /** 地面覆盖率 GCR（%），来自"阵列前后排间距" */
  gcrPct: number | null;
  /** 倾斜面等效峰值小时（h/年，POA/1000），来自"倾斜面辐射量换算（POA）" */
  poaPeakHours: number | null;
  /** 系统额定单位产出（kWh/kWp，未扣首年衰减），来自"系统 PR 分项损耗与发电量" */
  nominalYieldPerKwp: number | null;
  /** 电池年容量衰减率（%/年），来自"电池循环寿命与衰减模型" */
  batteryAnnualDegPct: number | null;
}

export type SharedValuesKey = keyof SharedValues;

export const defaultSharedValues: SharedValues = {
  modulePowerW: null,
  moduleAreaM2: null,
  plantCapacityKw: null,
  tiltAngleDeg: null,
  annualEnergyKwh: null,
  rowPitchM: null,
  stringPowerKw: null,
  designWindKpa: null,
  siteLatitudeDeg: null,
  gcrPct: null,
  poaPeakHours: null,
  nominalYieldPerKwp: null,
  batteryAnnualDegPct: null,
};

export interface SharedValuesApi {
  values: SharedValues;
  setValue: <K extends SharedValuesKey>(key: K, value: SharedValues[K]) => void;
}

export const SharedValuesContext = createContext<SharedValuesApi | null>(null);

/** 读取/写入跨计算器共享数值。必须在 <SharedValuesProvider> 内使用 */
export function useSharedValues(): SharedValuesApi {
  const ctx = useContext(SharedValuesContext);
  if (!ctx) throw new Error('useSharedValues must be used within SharedValuesProvider');
  return ctx;
}
