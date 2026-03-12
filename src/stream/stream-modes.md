# LangChain Stream 三种模式说明

本文面向当前仓库的依赖版本编写：

- `langchain: ^1.2.30`
- `@langchain/langgraph: ^1.2.0`

重点解释 `streamMode` 里的三种常用模式：`updates`、`messages`、`custom`。

## 一句话先区分

| 模式 | 关注层级 | 作用 | 数据来源 | 返回粒度 |
| --- | --- | --- | --- | --- |
| `updates` | 图状态 / Agent 步骤 | 看 agent 每一步做了什么 | LangGraph 节点对 state 的更新 | 按 step / 节点增量返回 |
| `messages` | LLM 输出流 | 看模型正在吐什么 token | 任意触发 LLM 调用的 graph node | 按 token / message chunk 返回 |
| `custom` | 业务事件 | 看你自己定义的进度或状态 | 你在 node / tool 里手动 `writer(...)` 发出的数据 | 完全由你决定 |

## 先理解通用返回规律

`agent.stream(...)` 或 `graph.stream(...)` 返回的是一个 `AsyncIterable`，你要用 `for await ... of` 消费。

返回形状会因为是否开启多个模式、是否开启子图而变化。

### 1. 只开一个模式

返回值就是这个模式自己的 `chunk`。

```ts
for await (const chunk of await agent.stream(input, { streamMode: "updates" })) {
  console.log(chunk);
}
```

### 2. 同时开多个模式

返回值会变成二元组：

```ts
[mode, chunk]
```

例如：

```ts
for await (const [mode, chunk] of await agent.stream(input, {
  streamMode: ["updates", "messages", "custom"],
})) {
  console.log(mode, chunk);
}
```

这里的 `mode` 就是 `"updates" | "messages" | "custom"` 之一。

### 3. 开启 `subgraphs: true`

如果是 LangGraph 场景，并且开启了 `subgraphs: true`，返回值前面还会多一层 `namespace`。

- 单模式时：`[namespace, chunk]`
- 多模式时：`[namespace, mode, chunk]`

其中 `namespace` 是一个字符串数组，用来表示当前数据来自哪个子图路径，例如：

```ts
["parent_node:<task_id>", "child_node:<task_id>"]
```

对大多数只看 `createAgent(...).stream(...)` 的场景，先记住前两条就够用了。

## updates

### 作用

`updates` 用来看 agent 或 graph 的执行进度。

它不是 token 流，而是“某个节点执行完以后，state 新增/修改了什么”。

如果一个带工具的 agent 走了一轮“模型决定调工具 -> 工具执行 -> 模型总结答案”，你一般会看到类似 3 次更新：

1. `model` 节点返回一条带 `tool_calls` 的 `AIMessage`
2. `tools` 节点返回一条 `ToolMessage`
3. `model` 节点返回最终 `AIMessage`

### 数据来自哪里

来自 LangGraph 节点返回的 state update。

本质上，节点会返回类似这样的对象：

```ts
return {
  messages: [...],
};
```

LangGraph 把它归并进 state，同时在 `updates` 流里把这次增量吐出来。

所以：

- 在 `createAgent(...)` 里，常见来源是 `model` 节点和 `tools` 节点
- 在自定义 `StateGraph` 里，来源就是你自己 `.addNode(...)` 注册的每个节点

### 返回的数据是什么

单模式下，`updates` 返回的是一个“按节点名分组的增量对象”。

常见样子：

```ts
{
  model: {
    messages: [AIMessage]
  }
}
```

或：

```ts
{
  tools: {
    messages: [ToolMessage]
  }
}
```

在普通 `StateGraph` 里，也经常看到：

```ts
{
  refineTopic: { topic: "ice cream and cats" }
}
```

### 返回格式

最常见的三种形状：

```ts
// 单模式
UpdateChunk

// 多模式
["updates", UpdateChunk]

// subgraphs: true
[namespace, UpdateChunk]
// 或
[namespace, "updates", UpdateChunk]
```

