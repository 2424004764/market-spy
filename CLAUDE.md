# CLAUDE.md

本文件为 Claude Code (claude.ai/code) 在此代码仓库中工作时提供指导。

## 项目概述

"菜场情报局" 是一个基于 UniApp 的跨平台移动应用，用于追踪不同菜市场的蔬菜/食品价格。用户可以记录购买价格、查看历史最低价，并与朋友分享优惠信息。

## 项目结构

- **`菜场情报局/`** - 主 UniApp 项目目录（所有开发工作都在这里进行）
  - **`pages/`** - 页面组件（`.vue` 文件）
  - **`pages.json`** - 页面路由和导航配置
  - **`manifest.json`** - App 配置（App ID、权限、平台设置）
  - **`uni.scss`** - 全局 SCSS 变量（主题样式）
  - **`uniCloud-alipay/`** - uniCloud 后端（支付宝云服务）
    - **`database/`** - 数据库表结构和 JQL 查询文件
    - **`cloudfunctions/`** - 云函数
  - **`uni_modules/`** - UniApp 插件/模块（uni-config-center、uni-id-common）

## 技术栈

- **框架**: UniApp + Vue 3（manifest.json 中配置 `vueVersion: "3"`）
- **后端**: uniCloud（云开发，目前使用支付宝云）
- **支持平台**: 微信小程序、支付宝小程序、原生 iOS/Android App
- **语言**: TypeScript

## 关键配置文件

- **`pages.json`** - 在这里注册新页面、配置导航栏样式
- **`manifest.json`** - App 元数据、平台特定配置、权限设置
- **`uni.scss`** - 全局 SCSS 变量（颜色、间距、字体）

## UniCloud 后端

- 数据库操作使用 **JQL 语法**（JavaScript 查询语言）
- `uniCloud-alipay/database/` 中的 JQL 文件可以在 HBuilderX 中直接测试查询
- 生产环境需要配置 Schema 权限
- 参考文档: https://uniapp.dcloud.net.cn/uniCloud/jql.html

### 云函数开发规范

每个云函数目录必须包含以下文件：

1. **`index.obj.js`** - 云函数入口文件（支付宝云必须使用 `.obj.js` 扩展名）
2. **`package.json`** - 云函数配置文件，必须包含：

```json
{
  "name": "云函数名称",
  "dependencies": {},
  "extensions": {
    "uni-cloud-jql": {}
  }
}
```

**注意事项**:
- 支付宝云的文件扩展名必须是 `.obj.js`，不能用 `.js`
- 建议使用 `async/await` 语法，代码更简洁
- 使用 `var` 而非 `const/let`，确保支付宝云兼容性

## UniApp 条件编译

项目使用 UniApp 的条件编译语法：
- `// #ifndef VUE3` / `// #endif` - 非 Vue 3 时排除的代码
- `// #ifdef VUE3` / `// #endif` - 仅在 Vue 3 中执行的代码
- 平台类似语法（`mp-weixin`、`app-plus` 等）

## 开发规范

### 价格显示规范
- 所有价格统一显示两位小数（如：`¥3.50` 而非 `¥3.5`）
- 使用 `Number(price).toFixed(2)` 格式化价格
- 包括：列表价格、详情页价格、折线图标签、输入框等

