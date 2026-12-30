const adviceForFalse = {
  'show-edit-icon': 'Use hide-edit-icon to hide the icon.',
  visible: 'Use hide-banner to hide the banner.',
  'can-reject-cookies': 'Remove the attribute instead.',
  'hide-edit-icon': 'Remove the attribute instead.',
  'hide-banner': 'Remove the attribute instead.'
}

function warnOnFalseStrings (Element) {
  return class extends Element {
    attributeChangedCallback (name, previous, value) {
      if (value === 'false' && Object.hasOwn(adviceForFalse, name)) {
        console.warn(`cookie-consent-banner: ${name}="false" is treated as true, because boolean attributes are true whenever they are present. ${adviceForFalse[name]}`)
      }

      super.attributeChangedCallback(name, previous, value)
    }
  }
}

export {
  warnOnFalseStrings
}