其中 `UpdateChunk` 可以理解成：

```ts
type UpdateChunk = Record<string, Record<string, unknown>>;
```

在 agent 场景里，通常就是：

```ts
type AgentUpdateChunk = {
  [nodeName: string]: Partial<AgentState>;
};
```

### 应用场景

- 做“步骤面板”或“Agent 正在执行第几步”
- 展示工具调用链
- 记录一次 agent run 的关键节点产物
- 调试为什么 agent 进入了某个工具
- 想看“语义级进度”，而不是字符级 token 流

### 什么时候优先选它

当你最关心的是“agent 走到了哪一步、每一步产出了什么”，优先用 `updates`。

如果你只想做类似：

- `思考中...`
- `正在调用 get_weather...`
- `工具返回结果了`
- `正在组织最终答案...`

那 `updates` 往往比 `messages` 更稳，也更容易消费。

## messages

### 作用

`messages` 用来拿 LLM 的流式输出。

它返回的不是整个步骤结果，而是模型输出过程中的 message chunk，也就是更细粒度的 token 流。

### 数据来自哪里

来自“任意发生了 LLM 调用的 graph node”。

注意这里有两个关键点：

1. 来源不是整个 agent state，而是底层模型调用本身
2. 即使你在业务代码里写的是 `model.invoke(...)`，LangGraph 也能把内部产生的 token 流拦出来作为 `messages` 输出

所以 `messages` 的来源层级比 `updates` 更靠下：

- `updates` 看的是节点执行后对 state 的影响
- `messages` 看的是节点内部 LLM 调用时吐出的内容

### 返回的数据是什么

`messages` 模式返回一个二元组：

```ts
[token, metadata]
```

根据当前本地类型定义，核心类型可以理解成：

```ts
type MessageChunk = [BaseMessage, Record<string, any>];
```

在实际 agent 场景里，`token` 通常是：

- `AIMessageChunk`
- 某些阶段也可能是别的 `BaseMessage` 子类

`metadata` 是一个对象，官方示例里最常用的是：

```ts
metadata.langgraph_node
```

常见写法：

```ts
for await (const [token, metadata] of await agent.stream(input, {
  streamMode: "messages",
})) {
  console.log(metadata.langgraph_node);
  console.log(token.contentBlocks);
}
```

### `token` 里常见有哪些内容

最常见会用到这些字段：

- `token.content`
- `token.text`
- `token.contentBlocks`
- `token.tool_call_chunks`
- `token.response_metadata`
- `token.usage_metadata`

其中：

- 普通文本输出时，你通常关心 `content` 或 `contentBlocks`
- 模型正在构造工具调用时，常会看到 `tool_call_chunks`
- 如果模型支持 reasoning / thinking token，可以在 `contentBlocks` 里筛 `type === "reasoning"`

### 返回格式

最常见的三种形状：

```ts
// 单模式
[token, metadata]

// 多模式
["messages", [token, metadata]]

// subgraphs: true
[namespace, [token, metadata]]
// 或
[namespace, "messages", [token, metadata]]
```

### 应用场景

- 实现 Chat UI 的逐字打印
- 在前端实时显示模型输出
- 观察模型何时开始发起 tool call
- 拆分 reasoning token / 普通文本 token
- 做更细粒度的 tracing

### 什么时候优先选它

当你最关心的是“模型此刻正在吐什么”，优先用 `messages`。

比如：

- 打字机效果
- 实时渲染 Markdown
- 边生成边解析结构
- 观察 tool call 参数是怎么一点点生成出来的

## custom

### 作用

`custom` 用来流式发送你自己定义的数据。

它不是 LangChain 自动生成的。只有你主动调用 `writer(...)`，它才会出现。

### 数据来自哪里

来自你在 LangGraph node / tool 里手动写出的数据。

常见写法有两种：

```ts
config.writer?.(chunk);
```

