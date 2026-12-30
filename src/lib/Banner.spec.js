import './Banner.svelte'
import Cookies from 'js-cookie'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

const cookieName = 'test_gdpr'

function finishImmediately () {
  const animation = { cancel () {} }
  setTimeout(() => animation.onfinish?.())
  return animation
}

async function mountBanner (attributes = {}) {
  const element = document.createElement('cookie-consent-banner')
  for (const [ name, value ] of Object.entries({ 'cookie-name': cookieName, ...attributes })) {
    element.setAttribute(name, value)
  }
  document.body.append(element)
  await vi.waitFor(() => expect(element.shadowRoot.childNodes.length).toBeGreaterThan(0))
  await new Promise(resolve => setTimeout(resolve))

  const find = selector => element.shadowRoot.querySelector(selector)
  return {
    element,
    editIcon: () => find('.cookieConsentToggle'),
    banner: () => find('.cookieConsentWrapper'),
    rejectButton: () => find('[part~="button--reject"]'),
    acceptButton: () => find('[part~="button--accept"]'),
    settingsButton: () => find('[part~="button--settings"]'),
    closeButton: () => find('[part~="button--close"]'),
    settings: () => find('[role="dialog"]'),
    checkbox: id => find(`#gdpr-check-${id}`),
    focused: () => element.shadowRoot.activeElement
  }
}

async function openSettings (attributes) {
  const page = await mountBanner(attributes)
  page.settingsButton().focus()
  page.settingsButton().click()
  await vi.waitFor(() => expect(page.settings()).not.toBeNull())
  return page
}

function press (target, key, options = {}) {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }))
}

function savedChoices () {
  return JSON.parse(atob(Cookies.get(cookieName))).choices
}

beforeEach(() => {
  Element.prototype.animate = finishImmediately
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  document.body.innerHTML = ''
  delete Element.prototype.animate
  vi.restoreAllMocks()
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

    await mountBanner({ 'cookie-config': JSON.stringify(cookieConfig) })

    expect(Cookies.get(cookieName)).toBeUndefined()
  })
})

describe('boolean attributes', () => {
  test.each([
    { attributes: [], editIcon: true, banner: true, rejectButton: false },
    { attributes: [ 'hide-edit-icon' ], editIcon: false, banner: true, rejectButton: false },
    { attributes: [ 'hide-banner' ], editIcon: true, banner: false, rejectButton: false },
    { attributes: [ 'hide-edit-icon', 'hide-banner' ], editIcon: false, banner: false, rejectButton: false },
    { attributes: [ 'can-reject-cookies' ], editIcon: true, banner: true, rejectButton: true },
    { attributes: [ 'show-edit-icon', 'visible' ], editIcon: true, banner: true, rejectButton: false },
    { attributes: [ 'show-edit-icon', 'hide-edit-icon' ], editIcon: false, banner: true, rejectButton: false }
  ])('$attributes shows edit icon: $editIcon, banner: $banner, reject button: $rejectButton', async ({ attributes, ...expected }) => {
    const page = await mountBanner(Object.fromEntries(attributes.map(name => [ name, '' ])))

    expect({
      editIcon: page.editIcon() !== null,
      banner: page.banner() !== null,
      rejectButton: page.rejectButton() !== null
    }).toEqual(expected)
    expect(console.warn).not.toHaveBeenCalled()
  })

  test.each([
    { attribute: 'show-edit-icon', advice: 'Use hide-edit-icon' },
    { attribute: 'visible', advice: 'Use hide-banner' },
    { attribute: 'can-reject-cookies', advice: 'Remove the attribute' },
    { attribute: 'hide-edit-icon', advice: 'Remove the attribute' },
    { attribute: 'hide-banner', advice: 'Remove the attribute' }
  ])('$attribute="false" logs a warning', async ({ attribute, advice }) => {
    await mountBanner({ [attribute]: 'false' })
    expect(console.warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(advice))
  })

  test('a text attribute of "false" does not log a warning', async () => {
    await mountBanner({ heading: 'false' })
    expect(console.warn).not.toHaveBeenCalled()
  })
})

