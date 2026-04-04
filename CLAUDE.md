# CLAUDE.md

本文件为 Claude Code (claude.ai/code) 在此代码仓库中工作时提供指导。

## 项目概述

"菜场情报局" 是一个基于 UniApp 的微信小程序，用于追踪不同菜市场的蔬菜/食品价格。用户可以记录购买价格、查看历史最低价，并与朋友分享优惠信息。

**平台限制：本项目仅支持微信小程序平台，不需要兼容其他平台。**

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
- **后端**: uniCloud（云开发，使用腾讯云）
- **支持平台**: 微信小程序（仅此平台）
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

### 云对象划分规范

**不同业务使用不同云对象**，按功能模块划分：

| 云对象名称 | 用途 | 方法 |
|-----------|------|------|
| `user` | 用户管理 | login, getInfo, updateProfile |
| `price-record` | 价格记录 | get_list, get_detail, add, update, delete, share, copy |

**原则**：
- 每个云对象只负责一个业务领域
- 登录/用户相关放在 `user` 云对象
- 业务数据操作放在各自的业务云对象
- 不要在一个云对象中混杂多个业务逻辑

### 云函数开发规范

每个云函数目录必须包含以下文件：

1. **`index.obj.js`** - 云函数入口文件（云对象模式）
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
- 建议使用 `async/await` 语法，代码更简洁
- 云对象模式使用 `.obj.js` 扩展名
- 用户登录通过 `uni.login` 获取 code，云函数调用微信接口换取 openid

## UniApp 条件编译

项目使用 UniApp 的条件编译语法：
- `// #ifndef VUE3` / `// #endif` - 非 Vue 3 时排除的代码
- `// #ifdef VUE3` / `// #endif` - 仅在 Vue 3 中执行的代码
- 平台类似语法（`mp-weixin`、`app-plus` 等）

**注意：本项目仅针对微信小程序，不需要使用平台条件编译。**

## 开发规范

### 平台限制
- **仅支持微信小程序**，不需要考虑支付宝、App 等其他平台
- 所有代码按微信小程序标准开发
- 登录使用微信 `uni.login` 获取 code，云函数换取 openid

### 价格显示规范
- 所有价格统一显示两位小数（如：`¥3.50` 而非 `¥3.5`）
- 使用 `Number(price).toFixed(2)` 格式化价格
- 包括：列表价格、详情页价格、折线图标签、输入框等

### 价格颜色规范
- **统一价格颜色**: `#FF5722`（橙红色）
- 应用场景：所有价格显示（价格符号、整数部分、小数部分）
- 包括但不限于：
  - 首页价格卡片
  - 详情页顶部"历史最低"价格
  - 详情页记录列表中的价格
  - 添加页价格输入框提示

### 小程序环境限制规范
- **小程序不支持 DOM API**：不能使用 `document`、`window` 等 Web API
- **状态栏高度获取**：使用 `uni.getSystemInfoSync().statusBarHeight` 获取，不能用 CSS 变量 `var(--status-bar-height)`
- **自定义导航栏实现**：
  - 在 `data` 中添加 `statusBarHeight: 0`
  - 在 `onLoad` 中获取：`const systemInfo = uni.getSystemInfoSync(); this.statusBarHeight = systemInfo.statusBarHeight || 0;`
  - 导航栏使用动态样式：`:style="{ paddingTop: statusBarHeight + 'px' }"`
  - 容器 padding-top 也需要动态调整：`:style="{ paddingTop: (statusBarHeight + 44) + 'px' }"`

