# @craun718/yudao-auth-module

框架无关的前端 RBAC 鉴权控制器，不依赖 Vue 或 React。

```ts
import { createAuth } from '@craun718/yudao-auth-module'

const auth = createAuth()
auth.setSession({ roles: ['admin'], permissions: ['system:user:create'] })
auth.hasPermission('system:user:create')
```

React 适配器使用 `@craun718/yudao-auth-module-react`，Vue 适配器使用 `@craun718/yudao-auth-module-vue`。宿主负责登录、token 与后端 API，服务端必须独立校验授权。
