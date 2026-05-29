# 置顶排序优化

**日期**: 2026-05-29
**状态**: 已批准
**范围**: 置顶条目的自定义排序

## 背景

当前置顶功能是简单的 boolean 开关，多个置顶条目之间只能按生日日期排序，无法自定义顺序。

## 目标

- 支持置顶条目之间的自定义排序
- 保持向后兼容（现有 Markdown 数据不需手动修改）

## 数据模型

```typescript
// types.ts
export interface BirthdayEntry {
  // ... existing fields ...
  pinned?: boolean;
  pinOrder?: number;  // 新增：排序权重，数字越大越靠前，默认 0
}
```

- `pinned === true` 时 `pinOrder` 有意义
- `pinned === false/undefined` 时 `pinOrder` 忽略
- 默认值：`undefined`（等同于 `0`）

## Markdown 表格

新增第 8 列"排序"：

```
| 名字 | 月份 | 日期 | 历法 | 出生年 | 备注 | 置顶 | 排序 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 小明 | 5 | 29 | 公历 | 1995 | 好友 | yes | 2 |
| 小红 | 6 | 1 | 公历 | | 同学 | yes | 1 |
| 老王 | 8 | 15 | 农历 | | | | |
```

读取兼容：无第 8 列、空值、非数字时 `pinOrder = undefined`。

## 排序逻辑

`sortByUpcomingBirthday` 修改为：

1. 置顶 (`pinned === true`) 排在前面
2. 置顶内部按 `pinOrder` 降序（数字越大越靠前）
3. `pinOrder` 相同时按天数升序（更近的生日排前面）
4. 非置顶条目按天数升序

## UI 变更

### 卡片展开后操作栏

仅当 `pinned === true` 时显示 ↑/↓ 按钮：

```
[编辑] [📌置顶] [↑] [↓] [删除]
```

- ↑ 点击：将当前条目的 `pinOrder` 设为所有置顶条目中最大值 + 1（移到最前）
- ↓ 点击：将当前条目的 `pinOrder` 设为所有置顶条目中最小值 - 1（移到最后）
- 具体实现：↑ = `pinOrder = maxPinOrder + 1`，↓ = `pinOrder = minPinOrder - 1`

### 列表模式

列表模式的 entry card 也同步添加 ↑/↓ 按钮。

## 改动文件

| 文件 | 改动 |
|------|------|
| `src/types.ts` | `BirthdayEntry` 新增 `pinOrder?: number` |
| `src/utils.ts` | `sortByUpcomingBirthday` 增加 `pinOrder` 排序 |
| `src/main.ts` | `parseBirthdayTable` 读取第 8 列，`generateBirthdayTable` 写入第 8 列 |
| `src/components/CardMinimal.ts` | 展开详情增加 ↑/↓ 按钮 |
| `src/components/CardPoker.ts` | 展开详情增加 ↑/↓ 按钮 |
| `src/views.ts` | 列表模式 entry 增加 ↑/↓ 按钮 |
| `styles.css` | ↑/↓ 按钮样式 |
