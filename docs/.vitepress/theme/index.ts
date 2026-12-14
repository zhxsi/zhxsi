import { h } from 'vue';
import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import BackToAppLink from '../components/BackToAppLink.vue';
import DemoPreview from '../components/DemoPreview.vue';
import './custom.css';

const theme: Theme = {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'nav-bar-content-after': () => h(BackToAppLink),
      'nav-screen-content-after': () => h(BackToAppLink),
    });
  },
  enhanceApp({ app }) {
    app.component('DemoPreview', DemoPreview);
  },
};

export default theme;
