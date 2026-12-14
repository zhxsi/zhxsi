<template>
  <div class="min-h-screen bg-[#f8f2e8] text-stone-950">
    <header class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
      <RouterLink class="font-serif text-2xl font-bold" to="/stage1">图表可视化实战</RouterLink>
      <nav class="flex flex-wrap items-center gap-2">
        <RouterLink class="nav-link" to="/stage1">第一关 · 基础</RouterLink>
        <RouterLink class="nav-link" to="/stage2">第二关 · 组件</RouterLink>
        <RouterLink class="nav-link" to="/stage3">第三关 · 周期</RouterLink>
        <RouterLink class="nav-link" to="/stage4">第四关 · 交互</RouterLink>
        <RouterLink class="nav-link" to="/stage5">第五关 · 架构</RouterLink>
        <a class="nav-link" href="/docs/">文档笔记</a>
      </nav>
    </header>

    <RouterView />
  </div>
</template>

<style scoped>
.nav-link {
  border-radius: 999px;
  padding: 8px 14px;
  color: rgb(87 83 78);
  font-size: 14px;
  font-weight: 600;
  transition: background-color 160ms ease, color 160ms ease;
}

.nav-link:hover,
.nav-link.router-link-active {
  background: rgb(41 37 36);
  color: white;
}
</style>