describe('deprecated properties', () => {
  test('showEditIcon = false still hides the edit icon', async () => {
    const page = await mountBanner()
    page.element.showEditIcon = false
    await vi.waitFor(() => expect(page.editIcon()).toBeNull())
  })

  test('visible = false still hides the banner', async () => {
    const element = document.createElement('cookie-consent-banner')
    element.visible = false
    element.cookieName = cookieName
    document.body.append(element)
    await vi.waitFor(() => expect(element.shadowRoot.querySelector('.cookieConsentToggle')).not.toBeNull())
    expect(element.shadowRoot.querySelector('.cookieConsentWrapper')).toBeNull()
  })
})

describe('when the banner is hidden', () => {
  test('clicking the edit icon opens the banner', async () => {
    const page = await mountBanner({ 'hide-banner': '' })
    page.editIcon().click()
    await vi.waitFor(() => expect(page.banner()).not.toBeNull())
  })

  test('calling show() opens the banner', async () => {
    const page = await mountBanner({ 'hide-banner': '' })
    page.element.show()
    await vi.waitFor(() => expect(page.banner()).not.toBeNull())
  })
})

describe('when choices change after the banner has loaded', () => {
  const choices = JSON.stringify({ tracking: { label: 'Adverts', description: 'Shows adverts', value: false } })

  test('shows the new choices', async () => {
    const page = await openSettings()
    page.element.setAttribute('choices', choices)
    await vi.waitFor(() => expect(page.settings().textContent).toContain('Adverts'))
    expect(page.checkbox('tracking').checked).toBe(false)
  })

  test('saves the new choices when accepted', async () => {
    const page = await mountBanner()
    page.element.setAttribute('choices', choices)
    await vi.waitFor(() => expect(page.acceptButton().textContent).toContain('Accept selected'))
    page.acceptButton().click()
    expect(savedChoices()).toEqual({ necessary: true, tracking: false, analytics: true, marketing: true })
  })

  test('keeps what the user has already selected', async () => {
    const page = await openSettings()
    page.checkbox('analytics').click()
    page.element.setAttribute('choices', choices)
    await vi.waitFor(() => expect(page.settings().textContent).toContain('Adverts'))
    expect(page.checkbox('analytics').checked).toBe(false)
    page.acceptButton().click()
    expect(savedChoices()).toEqual({ necessary: true, tracking: false, analytics: false, marketing: true })
  })
})

describe('settings dialog accessibility', () => {
  test('is a labelled modal dialog', async () => {
    const page = await openSettings({ 'settings-label': 'Preferences' })
    expect(page.settings().getAttribute('aria-modal')).toBe('true')
    expect(page.settings().getAttribute('aria-label')).toBe('Preferences')
  })

  test('describes each checkbox', async () => {
    const page = await openSettings()
    const description = page.checkbox('tracking').getAttribute('aria-describedby')
    expect(page.settings().querySelector(`#${description}`).textContent).toContain('Used for advertising purposes.')
  })

  test('moves focus into the dialog when opened', async () => {
    const page = await openSettings()
    expect(page.focused()).toBe(page.settings())
  })

  test('closes with Escape and returns focus to the settings button', async () => {
    const page = await openSettings()
    press(page.settings(), 'Escape')
    await vi.waitFor(() => expect(page.settings()).toBeNull())
    expect(page.focused()).toBe(page.settingsButton())
  })

  test('keeps Tab focus inside the dialog', async () => {
    const page = await openSettings()
    page.closeButton().focus()
    press(page.closeButton(), 'Tab')
    expect(page.focused()).toBe(page.checkbox('tracking'))
    press(page.checkbox('tracking'), 'Tab', { shiftKey: true })
    expect(page.focused()).toBe(page.closeButton())
  })
})
