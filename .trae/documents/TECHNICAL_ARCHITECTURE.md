## 1. 架构设计

```mermaid
graph TD
    A["浏览器 (纯前端)"] --> B["React 18 UI 层"]
    B --> C["Zustand 状态管理"]
    C --> D["业务计算模块 (成本/售价/利润)"]
    C --> E["本地持久化 (localStorage)"]
    D --> F["工具函数层"]
    E --> G["方案 CRUD / 搜索"]
```

## 2. 技术描述

- 前端：React@18 + TypeScript + Vite
- 样式：TailwindCSS@3
- 状态管理：Zustand
- 图标：lucide-react
- 数据持久化：localStorage（封装存储工具）
- 后端：无（纯前端应用）
- 数据库：无（本地存储）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 主应用（单页应用，通过 Tab 切换模块，无多路由） |

本项目为单页应用，五大模块通过 Tab 切换展示，不使用路由跳转。

## 4. 数据模型

### 4.1 数据模型定义

```mermaid
erDiagram
    INGREDIENT {
        string id PK
        string name
        string spec
        number purchasePrice
        number lossRate
        string unit
        string createdAt
    }
    DISH {
        string id PK
        string name
        string description
        string createdAt
    }
    DISH_INGREDIENT {
        string id PK
        string dishId FK
        string ingredientId FK
        number quantity
    }
    COMBO {
        string id PK
        string name
        string description
        string createdAt
    }
    COMBO_DISH {
        string id PK
        string comboId FK
        string dishId FK
        number portions
    }
    PRICING {
        number grossMarginRate
        number platformFeeRate
        number packagingFee
        number couponAmount
    }
    PLAN {
        string id PK
        string name
        string keywords
        INGREDIENT[] ingredients
        DISH[] dishes
        DISH_INGREDIENT[] dishIngredients
        COMBO[] combos
        COMBO_DISH[] comboDishes
        PRICING pricing
        string savedAt
    }
```

### 4.2 核心计算逻辑

- 食材有效单价 = 采购价 / (1 - 损耗率)
- 单份菜品成本 = Σ(食材有效单价 × 用量)
- 套餐总成本 = Σ(菜品单份成本 × 份数)
- 建议售价 = (套餐总成本 + 包装费) / (1 - 毛利率 - 平台抽成率)
- 平台到手价 = 建议售价 × (1 - 平台抽成率) - 包装费
- 利润 = 平台到手价 - 套餐总成本 - 优惠券金额
- 成本占比 = 套餐总成本 / 建议售价
