# @yudao/auth-module

框架无关的前端 RBAC 鉴权模块，负责管理当前会话的角色/权限，并为 Vue 3 和 React 提供适配。登录、token 存储/刷新和后端 API 由宿主应用提供，通过 `setSession` 把已认证用户的权限快照交给本模块。

> 该模块的前端判断用于控制导航和界面显示。服务端必须独立校验每个受保护的 API。

## 安装

核心不要求安装 Vue 或 React。按项目使用的框架安装适配器所需的 peer dependency：

```sh
# 只使用核心鉴权 API
pnpm add @yudao/auth-module

# React 项目
pnpm add @yudao/auth-module react

# Vue 项目
pnpm add @yudao/auth-module vue
```

Vue Router 守卫是可选能力，使用时再安装 `vue-router`。TypeScript React 项目还需要按 React 版本安装对应的 `@types/react`（React 19 可用 `@types/react@^19`）。

本仓库本地构建与测试使用 Node.js `^22.12.0 || ^24.0.0 || >=26.0.0`，与 Vitest 5 的要求一致：

```sh
pnpm install
pnpm check
```

`check` 脚本会依次运行类型检查、lint、测试、构建和包入口检查。

类型检查与声明生成使用 `vue-tsc`，TypeScript 当前采用 6.x，以兼容 Vue 工具链。升级依赖时应先确认工具之间的兼容性。

## React 接入

核心控制器不依赖框架，React 组件通过 `useAuth(auth)` 订阅会话更新：

```tsx
import { createAuth } from '@yudao/auth-module'
import { useAuth } from '@yudao/auth-module/react'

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
import { createAuthPlugin } from '@yudao/auth-module/vue'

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
