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

    return h(DefaultTheme.Layout)
  }
} satisfies Theme
