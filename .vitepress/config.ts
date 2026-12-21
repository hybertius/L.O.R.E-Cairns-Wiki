export default {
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
      'visitor-interface-components.md',
    'Acta Diurna/Project Overview & Design Intent.md': 'acta-diurna/index.md',
    'Acta Diurna/Getting Started.md': 'acta-diurna/getting-started.md',
    'Acta Diurna/Troubleshooting & Known Issues.md':
      'acta-diurna/troubleshooting-and-known-issues.md',
    'Acta Diurna/Application Screens & Navigation/Application Screens & Navigation.md':
      'acta-diurna/screens/index.md',
    'Acta Diurna/Application Screens & Navigation/Home Screen & Excerpt Carousel.md':
      'acta-diurna/screens/home-screen-and-excerpt-carousel.md',
    'Acta Diurna/Application Screens & Navigation/My Pile & Saved Stones.md':
      'acta-diurna/screens/my-pile-and-saved-stones.md',
    'Acta Diurna/Application Screens & Navigation/Write Screen & Draft Checkpoint.md':
      'acta-diurna/screens/write-screen-and-draft-checkpoint.md',
    'Acta Diurna/Application Screens & Navigation/Planning Flow & Activity Recommendation.md':
      'acta-diurna/screens/planning-flow-and-activity-recommendation.md',
    'Acta Diurna/Application Screens & Navigation/Tender Campfire Fire Log.md':
      'acta-diurna/screens/tender-campfire-fire-log.md',
    'Acta Diurna/Application Screens & Navigation/Routing, Navigation & Shared State.md':
      'acta-diurna/screens/routing-navigation-and-shared-state.md',
    'Acta Diurna/Storage, Persistence & Data Management/Storage, Persistence & Data Management.md':
      'acta-diurna/storage/index.md',
    'Acta Diurna/Storage, Persistence & Data Management/Storage Keys and Envelope Formats.md':
      'acta-diurna/storage/storage-keys-and-envelope-formats.md',
    'Acta Diurna/Storage, Persistence & Data Management/Backup Export and Restore.md':
      'acta-diurna/storage/backup-export-and-restore.md',
    'Acta Diurna/Storage, Persistence & Data Management/Lock-Backed Update Path and Concurrency Contract.md':
      'acta-diurna/storage/lock-backed-update-path-and-concurrency-contract.md',
    'Acta Diurna/Storage, Persistence & Data Management/Storage Failure Modes and Troubleshooting.md':
      'acta-diurna/storage/storage-failure-modes-and-troubleshooting.md',
    'Acta Diurna/Architecture & Technology Stack.md':
      'acta-diurna/architecture-and-technology-stack.md',
    'Acta Diurna/Domain Model & Data Shapes.md':
      'acta-diurna/domain-model-and-data-shapes.md',
    'Acta Diurna/Module API Reference.md': 'acta-diurna/module-api-reference.md',
    'Acta Diurna/Internationalization & Locale Handling.md':
      'acta-diurna/internationalization-and-locale-handling.md',
    'Acta Diurna/Styles, Tokens & Responsive Layout.md':
      'acta-diurna/styles-tokens-and-responsive-layout.md',
    'Acta Diurna/Testing & Reliability Checks.md':
      'acta-diurna/testing-and-reliability-checks.md',
    'Acta Diurna/Deployment & Static Packaging.md':
      'acta-diurna/deployment-and-static-packaging.md'
  },
  themeConfig: {
    nav: [
      { text: 'Start Here', link: '/' },
      { text: 'Collections', link: '/collections/' },
      { text: 'Acta Diurna', link: '/acta-diurna/' },
      { text: 'Contributing', link: '/contributing/' }
    ],
    sidebar: {
      '/acta-diurna/': [
        {
          text: 'Getting oriented',
          items: [
            { text: 'Project Overview & Design Intent', link: '/acta-diurna/' },
            { text: 'Getting Started', link: '/acta-diurna/getting-started.html' },
            {
              text: 'Troubleshooting & Known Issues',
              link: '/acta-diurna/troubleshooting-and-known-issues.html'
            }
          ]
        },
        {
          text: 'Screens & navigation',
          items: [
            { text: 'Overview', link: '/acta-diurna/screens/' },
            {
              text: 'Home Screen & Excerpt Carousel',
              link: '/acta-diurna/screens/home-screen-and-excerpt-carousel.html'
            },
            {
              text: 'My Pile & Saved Stones',
              link: '/acta-diurna/screens/my-pile-and-saved-stones.html'
            },
            {
              text: 'Write Screen & Draft Checkpoint',
              link: '/acta-diurna/screens/write-screen-and-draft-checkpoint.html'
            },
            {
              text: 'Planning Flow & Activity Recommendation',
              link: '/acta-diurna/screens/planning-flow-and-activity-recommendation.html'
            },
            {
              text: 'Tender Campfire Fire Log',
              link: '/acta-diurna/screens/tender-campfire-fire-log.html'
            },
            {
              text: 'Routing, Navigation & Shared State',
              link: '/acta-diurna/screens/routing-navigation-and-shared-state.html'
            }
          ]
        },
        {
          text: 'Storage & persistence',
          items: [
            { text: 'Overview', link: '/acta-diurna/storage/' },
            {
              text: 'Storage Keys and Envelope Formats',
              link: '/acta-diurna/storage/storage-keys-and-envelope-formats.html'
            },
            {
              text: 'Backup Export and Restore',
              link: '/acta-diurna/storage/backup-export-and-restore.html'
            },
            {
              text: 'Lock-Backed Update Path and Concurrency Contract',
              link: '/acta-diurna/storage/lock-backed-update-path-and-concurrency-contract.html'
            },
            {
              text: 'Storage Failure Modes and Troubleshooting',
              link: '/acta-diurna/storage/storage-failure-modes-and-troubleshooting.html'
            }
          ]
        },
        {
          text: 'Shape & surface',
          items: [
            {
              text: 'Architecture & Technology Stack',
              link: '/acta-diurna/architecture-and-technology-stack.html'
            },
            {
              text: 'Domain Model & Data Shapes',
              link: '/acta-diurna/domain-model-and-data-shapes.html'
            },
            {
              text: 'Module API Reference',
              link: '/acta-diurna/module-api-reference.html'
            },
            {
              text: 'Internationalization & Locale Handling',
              link: '/acta-diurna/internationalization-and-locale-handling.html'
            },
            {
              text: 'Styles, Tokens & Responsive Layout',
              link: '/acta-diurna/styles-tokens-and-responsive-layout.html'
            }
          ]
        },
        {
          text: 'Building & shipping',
          items: [
            {
              text: 'Testing & Reliability Checks',
              link: '/acta-diurna/testing-and-reliability-checks.html'
            },
            {
              text: 'Deployment & Static Packaging',
              link: '/acta-diurna/deployment-and-static-packaging.html'
            }
          ]
        }
      ],
      '/': [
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
      ]
    },
    outline: {
      label: 'On this cairn'
    },
    search: {
      provider: 'local'
    }
  }
}
