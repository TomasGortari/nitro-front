import { createDirectus, rest, staticToken } from '@directus/sdk'

export function getDirectusServerClient() {
  const config = useRuntimeConfig()

  const url = config.public.directusUrl
  const token = config.directusToken

  if (!url) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Missing DIRECTUS_URL (runtimeConfig.public.directusUrl)'
    })
  }

  if (!token) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Missing DIRECTUS_TOKEN (runtimeConfig.directusToken)'
    })
  }

  return createDirectus(url).with(staticToken(token)).with(rest())
}
