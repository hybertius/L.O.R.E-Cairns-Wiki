import { withMermaid } from 'vitepress-plugin-mermaid'

export default withMermaid({
  title: 'L.O.R.E. Cairns',
  description: 'A visitor-friendly guide to the Cairns archive and its collections.',
  srcDir: 'repowiki/en/content',
  base: '/L.O.R.E-Cairns-Wiki/',
  cleanUrls: false,
  rewrites: {
    'Collections Reference/Accidentally Wiser Than Intended.md':
      'collections/accidentally-wiser-than-intended.md',
    'Collections Reference/Collections Reference.md':
      'collections/index.md',
    'Collections Reference/Meandering Courier Services — Sloth Express.md':
      'collections/meandering-courier-services-sloth-express.md',
    'Collections Reference/Observations Of Observations - And Visitors.md':
      'collections/observations-of-observations-and-visitors.md',
    'Collections Reference/Retro Cairns - Layered Like An Onion.md':
      'collections/retro-cairns-layered-like-an-onion.md',
    'Collections Reference/Shuckology Department - Elevated Shuck Density Inside.md':
      'collections/shuckology-department-elevated-shuck-density-inside.md',
    'Collections Reference/The Cairns Archive - For Those Who Dare.md':
      'collections/the-cairns-archive-for-those-who-dare.md',
    'Collections Reference/The Lemonade Treasury Department.md':
      'collections/the-lemonade-treasury-department.md',
    'Collections Reference/The Whats - Temporally Adequate.md':
      'collections/the-whats-temporally-adequate.md',
    'Content Architecture/Archive Build Pipeline and Synchronization.md':
      'architecture/archive-build-pipeline-and-synchronization.md',
    'Content Architecture/Collection Organization and Naming Conventions/Collection Organization and Naming Conventions.md':
      'architecture/collection-organization-and-naming-conventions/index.md',
    'Content Architecture/Collection Organization and Naming Conventions/Collection Types and Purposes.md':
      'architecture/collection-organization-and-naming-conventions/collection-types-and-purposes.md',
    'Content Architecture/Collection Organization and Naming Conventions/Naming Conventions and Navigation Patterns.md':
      'architecture/collection-organization-and-naming-conventions/naming-conventions-and-navigation-patterns.md',
    'Content Architecture/Content Architecture.md':
      'architecture/index.md',
    'Contributing Content/Contributing Content.md':
      'contributing/index.md',
    'Contributing Content/Visitor Stone Submission.md':
      'contributing/visitor-stone-submission.md',
    'Contributing Content/Writing New Cairns.md':
      'contributing/writing-new-cairns.md',
    'Getting Started.md': 'getting-started.md',
    'Site Engine & Build Pipeline/Archive Synchronization Script.md':
      'engineering/archive-synchronization-script.md',
    'Site Engine & Build Pipeline/Build Toolchain & Development Workflow.md':
      'engineering/build-toolchain-and-development-workflow.md',
    'Site Engine & Build Pipeline/Site Engine & Build Pipeline.md':
      'engineering/site-engine-and-build-pipeline.md',
    'Site Engine & Build Pipeline/VitePress Configuration & Site Setup.md':
      'engineering/vitepress-configuration-and-site-setup.md',
    'Troubleshooting.md': 'troubleshooting.md',
    'Visitor Interface Components.md':
      'visitor-interface-components.md'
  },
  themeConfig: {
    nav: [
      { text: 'Start Here', link: '/' },
      { text: 'Collections', link: '/collections/' },
      { text: 'Contributing', link: '/contributing/' }
    ],
    sidebar: [
      {
        text: 'Getting oriented',
        items: [
          { text: 'Getting Started', link: '/getting-started.html' },
          { text: 'Visitor Interface', link: '/visitor-interface-components.html' },
          { text: 'Troubleshooting', link: '/troubleshooting.html' }
        ]
      },
      {
        text: 'Collections',
        items: [
          { text: 'Collections Reference', link: '/collections/' },
          {
            text: 'Accidentally Wiser Than Intended',
            link: '/collections/accidentally-wiser-than-intended.html'
          },
          {
            text: 'Meandering Courier Services — Sloth Express',
            link: '/collections/meandering-courier-services-sloth-express.html'
          },
          {
            text: 'Observations Of Observations - And Visitors',
            link: '/collections/observations-of-observations-and-visitors.html'
          },
          {
            text: 'Retro Cairns - Layered Like An Onion',
            link: '/collections/retro-cairns-layered-like-an-onion.html'
          },
          {
            text: 'Shuckology Department - Elevated Shuck Density Inside',
            link: '/collections/shuckology-department-elevated-shuck-density-inside.html'
          },
          {
            text: 'The Cairns Archive - For Those Who Dare',
            link: '/collections/the-cairns-archive-for-those-who-dare.html'
          },
          {
            text: 'The Lemonade Treasury Department',
            link: '/collections/the-lemonade-treasury-department.html'
          },
          {
            text: 'The Whats - Temporally Adequate',
            link: '/collections/the-whats-temporally-adequate.html'
          }
        ]
      },
      {
        text: 'Content Architecture',
        items: [
          { text: 'Overview', link: '/architecture/' },
          {
            text: 'Archive Build Pipeline and Synchronization',
            link: '/architecture/archive-build-pipeline-and-synchronization.html'
          },
          {
            text: 'Collection Organization and Naming Conventions',
            link: '/architecture/collection-organization-and-naming-conventions/'
          },
          {
            text: 'Collection Types and Purposes',
            link: '/architecture/collection-organization-and-naming-conventions/collection-types-and-purposes.html'
          },
          {
            text: 'Naming Conventions and Navigation Patterns',
            link: '/architecture/collection-organization-and-naming-conventions/naming-conventions-and-navigation-patterns.html'
          }
        ]
      },
      {
        text: 'Contributing',
        items: [
          { text: 'Overview', link: '/contributing/' },
          {
            text: 'Visitor Stone Submission',
            link: '/contributing/visitor-stone-submission.html'
          },
          {
            text: 'Writing New Cairns',
            link: '/contributing/writing-new-cairns.html'
          }
        ]
      },
      {
        text: 'Site Engine & Build Pipeline',
        items: [
          {
            text: 'Overview',
            link: '/engineering/site-engine-and-build-pipeline.html'
          },
          {
            text: 'Archive Synchronization Script',
            link: '/engineering/archive-synchronization-script.html'
          },
          {
            text: 'Build Toolchain & Development Workflow',
            link: '/engineering/build-toolchain-and-development-workflow.html'
          },
          {
            text: 'VitePress Configuration & Site Setup',
            link: '/engineering/vitepress-configuration-and-site-setup.html'
          }
        ]
      }
    ],
    outline: {
      label: 'On this cairn'
    },
    search: {
      provider: 'local'
    }
  },
  mermaid: {
    securityLevel: 'strict'
  }
})
