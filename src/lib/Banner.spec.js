import './Banner.svelte'
import Cookies from 'js-cookie'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

const cookieName = 'test_gdpr'

function finishImmediately () {
  const animation = { cancel () {} }
  setTimeout(() => animation.onfinish?.())
  return animation
}

async function mountBanner (cookieConfig) {
  const element = document.createElement('cookie-consent-banner')
  element.setAttribute('cookie-name', cookieName)
  element.setAttribute('cookie-config', JSON.stringify(cookieConfig))
  document.body.append(element)
  await vi.waitFor(() => expect(element.shadowRoot.querySelector('.cookieConsentWrapper')).not.toBeNull())
}

beforeEach(() => {
  Element.prototype.animate = finishImmediately
})

afterEach(() => {
  document.body.innerHTML = ''
  delete Element.prototype.animate
  Cookies.remove(cookieName, { domain: 'example.com' })
  Cookies.remove(cookieName)
})

describe('when the existing consent cookie is invalid', () => {
  test.each([
    { configured: 'no options', cookieConfig: {} },
    { configured: 'a path', cookieConfig: { path: '/' } },
    { configured: 'a domain', cookieConfig: { domain: 'example.com', path: '/' } },
    { configured: 'a max-age', cookieConfig: { path: '/', 'max-age': '300' } },
    { configured: 'a capitalised Max-Age', cookieConfig: { path: '/', 'Max-Age': '300' } }
  ])('removes the cookie when cookieConfig has $configured', async ({ cookieConfig }) => {
    Cookies.set(cookieName, 'not-valid-consent', cookieConfig)
    expect(Cookies.get(cookieName)).toBe('not-valid-consent')

    await mountBanner(cookieConfig)

    expect(Cookies.get(cookieName)).toBeUndefined()
  })
})
