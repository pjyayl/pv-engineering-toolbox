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
  /** 分类图标（emoji），用于总览卡片与侧边栏，纯展示用途，缺省时不渲染图标 */
  icon?: string;
  calcs: CalcMeta[];
}
