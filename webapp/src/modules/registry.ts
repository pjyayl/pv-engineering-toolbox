import { CategoryMeta, CalcMeta } from '../types';

export const categories: CategoryMeta[] = [
  {
    id: 'array',
    title: '阵列与支架设计',
    titleEn: 'Array & Mounting Design',
    desc: '阵列排布间距、最佳倾角、组串串数、单轴跟踪与配重压块',
    descEn: 'Row spacing, tilt, string sizing, trackers and ballast',
    calcs: [
      {
        id: 'row-spacing',
        title: '阵列前后排间距',
        titleEn: 'Row Spacing',
        keywords: ['冬至', '阴影', '排间距', 'row spacing'],
      },
      { id: 'ballast-weight', title: '配重压块重量', titleEn: 'Ballast Weight', keywords: ['压块', '配重', 'ballast'] },
      { id: 'string-sizing', title: '组串数量计算', titleEn: 'String Sizing', keywords: ['组串', 'MPPT', 'string'] },
      { id: 'optimal-tilt', title: '组件最佳安装倾角', titleEn: 'Optimal Tilt Angle', keywords: ['倾角', 'tilt'] },
      { id: 'shading-length', title: '遮挡物阴影影长', titleEn: 'Shading Length', keywords: ['阴影', 'shading'] },
      {
        id: 'poa-irradiance',
        title: '倾斜面辐射量换算（POA）',
        titleEn: 'Plane-of-Array Irradiance',
        keywords: ['倾斜面', '辐照', 'POA', '转置', 'irradiance', 'HDKR'],
      },
      {
        id: 'single-axis-tracker',
        title: '单轴跟踪支架计算',
        titleEn: 'Single-Axis Tracker',
        keywords: ['跟踪', '单轴', '回溯', 'tracker', 'backtracking'],
      },
    ],
  },
  {
    id: 'structural',
    title: '结构荷载计算',
    titleEn: 'Structural Loads',
    desc: '风荷载、雪荷载、檩条、屋面附加荷载、基础与锚固承载',
    descEn: 'Wind, snow, purlins, roof loads, foundations and anchors',
    calcs: [
      { id: 'wind-load', title: '风荷载计算', titleEn: 'Wind Load', keywords: ['风荷载', 'GB50009', 'wind load'] },
      { id: 'snow-load', title: '雪荷载计算', titleEn: 'Snow Load', keywords: ['雪荷载', 'snow load'] },
      {
        id: 'micro-pile',
        title: '微孔灌注桩承载力',
        titleEn: 'Micro Pile Capacity',
        keywords: ['灌注桩', '承载力', 'pile'],
      },
      {
        id: 'color-steel-purlin',
        title: '彩钢板屋面光伏檩条计算',
        titleEn: 'Color Steel Roof Purlin',
        keywords: ['檩条', '彩钢板', 'purlin'],
      },
      {
        id: 'roof-load-check',
        title: '屋面附加荷载汇总与承载力校核',
        titleEn: 'Roof Additional Load Check',
        keywords: ['屋面荷载', '承载', '附加荷载', 'roof load'],
      },
      {
        id: 'anchor-pullout',
        title: '锚固抗拔/抗剪验算',
        titleEn: 'Anchor Pull-out Check',
        keywords: ['锚栓', '抗拔', '化学锚栓', 'anchor', 'pull-out'],
      },
      {
        id: 'clamp-reaction',
        title: '压块夹持反力与组件荷载分配',
        titleEn: 'Clamp Reaction & Load Distribution',
        keywords: ['压块', '夹持', '载荷试验', 'clamp'],
      },
      {
        id: 'purlin-multispan',
        title: '多跨连续檩条验算',
        titleEn: 'Multi-span Continuous Purlin',
        keywords: ['连续檩条', '多跨', '拉条', 'purlin multispan'],
      },
      {
        id: 'screw-pile',
        title: '螺旋地桩承载力估算',
        titleEn: 'Screw Pile Capacity',
        keywords: ['螺旋地桩', '地桩', '扭矩', 'screw pile', 'helical pile'],
      },
      {
        id: 'seismic-check',
        title: '光伏支架抗震简算',
        titleEn: 'Racking Seismic Quick Check',
        keywords: ['抗震', '地震', '基底剪力', 'seismic', 'base shear'],
      },
    ],
  },
  {
    id: 'electrical',
    title: '电气负荷与线缆',
    titleEn: 'Electrical Load & Cabling',
    desc: '电缆压降、载流量、短路热稳定、接地、防雷与配电设备选型',
    descEn: 'Cable drop, ampacity, short-circuit, earthing, lightning and switchgear',
    calcs: [
      { id: 'cable-drop', title: '电缆压降与载流量', titleEn: 'Cable Drop & Ampacity', keywords: ['压降', '载流量', 'cable'] },
      { id: 'grounding-resistance', title: '接地电阻计算', titleEn: 'Grounding Resistance', keywords: ['接地', 'grounding'] },
      { id: 'panel-load', title: '配电箱计算负荷', titleEn: 'Panel Board Load', keywords: ['配电箱', 'panel load'] },
      {
        id: 'transformer-sizing',
        title: '变压器负荷与选型',
        titleEn: 'Transformer Sizing',
        keywords: ['变压器', 'transformer'],
      },
      { id: 'cable-tray-sizing', title: '电缆桥架选型', titleEn: 'Cable Tray Sizing', keywords: ['桥架', 'cable tray'] },
      { id: 'conduit-fill', title: '多规格电线穿管/线槽', titleEn: 'Conduit / Raceway Fill', keywords: ['穿管', '线槽', 'conduit'] },
      {
        id: 'busbar-sizing',
        title: '焊带/汇流条截面选型',
        titleEn: 'Ribbon / Busbar Sizing',
        keywords: ['焊带', '汇流条', 'busbar'],
      },
      {
        id: 'short-circuit-thermal',
        title: '短路电流热稳定校核',
        titleEn: 'Short-Circuit Thermal Withstand',
        keywords: ['短路', '热稳定', 'I2t', 'short circuit', 'thermal'],
      },
      {
        id: 'protection-coordination',
        title: '上下级保护选择性配合',
        titleEn: 'Upstream / Downstream Discrimination',
        keywords: ['选择性', '级差', '越级', 'discrimination', 'coordination'],
      },
      {
        id: 'lightning-protection',
        title: '防雷保护范围（滚球法）',
        titleEn: 'Lightning Protection Zone',
        keywords: ['防雷', '滚球法', '避雷针', 'lightning', 'rolling sphere'],
      },
      {
        id: 'inverter-sizing',
        title: '逆变器选型校核',
        titleEn: 'Inverter Sizing Check',
        keywords: ['逆变器', '选型', '直流输入', 'inverter'],
      },
      {
        id: 'inverter-curve-reactive',
        title: '逆变器效率曲线与无功能力',
        titleEn: 'Inverter Efficiency & Reactive Capability',
        keywords: ['逆变器效率', '无功', '功率因数', 'inverter efficiency', 'reactive power'],
      },
      {
        id: 'grounding-touch-voltage',
        title: '接地跨步与接触电压估算',
        titleEn: 'Step & Touch Voltage',
        keywords: ['跨步电压', '接触电压', '接地网', 'touch voltage', 'step voltage'],
      },
      {
        id: 'dc-protection',
        title: '光伏直流侧保护选型',
        titleEn: 'PV DC Protection Selection',
        keywords: ['组串熔断器', '直流SPD', '隔离开关', 'DC protection', 'string fuse'],
      },
    ],
  },
  {
    id: 'generation',
    title: '发电量与效率',
    titleEn: 'Generation & Efficiency',
    desc: '发电量、PR 损失分解、组件衰减、单二极管模型与逐时模拟',
    descEn: 'Yield, PR loss breakdown, degradation, single-diode model and hourly simulation',
    calcs: [
      { id: 'annual-generation', title: '年发电量估算', titleEn: 'Annual Generation Estimate', keywords: ['发电量', 'generation'] },
      { id: 'degradation-table', title: '组件效率衰减', titleEn: 'Module Degradation', keywords: ['衰减', 'degradation'] },
      {
        id: 'module-power',
        title: '组件功率计算（CTM法）',
        titleEn: 'Module Power (CTM Method)',
        keywords: ['CTM', '组件功率'],
      },
      {
        id: 'dc-ac-ratio',
        title: '容配比与超配削峰损失',
        titleEn: 'DC/AC Ratio & Clipping Loss',
        keywords: ['容配比', '超配', '削峰', 'DC/AC', 'clipping'],
      },
      {
        id: 'pr-loss-breakdown',
        title: '系统 PR 分项损耗与发电量',
        titleEn: 'PR Loss Breakdown',
        keywords: ['PR', '系统效率', '损耗', 'performance ratio'],
      },
      {
        id: 'foundation-volume',
        title: '独立基础混凝土方量估算',
        titleEn: 'Footing Concrete Volume',
        keywords: ['基础', '混凝土', '方量', 'foundation', 'concrete volume'],
      },
      {
        id: 'module-operating',
        title: '组件温度与运行功率模型',
        titleEn: 'Module Temperature & Operating Power',
        keywords: ['组件温度', 'NOCT', 'Faiman', '运行功率', 'cell temperature'],
      },
      {
        id: 'hourly-simulation',
        title: '逐时发电量模拟（8760 合成）',
        titleEn: 'Hourly Yield Simulation (8760)',
        keywords: ['8760', '逐时模拟', '发电量预测', 'hourly simulation', 'yield simulation'],
      },
      {
        id: 'single-diode',
        title: '单二极管 I-V 模型与热斑估算',
        titleEn: 'Single-Diode I-V & Hotspot',
        keywords: ['单二极管', 'I-V曲线', '热斑', 'single diode', 'hotspot'],
      },
    ],
  },
  {
    id: 'area',
    title: '面积与物料估算',
    titleEn: 'Area & Material Estimate',
    desc: '场地可装容量、组件排布尺寸、钢材与混凝土用量估算',
    descEn: 'Site capacity, array layout dimensions, steel and concrete quantities',
    calcs: [
      {
        id: 'module-area-density',
        title: '组件面积与功率密度',
        titleEn: 'Module Area & Power Density',
        keywords: ['功率密度', 'area density'],
      },
      { id: 'layout-estimate', title: '场地布置容量估算', titleEn: 'Site Layout Capacity', keywords: ['布置', '容量估算'] },
      {
        id: 'array-layout-dimension',
        title: '阵列排列尺寸与占地面积',
        titleEn: 'Array Layout Dimensions',
        keywords: ['占地面积', 'layout'],
      },
      {
        id: 'steel-weight',
        title: '支架型钢用量与重量/造价',
        titleEn: 'Steel Mount Weight & Cost',
        keywords: ['型钢', '造价', 'steel weight'],
      },
    ],
  },
  {
    id: 'carbon',
    title: '碳排放 / 减排',
    titleEn: 'Carbon Emissions',
    desc: '减排量、绿证收益与碳资产测算',
    descEn: 'Emission reduction, green certificate and carbon revenue',
    calcs: [
      { id: 'carbon-reduction', title: '碳减排量计算', titleEn: 'Carbon Reduction', keywords: ['碳减排', 'carbon'] },
    ],
  },
  {
    id: 'storage',
    title: '储能系统',
    titleEn: 'Energy Storage',
    desc: '电池容量、PCS 选型、备电时长、调度与峰谷套利',
    descEn: 'Battery capacity, PCS sizing, backup runtime, dispatch and arbitrage',
    calcs: [
      { id: 'battery-capacity', title: '离网蓄电池容量', titleEn: 'Off-grid Battery Capacity', keywords: ['蓄电池', 'battery'] },
      {
        id: 'offgrid-sizing',
        title: '离网光伏方阵容量匹配',
        titleEn: 'Off-grid Array Sizing',
        keywords: ['离网', 'off-grid'],
      },
      {
        id: 'battery-degradation',
        title: '电池循环寿命与衰减模型',
        titleEn: 'Battery Cycle Life & Degradation',
        keywords: ['电池寿命', '吞吐量', 'SOH', 'cycle life', 'degradation'],
      },
      {
        id: 'storage-dispatch',
        title: '储能逐时调度与套利模拟',
        titleEn: 'Storage Dispatch & Arbitrage',
        keywords: ['储能调度', '峰谷套利', 'EMS', 'arbitrage', 'dispatch'],
      },
      {
        id: 'pcs-sizing',
        title: '储能 PCS 功率选型',
        titleEn: 'Storage PCS Sizing',
        keywords: ['PCS', '变流器', '并机', 'PCS sizing'],
      },
      {
        id: 'demand-shaving',
        title: '储能需量削减容量配置',
        titleEn: 'Demand Shaving Sizing',
        keywords: ['需量', '削峰', '棘轮', 'demand shaving', 'ratchet'],
      },
      {
        id: 'auxiliary-consumption',
        title: '储能自耗电与净往返效率',
        titleEn: 'Auxiliary Consumption & Net RTE',
        keywords: ['自耗电', '待机功耗', '空调', 'auxiliary', 'standby'],
      },
      {
        id: 'backup-runtime',
        title: '储能后备供电时长',
        titleEn: 'Backup Runtime',
        keywords: ['后备时长', '备用', 'UPS', 'backup runtime'],
      },
      {
        id: 'container-footprint',
        title: '储能集装箱数量与占地',
        titleEn: 'ESS Container Footprint',
        keywords: ['集装箱', '占地', '总平', 'container', 'footprint'],
      },
    ],
  },
  {
    id: 'economics',
    title: '经济性与收益',
    titleEn: 'Economics & Returns',
    desc: '现金流、IRR、投资回收期与储能经济性',
    descEn: 'Cashflow, IRR, payback and storage economics',
    calcs: [
      {
        id: 'cashflow-irr',
        title: '项目现金流 / IRR / LCOE',
        titleEn: 'Cash Flow / IRR / LCOE',
        keywords: ['IRR', '回收期', 'LCOE', '现金流', 'cash flow'],
      },
      {
        id: 'bess-economics',
        title: '工商业储能并网经济性',
        titleEn: 'C&I Storage Economics',
        keywords: ['储能收益', '峰谷套利', '需量', 'BESS economics'],
      },
    ],
  },
];

/** 展平后的计算器条目，附带所属分类信息，供全局搜索 / 收藏回填标题使用 */
export interface FlatCalc extends CalcMeta {
  categoryId: string;
  categoryTitle: string;
  categoryTitleEn?: string;
}

export const allCalcs: FlatCalc[] = categories.flatMap((cat) =>
  cat.calcs.map((c) => ({ ...c, categoryId: cat.id, categoryTitle: cat.title, categoryTitleEn: cat.titleEn })),
);

const calcById = new Map(allCalcs.map((c) => [c.id, c]));

/** 根据 calc id 查找完整信息（含所属分类标题），找不到返回 undefined */
export function findCalc(id: string): FlatCalc | undefined {
  return calcById.get(id);
}

/** 简单的子串匹配搜索：标题 / 分类名 / 关键词命中即算匹配（中英文标题都参与匹配），大小写不敏感 */
export function searchCalcs(query: string, limit = 12): FlatCalc[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits = allCalcs.filter((c) => {
    const haystack = [c.title, c.titleEn ?? '', c.categoryTitle, c.categoryTitleEn ?? '', ...(c.keywords ?? [])]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
  return hits.slice(0, limit);
}
