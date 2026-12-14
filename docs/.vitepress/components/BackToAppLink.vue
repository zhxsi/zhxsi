<template>
  <a class="vp-back-app-link" href="/stage1">主应用演示</a>
</template>

<style scoped>
.vp-back-app-link {
  display: inline-flex;
  align-items: center;
  margin-left: 12px;
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid var(--vp-c-divider);
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-text-1);
  text-decoration: none;
  transition: border-color 0.2s ease, color 0.2s ease;
}

.vp-back-app-link:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}
</style>
