import './Banner.svelte'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

function finishImmediately () {
  const animation = { cancel () {} }
  setTimeout(() => animation.onfinish?.())
  return animation
}

async function mount (cookieConfig) {
  const element = document.createElement('cookie-consent-banner')
  element.setAttribute('cookie-name', 'test_gdpr')
  element.setAttribute('cookie-config', JSON.stringify(cookieConfig))
  document.body.append(element)
  await vi.waitFor(() => expect(element.shadowRoot.querySelector('.cookieConsentWrapper')).not.toBeNull())
}

beforeEach(() => {
  Element.prototype.animate = finishImmediately
})

afterEach(() => {
  document.body.innerHTML = ''
  document.cookie = 'test_gdpr=; domain=example.com; path=/; max-age=0'
  document.cookie = 'test_gdpr=; path=/; max-age=0'
  delete Element.prototype.animate
})

test.each([
  [ 'a domain and path', { domain: 'example.com', path: '/' }, 'domain=example.com; path=/' ],
  [ 'a path', { path: '/' }, 'path=/' ],
  [ 'a max-age', { path: '/', 'max-age': '300' }, 'path=/' ],
  [ 'a capitalised Max-Age', { path: '/', 'Max-Age': '300' }, 'path=/' ],
  [ 'no options', {}, 'path=/' ]
])('removes an invalid cookie set with %s', async (_, cookieConfig, attributes) => {
  document.cookie = `test_gdpr=invalid; ${attributes}`
  expect(document.cookie).toBe('test_gdpr=invalid')
  await mount(cookieConfig)
  expect(document.cookie).toBe('')
})
