import { h, nextTick, watch } from 'vue'
import { useData, type Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { createMermaidRenderer } from 'vitepress-mermaid-renderer'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout: () => {
    const { isDark } = useData()

    const initializeMermaid = () => {
      createMermaidRenderer({
        theme: isDark.value ? 'dark' : 'default',
        securityLevel: 'strict',
        startOnLoad: false
      })
    }

    nextTick(initializeMermaid)
    watch(isDark, initializeMermaid)

    return h(DefaultTheme.Layout, null, {
      'layout-bottom': () =>
        h('footer', { class: 'wiki-routes-footer' }, [
          h('p', { class: 'wiki-routes-footer__message' }, 'No required route. Wander at your own pace.'),
          h('span', { class: 'reader-routes', role: 'navigation', 'aria-label': 'Ways onward' }, [
            h('a', { href: 'about:blank', target: '_self' }, 'Exit — blank page'),
            h('a', { href: 'https://hybertius.github.io/Acta-Diurna/#pile', target: '_self' }, 'Start your own pile?')
          ])
        ])
    })
  }
} satisfies Theme
