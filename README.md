# @craun718/yudao-auth-module

框架无关的前端 RBAC 鉴权模块，负责管理当前会话的角色/权限，并为 Vue 3 和 React 提供适配。登录、token 存储/刷新和后端 API 由宿主应用提供，通过 `setSession` 把已认证用户的权限快照交给本模块。

> 该模块的前端判断用于控制导航和界面显示。服务端必须独立校验每个受保护的 API。

## 安装

核心、React 与 Vue 适配器是三个独立包：

| 包 | 源码目录 | 用途 |
| --- | --- | --- |
| `@craun718/yudao-auth-module` | `packages/core` | 框架无关的鉴权控制器 |
| `@craun718/yudao-auth-module-react` | `packages/react` | React Hook，依赖核心与 React |
| `@craun718/yudao-auth-module-vue` | `packages/vue` | Vue 插件、指令与路由守卫，依赖核心与 Vue |

不限定包管理器及版本。以下命令以 pnpm 为例；消费已构建的包时，按使用的框架安装：

```sh
# 只使用核心鉴权 API
pnpm add @craun718/yudao-auth-module

# React 项目
pnpm add @craun718/yudao-auth-module @craun718/yudao-auth-module-react react

# Vue 项目
pnpm add @craun718/yudao-auth-module @craun718/yudao-auth-module-vue vue
```

Vue Router 守卫是可选能力，使用时再安装 `vue-router`。TypeScript React 项目还需要按 React 版本安装对应的 `@types/react`（React 19 可用 `@types/react@^19`）。

仓库根目录是工作区管理入口，库包位于 `packages/` 下。

## 通过 submodule 接入

三种包管理器的 Git 操作相同。以 React 宿主为例，在宿主仓库根目录添加源码：

```sh
git submodule add <本库的 Git 地址> vendor/auth-module
```

安装、构建均从宿主仓库根目录执行，由宿主管理并提交自己的 lockfile。保留宿主已有的 workspace 配置和应用的 React 依赖，只加入本库的 `core` 与 `react` 两个包。目录通配符也应避免纳入 `vendor/auth-module/packages/vue` 或本库根目录。

| 包管理器 | workspace 配置位置 | 应用引用本地包的写法 | 宿主锁文件 |
| --- | --- | --- | --- |
| pnpm | `pnpm-workspace.yaml` | `workspace:*` | `pnpm-lock.yaml` |
| npm | 根 `package.json` 的 `workspaces` | 普通版本范围，如 `^0.1.0` | `package-lock.json` |
| Yarn 2+ | 根 `package.json` 的 `workspaces` | `workspace:*` | `yarn.lock` |

### pnpm

在宿主的 `pnpm-workspace.yaml` 中保留已有配置，并只加入需要的包：

```yaml
packages:
  - 'vendor/auth-module/packages/core'
  - 'vendor/auth-module/packages/react'

linkWorkspacePackages: true
```

`linkWorkspacePackages` 让适配器通过其声明的 `^0.1.0` 版本范围依赖本地核心包。当前本库包版本为 `0.1.0`。

在实际使用本库的 React 应用的 `package.json` 中加入：

```json
{
  "dependencies": {
    "@craun718/yudao-auth-module": "workspace:*",
    "@craun718/yudao-auth-module-react": "workspace:*"
  }
}
```

在宿主根目录执行：

```sh
pnpm install
pnpm --filter '@craun718/yudao-auth-module-react...' run build
```