或：

```ts
const writer = getWriter();
writer?.(chunk);
```

也就是说，`custom` 的来源完全由你控制。

### 返回的数据是什么

就是你写进去的那个值本身，没有固定 schema。

你可以发：

- `string`
- `number`
- `boolean`
- `object`
- `array`

例如：

```ts
config.writer?.("Looking up city: San Francisco");

config.writer?.({
  type: "progress",
  current: 50,
  total: 100,
});
```

那么 `custom` 流里收到的就是这两个值本身。

### 返回格式

最常见的三种形状：

```ts
// 单模式
chunk

// 多模式
["custom", chunk]

// subgraphs: true
[namespace, chunk]
// 或
[namespace, "custom", chunk]
```

这里的 `chunk` 类型本质上是 `unknown`，需要你自己约定。

### 应用场景

- 工具执行进度条
- 长任务状态广播
- 分页抓取进度，例如“已抓取 20/100 条”
- 服务端把中间业务状态推给前端
- 给前端发结构化事件，例如 `{ type: "tool_progress", ... }`

### 什么时候优先选它

当你需要展示的是“业务进度”，而不是“模型 token”或“节点状态”，优先用 `custom`。

一个很典型的区分是：

- `updates` 适合告诉你“工具节点执行完了”
- `custom` 适合告诉你“工具内部已经查完第 3 页，现在 300/1000 条”

### 一个容易忽略的点

官方文档特别提醒过：

如果你的 tool / node 签名里显式依赖了 `config.writer`，那它脱离 LangGraph 执行上下文单独调用时，需要你自己提供 writer，否则对应逻辑拿不到输出通道。

## 三者最核心的区别

### 1. 抽象层级不同

- `updates`：步骤级 / 状态级
- `messages`：模型 token 级
- `custom`：业务事件级

### 2. 是否自动产生不同

- `updates`：自动产生
- `messages`：只要有 LLM 流输出就自动产生
- `custom`：必须手动 `writer(...)`

### 3. 数据结构稳定性不同

- `updates`：相对稳定，围绕 state
- `messages`：取决于消息 chunk 和模型输出阶段
- `custom`：完全取决于你自己的 schema 设计

### 4. 频率不同

- `updates`：频率低，一般一步一次或几次
- `messages`：频率最高，几乎 token 级
- `custom`：频率由你自己决定

## 怎么选

### 只想看 agent 进度

选 `updates`

### 只想做打字机效果

选 `messages`

### 只想做工具进度条

选 `custom`

### 常见组合

```ts
// 一边渲染步骤，一边渲染 token
streamMode: ["updates", "messages"]

// 一边渲染步骤，一边渲染 token，一边展示工具内部进度
streamMode: ["updates", "messages", "custom"]
```

## 和当前仓库示例的对应关系

- [agentStream.ts](./agentStream.ts)：演示的是 `updates`
- [messageStream.ts](./messageStream.ts)：演示的是 `messages`
- 当前仓库还没有 `custom` 的对应示例文件，但它的写法就是在 node / tool 里使用 `config.writer?.(...)`

## 一个对照示例

同一个天气 agent，如果同时开三种模式，你可以这样理解：

- `updates`：告诉你 `model -> tools -> model` 这三步分别完成了什么
- `messages`：告诉你最终回答文本正一个 token 一个 token 地生成
- `custom`：告诉你工具内部现在查到第几步，比如“正在请求天气 API”“已经拿到城市经纬度”

## 参考

- LangChain Streaming: https://docs.langchain.com/oss/javascript/langchain/streaming/overview
- LangGraph Streaming: https://docs.langchain.com/oss/javascript/langgraph/streaming
- 本地类型定义：
  - `node_modules/@langchain/langgraph/dist/pregel/types.d.ts`
  - `node_modules/langchain/dist/agents/ReactAgent.d.ts`
  - `node_modules/@langchain/langgraph/dist/pregel/runnable_types.d.ts`
