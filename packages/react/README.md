# @craun718/yudao-auth-module-react

React 18+ 鉴权 Hook，依赖 `@craun718/yudao-auth-module` 核心包。开发与构建本包无需 Vue 或 `vue-tsc`。

```tsx
import { createAuth } from '@craun718/yudao-auth-module'
import { useAuth } from '@craun718/yudao-auth-module-react'

const auth = createAuth()

function CreateButton() {
  const currentAuth = useAuth(auth)
  return currentAuth.hasPermission('system:user:create') ? <button>新建</button> : null
}
```

在宿主 workspace 中同时包含本包与核心包，并先构建核心。
