import { createDirectus, rest, staticToken } from '@directus/sdk'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()

  const client = createDirectus(config.public.directusUrl)
    .with(staticToken(config.directusToken))
    .with(rest())

  return {
    provide: {
      directus: client
    }
  }
})