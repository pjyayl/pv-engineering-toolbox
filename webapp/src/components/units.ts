/** 计量单位的中英文对照：英文模式下必须用英文单位，避免界面残留中文 */
export const UNITS = {
  zh: {
    yuan: '元',
    yuanYear: '元/年',
    yuanKwh: '元/kWh',
    yuanW: '元/W',
    yuanKwp: '元/kWp',
    yuanKwMonth: '元/kW·月',
    yuanDay: '元/日',
    year: '年',
    month: '月',
    day: '天',
    cycles: '次',
    kwhYear: 'kWh/年',
  },
  en: {
    yuan: 'CNY',
    yuanYear: 'CNY/yr',
    yuanKwh: 'CNY/kWh',
    yuanW: 'CNY/W',
    yuanKwp: 'CNY/kWp',
    yuanKwMonth: 'CNY/kW·mo',
    yuanDay: 'CNY/day',
    year: 'yr',
    month: 'mo',
    day: 'd',
    cycles: 'cycles',
    kwhYear: 'kWh/yr',
  },
} as const;

export type UnitSet = (typeof UNITS)['zh'];
