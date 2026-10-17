# @craun718/yudao-auth-module-vue

Vue 3 鉴权插件、权限指令与可选的 Vue Router 守卫，依赖 `@craun718/yudao-auth-module` 核心包。

```ts
import { createAuthPlugin } from '@craun718/yudao-auth-module-vue'

const plugin = createAuthPlugin()
app.use(plugin)
plugin.auth.setSession({ roles: ['admin'], permissions: ['system:user:create'] })
```

使用路由守卫时安装 `vue-router` 并调用 `app.use(plugin, router)`，宿主需提供名为 `forbidden` 的路由。

本包使用 TypeScript 6 与 `vue-tsc` 进行类型检查和声明生成。
