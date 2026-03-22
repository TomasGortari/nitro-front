// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui'
  ],
  devtools: {
    enabled: true
  },

  css: ['~/assets/css/main.css', '~/assets/css/nitro.css'],
  runtimeConfig: {
    directusToken: process.env.DIRECTUS_TOKEN,
    public: {
      directusUrl: process.env.DIRECTUS_URL
    }
  },

  routeRules: {
    '/': { prerender: true }
  },
  devServer: {
    host: '0.0.0.0'
  },

  compatibilityDate: '2025-01-15',

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  }
})
