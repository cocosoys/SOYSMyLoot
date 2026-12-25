<template>
  <router-view />
</template>

<script>
/**
 * 目录节点专用的纯路由出口，
 * 只负责把匹配到的子路由继续往下渲染，不带任何 DOM 外壳 / 侧边栏 / 高度样式。
 * 用于 moduleRoutes 中与后端 SOYSMyLootErpExpansion.menus() 的目录层级对应的中间节点
 * （本插件当前菜单为平铺三页，暂无目录节点；保留该组件供后续 M 类型菜单使用），
 * 避免嵌套 Layout 叠出多层侧边栏或 min-height 外壳。
 */
export default { name: 'NestedRouterView' }
</script>
