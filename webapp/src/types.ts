export interface CalcMeta {
  id: string;
  title: string;
  /** 英文标题，用于导航多语言显示；未提供时回退到中文标题 */
  titleEn?: string;
  /** 用于全局搜索的额外关键词（同义词、缩写、规范代号等），标题本身默认已参与匹配 */
  keywords?: string[];
}

export interface CategoryMeta {
  id: string;
  title: string;
  /** 英文标题，用于导航多语言显示；未提供时回退到中文标题 */
  titleEn?: string;
  /** 一句话范围说明（总览页显示），中文 */
  desc?: string;
  /** 一句话范围说明，英文 */
  descEn?: string;
  calcs: CalcMeta[];
}
