import { defineConfig } from 'vitest/config';

/**
 * 计算器纯函数回归基线。
 * 只跑 src/__tests__ 下的 golden-value 测试，不起浏览器环境（被测函数均为纯计算）。
 */
export default defineConfig({
  test: {
    include: ['src/__tests__/**/*.test.ts'],
    environment: 'node',
    reporters: 'default',
  },
});
