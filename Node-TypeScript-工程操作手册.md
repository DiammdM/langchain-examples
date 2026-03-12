# Node + TypeScript 工程操作手册（最小必要版）

## 1. 目标
创建一个普通的 Node.js + TypeScript 工程，具备最基础能力：

- 本地运行 TypeScript
- 编译输出到 `dist`
- 类型检查

---

## 2. 环境要求

- Node.js `>= 20`
- npm `>= 10`

检查版本：

```bash
node -v
npm -v
```

---

## 3. 初始化项目

```bash
mkdir my-node-ts-app
cd my-node-ts-app
npm init -y
npm pkg set type="module"
```

---

## 4. 安装必要依赖

只安装最小必要开发依赖：

```bash
npm i -D typescript tsx @types/node
```

说明：

- `typescript`：TypeScript 编译器
- `tsx`：开发时直接运行 `.ts` 文件
- `@types/node`：Node.js 类型定义

---

## 5. 初始化并配置 TypeScript

初始化：

```bash
npx tsc --init
```

将 `tsconfig.json` 调整为：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "rootDir": "src",
    "outDir": "dist",
    "types": ["node"],
    "sourceMap": true
  },
  "include": ["src"],
  "exclude": ["dist", "node_modules"]
}
```

---

## 6. 配置 package.json scripts

在 `package.json` 中加入：

```json
{
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node dist/index.js",
    "typecheck": "tsc --noEmit"
  }
}
```

---

## 7. 项目结构建议

```text
my-node-ts-app/
  src/
    index.ts
  dist/
  package.json
  tsconfig.json
```

---

## 8. 最小示例代码

创建 `src/index.ts`：

```ts
function main() {
  console.log("Hello Node + TypeScript");
}

main();
```

---

## 9. 常用命令

```bash
npm run dev        # 开发模式（监听变更并运行）
npm run typecheck  # 类型检查
npm run build      # 编译到 dist
npm start          # 运行编译后的代码
```
