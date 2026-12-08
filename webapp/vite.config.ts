import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 独立于 Quick App 的标准 Vite 配置：
// base: './' 让打包产物可以直接以静态文件方式双击 / 任意路径部署打开
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
