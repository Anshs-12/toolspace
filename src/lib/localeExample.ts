/**
 * Example locale files for the i18n JSON checker. Each check the tool makes shows up on at least one line:
 * missing key, extra key, empty value, untranslated value, placeholder mismatch, HTML tag mismatch,
 * ICU plural branches, length, type mismatch and a duplicate key. Kept as text, not objects, so de.json
 * can really contain a duplicate key.
 */
export const EXAMPLE_FILES: { name: string; text: string }[] = [
  {
    name: 'en.json',
    text: `{
  "common": {
    "save": "Save",
    "cancel": "Cancel",
    "greeting": "Hello, {{name}}!",
    "items": "{count, plural, one {# item} other {# items}}"
  },
  "nav": {
    "home": "Home",
    "about": "About",
    "settings": "Settings"
  },
  "terms": {
    "agree": "I agree to the <b>terms</b>"
  },
  "banner": {
    "title": "Welcome back, here is what changed"
  },
  "limits": {
    "retries": 3
  }
}
`,
  },
  {
    name: 'de.json',
    text: `{
  "common": {
    "save": "Speichern",
    "cancel": "Cancel",
    "greeting": "Hallo, {{username}}!",
    "items": "{count, plural, one {# Artikel} viele {# Artikel}}"
  },
  "nav": {
    "home": "Startseite",
    "about": "Über uns",
    "about": "Über uns"
  },
  "terms": {
    "agree": "Ich stimme den Bedingungen zu"
  },
  "banner": {
    "title": "Willkommen zurück, hier sehen Sie ausführlich alles, was sich seit Ihrem letzten Besuch geändert hat"
  },
  "limits": {
    "retries": "3"
  },
  "legacy": {
    "oldKey": "Nicht mehr benutzt"
  }
}
`,
  },
  {
    name: 'fr.json',
    text: `{
  "common": {
    "save": "Enregistrer",
    "cancel": "Annuler",
    "greeting": "Bonjour, {{name}} !",
    "items": ""
  },
  "nav": {
    "home": "Accueil",
    "about": "À propos",
    "settings": "Paramètres"
  },
  "terms": {
    "agree": "J'accepte les <b>conditions</b>"
  },
  "banner": {
    "title": "Bon retour, voici ce qui a changé"
  },
  "limits": {
    "retries": 3
  }
}
`,
  },
];