过滤器末尾的 `...` 选中 React 包及其工作区依赖，构建时先构建核心，再构建 React 适配器。详见 [pnpm workspaces](https://pnpm.io/workspaces) 和 [过滤规则](https://pnpm.io/filtering)。

### npm

在宿主根 `package.json` 的 `workspaces` 中加入以下目录，保留已有项：

```json
{
  "private": true,
  "workspaces": [
    "vendor/auth-module/packages/core",
    "vendor/auth-module/packages/react"
  ]
}
```

在实际使用本库的 React 应用的 `package.json` 中声明与本地包版本匹配的范围：

```json
{
  "dependencies": {
    "@craun718/yudao-auth-module": "^0.1.0",
    "@craun718/yudao-auth-module-react": "^0.1.0"
  }
}
```

在宿主根目录安装并依次构建：

```sh
npm install
npm run build --workspace=@craun718/yudao-auth-module
npm run build --workspace=@craun718/yudao-auth-module-react
```

npm 会链接匹配的本地 workspace。这里显式先构建核心、再构建 React 包；`npm run build --workspaces` 按 workspace 配置顺序运行，不会按依赖关系自动排序。详见 [npm workspaces](https://docs.npmjs.com/cli/v11/using-npm/workspaces/)。

### Yarn

在宿主根 `package.json` 的 `workspaces` 中加入与 npm 示例相同的两个目录，并保留已有项。Yarn 2+ 的应用依赖可使用 `workspace:*`：

```json
{
  "dependencies": {
    "@craun718/yudao-auth-module": "workspace:*",
    "@craun718/yudao-auth-module-react": "workspace:*"
  }
}
```

在宿主根目录安装并依次构建：

```sh
yarn install
yarn workspace @craun718/yudao-auth-module run build
yarn workspace @craun718/yudao-auth-module-react run build
```

Yarn 1 使用 npm 示例中的普通版本范围；上述逐包构建命令保持一致。详见 [Yarn workspaces](https://yarnpkg.com/features/workspaces) 和 [Yarn 1 workspaces](https://classic.yarnpkg.com/lang/en/docs/workspaces/)。

以上三种方式只纳入核心与 React 包时，都不会因为本库安装 Vue、Vue Router 或 `vue-tsc`。Vue 宿主将示例中的 `react` 目录、适配器包名和构建命令替换为 `vue` 即可，并保留应用自己的 Vue 依赖。

新克隆的仓库及 CI 需要先执行 `git submodule update --init --recursive`。构建产物不提交到 Git，宿主构建前需要先构建选中的库包；更新 submodule 后也需重新安装、构建。

## 本仓库开发

本仓库本地构建与测试使用 Node.js `^22.12.0 || ^24.0.0 || >=26.0.0`，与 Vitest 5 的要求一致：

```sh
pnpm install
pnpm check
```

根目录执行 `pnpm install` 会安装全部三个工作区包的开发依赖，因此会包含 Vue 工具链。React 宿主应使用上节的选择性 workspace 配置。

`check` 脚本按核心、React、Vue 的顺序运行各包的类型检查、lint、测试、构建和包入口检查。根脚本可通过 npm、Yarn 等包管理器调用，内部不会调用 pnpm。

也可以只构建、检查指定适配器及核心：

```sh
node scripts/workspace.mjs build react
node scripts/workspace.mjs check react
```

核心与 React 包使用 `tsc`，Vue 包使用 `vue-tsc` 完成类型检查与声明生成。TypeScript 当前采用 6.x，以兼容 Vue 工具链；`vue-tsc` 仅在 Vue 包的开发依赖中声明。升级依赖时应先确认工具之间的兼容性。

## CI 与发版

GitHub Actions 在每次 push 和 pull request 时，使用 Node.js 22、24、26 分别运行 `pnpm check`，覆盖三个包的类型检查、lint、测试、构建和包入口检查。CI 固定使用 pnpm 11.25.0，并通过 `--frozen-lockfile` 安装依赖。

推送 `v<版本号>` 格式的 tag（如 `v0.1.0`）会在全部检查通过后自动创建 GitHub Release，生成发布说明，并附上核心、React、Vue 三个包的 `.tgz` 文件和 `SHA256SUMS` 校验文件。`v0.2.0-rc.1` 等预发布 tag 会创建 GitHub prerelease。

发版前同步修改根目录及三个包的 `package.json` 版本号，并更新适配器对核心包的依赖范围、锁文件及文档中的版本示例。tag 必须与四个 `package.json` 的版本一致，否则 CI 会阻止发版。先提交版本变更，再执行：

```sh
node scripts/check-release.mjs v0.1.0
git tag -a v0.1.0 -m "Release v0.1.0"
git push origin v0.1.0
```

Release 使用 GitHub Actions 自带的 `GITHUB_TOKEN`，无需额外配置发布密钥。当前流程发布到 GitHub Release；npm registry 发布需单独配置。

## React 接入

核心控制器不依赖框架，React 组件通过 `useAuth(auth)` 订阅会话更新：

```tsx
import { createAuth } from '@craun718/yudao-auth-module'
import { useAuth } from '@craun718/yudao-auth-module-react'

const auth = createAuth()

function CreateUserButton() {
  const currentAuth = useAuth(auth)
  return currentAuth.hasPermission('system:user:create')
    ? <button>新建用户</button>
    : null
}

// 登录成功后更新，所有订阅此控制器的组件会重新渲染
auth.setSession({ userId: 1, roles: ['admin'], permissions: ['system:user:create'] })
```

## Vue 接入

```ts
import { createApp } from 'vue'
import { createRouter } from 'vue-router'
import { createAuthPlugin } from '@craun718/yudao-auth-module-vue'

const authPlugin = createAuthPlugin()
const app = createApp(App)
const router = createRouter({ history, routes })
app.use(authPlugin, router)
app.use(router)

// 登录及调用 /system/auth/get-permission-info 后，映射后端字段到稳定的数据结构
const permissionInfo = await api.getPermissionInfo()
authPlugin.auth.setSession({
  userId: permissionInfo.user.id,
  roles: permissionInfo.roles,
  permissions: permissionInfo.permissions
})

// 登出或登录失效时清理
// authPlugin.auth.setSession(null)
```

模板权限：

```vue
<el-button v-permission="'system:user:create'">新建用户</el-button>
<el-button v-role="['admin', 'operator']">管理操作</el-button>
```

路由权限元数据默认读 `permissions` 和 `roles`：

```ts
{ path: '/users', component: Users, meta: { permissions: ['system:user:query'] } }
```

没有权限时守卫导航到名为 `forbidden` 的路由；宿主需配置该页面。可通过 `routePermissionKey`、`routeRoleKey` 自定义字段名。

## 接口约定

- `AuthSession`: `{ userId?, roles: string[], permissions: string[] }`
- `setSession(session | null)`: 登录后设置权限快照；退出时传 `null`。
- `hasPermission(value, mode?)` / `hasRole(value, mode?)`: 默认满足任意一个；传 `every` 要求全部满足。
- `canAccess(route)`: 按 `route.meta.permissions` 与 `route.meta.roles` 检查路由。
- 默认 `*:*:*` 拥有全部权限，`super_admin` 满足全部角色检查，可在创建插件时覆盖。

本模块不发起网络请求、不负责认证协议、租户隔离、权限分配 UI 或后端授权规则。宿主负责将登录态与后端用户权限映射为 `AuthSession`。

## 许可证

本项目采用 [Apache License 2.0](./LICENSE)。各包的 `license` 字段为 `Apache-2.0`，通过 pnpm 打包时会包含根目录的许可证全文。
