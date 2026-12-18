# ADR: Adapt boxtribute for internationalization

[Trello-card](https://trello.com/c/jkdpDyyX/761-check-localization-and-language-options-implementation-in-new-old-app-database?search_id=7c64905c-bda4-4164-9703-9e6a6a933e28)

Decision Deadline: Dec 1st 2024

Author: [Philipp](https://github.com/orgs/boxwise/people/pylipp)

## Status

Proposed.

## Context / Problem Statement

Internationalization (i18n) is the process of designing and developing software so it can be adapted for users of different cultures and languages.

Currently, the boxtribute web app is not capable of providing i18n support. This hinders e.g. the adaption by users in non-English speaking communities.

## Decision Drivers

1. Reliability (are the selected tools popular and maintained?)
1. Integration (are the selected tools straightforward to integrate into the our existing tools and services?)
1. Simplicity (are the selected tools easy to use?)
1. Code readability (is the produced code easy to understand?)
1. Standardisation (do the selected tools adhere to available standards?)
1. Financial cost (are the selected tools inexpensive to use?)

It needs to be distinguished between changes of dropapp, v2, and/or external services such as Auth0.

### dropapp

In dropapp translation of text has been adopted in some cases inside a table for translation. The issue with this approach is that for every translation a query is required to get the text.

Translations exist for French and Dutch, along with the default English. There's also a translation UI for god users.

Using a browser-translation tool would remove the need to perform any implementation efforts on this end.

User settings are currently configured via dropapp, hence we'd have to consider an extension such that users can set their preferred language.

**Notes**
- in several places, a translation is being overriden by `$translate['cms_form_submit'] = ...`

### Auth0

We most likely want to store user preference for a language in the user management system.

### v2

Due to the client-server architecture of the v2 web application, translatable text is defined in the front-end. Most of the rest of this document focuses on finding a suitable tool to integrate into the v2 React front-end.

### Translation management system (TMS)

A TMS supports in managing translations in software, and facilitates cooperation between devs, designers, and translators. Popular open-source solutions are e.g.
- Tolgee (1k texts for free, then €25/mo): https://tolgee.io/apps-integrations/react
- Weblate (free plan for libre projects): https://weblate.org/en/hosting/
- Locize (special offer for open-source projects): https://locize.com/open-source.html

## Considered Options

The two most popular i18n tools for React:

### `react-intl`

- 1.6M weekly downloads from npm
- Uses ICU standard
- Requires custom solution for translation file loading and locale detection
- support for complex plurals, date formatting, and number formatting
- CLI for message extraction and and Translation Management System (TMS) support
- bundled size of 18kB (gzipped and minified)
- supports IE11 & 2 most recent versions of Edge, Chrome, Firefox & Safari
- using react-intl in React Native, make sure your runtime has built-in Intl support

### `react-i18next`

- 3.8M weekly downloads from npm
- built-in locale switcher
- ICU standard and message extraction through addons
- Plugins for async translation file loading and locale detection
- support for complex plurals, date formatting, and number formatting
- Fairly large bundled size of 23kB (gzipped and minified)
- react-i18next is optimally suited for server-side rendering (does not apply to the FE!?)

### Comparison of the APIs

**react-intl**

```javascript
import {FormattedMessage} from 'react-intl';

<FormattedMessage
 description="Name introduction" // Description should be a string literal
 defaultMessage="My name is {name}" // Message should be a string literal
 values={
   {
     name: userName,
   } // Values should be an object literal, but not necessarily every value inside
 }
/>
```

**react-i18next**

```javascript
import { useTranslation } from 'react-i18next';

export function MyComponent() {
  // not passing any namespace will use the defaultNS (by default set to 'translation')
  const { t, i18n } = useTranslation();
  return <p>{t('my translated text')}</p>
}
```

## Decision

The presented react-packages are on a par with each other in terms of the decision criteria above.

The resulting code style of each solution is probably subject to individual taste however `react-i18next` is decoupled from React in terms of testability and ease of building tools on top of it.

For `react-intl`, an experimental integration into v2 can be found [here](https://github.com/boxwise/boxtribute/pull/1753).

For `react-i18next`, an experimental integration into v2 can be found [here](https://github.com/boxwise/boxtribute/compare/experiment-with-react-i18next).

Using a TMS might not be worth the additional cost and maintenance effort, given that boxtribute (v2) is a fairly small application.

## User language preference

The user's preferred language is stored in exactly one place: Auth0 `user_metadata.language` (BCP 47 codes such as `en`, `fr`, `nl`). Neither dropapp nor v2 keeps its own copy in a database.

Auth0 is the source of truth because dropapp already authenticates through Auth0 and `user_metadata` is user-editable.

### Read path

1. An Auth0 Post-Login Action copies `user_metadata.language` into the namespaced claim `https://www.boxtribute.com/language` on the ID token.
2. **v2 (React):** the frontend reads the claim from the ID token via `@auth0/auth0-react` and passes it to i18next as the initial language. The backend does not read the ID token and needs no language query.
3. **dropapp (PHP):** the claim is read from the ID token on login and stored in the PHP session (`_SESSION["auth0_user"]["user_metadata"]`). Translation lookups use the session value.
4. Resolution order: Auth0 claim → browser locale → `en`. Unsupported values are treated as missing.

### Write path

1. The user switches to a different language in the v2 frontend. The change is immediately passed to i18next such that all texts are immediately updated.
2. For storing the selection as new language preference, a GraphQL mutation `updateUserLanguage(language: Language!)` in the Flask backend validates the value against the supported list and calls the Auth0 Management API (`PATCH /api/v2/users/{id}`) with `user_metadata.language`. Only the backend holds Management API credentials. Potential errors on Auth0 side are handled but don't result in resetting the language switch.
3. v2 refreshes the tokens with `getAccessTokenSilently({ cacheMode: 'off' })`, then reads the new `language` claim with `getIdTokenClaims()` from `useAuth0()`, so the change takes effect immediately.
4. When switching language in dropapp's settings page, call the same backend mutation (using `_SESSION['auth0_accessToken']` for bearer) and updates the PHP session.

<details>
  <summary>GraphQL API</summary>

```graphql
type Mutation {
  updateUserLanguage(language: Language!): UpdateUserLanguageResult
}

# enum Language and type User already exist

union UpdateUserLanguageResult = User | InsufficientPermissionError | UnsupportedLanguageError | UserManagementServiceError
```

</details>

### Migration

- Existing dropapp language settings are copied once to Auth0 `user_metadata.language`, then the old DB setting is removed or ignored.

### Consequences

- Language reads need no extra network calls, because they come from tokens.
- Language writes depend on the Auth0 Management API. Its rate limits apply to writes only.
- The claim only changes in the ID token after it is re-issued, so the client must re-fetch the user's token claims after a write.
- When switching user language in one system (dropapp or v2), it must be made sure that after moving to the other system, the language is already updated there.

## Consequences / effort estimation

### Initial steps

**Infrastructure** (20h)
- Install i18n package
- Set up workflow such that newly added text is auto-extracted (warn about missing translation)
- Ensure that translation files are shipped with the deployed FE bundle
- OPTIONAL (extra 20h): integrate TMS (cloud-repo and/or cloud-CI integration)
    - https://docs.weblate.org/en/latest/formats/i18next.html

**Prepare codebase** (50h)
- Find all text components in FE code, and wrap them such that they can be extracted and replaced

**Translation** (20-50h per language; depends on abilities of translator, and potential copying effort)
- Extract messages and actually translate them (into the desired languages)

### Development cycle

- Devs have to remember to wrap new text components to make them translatable
- Translations are best provided during the design phase already
- Translations are entered into the translation storage
- Effective translation updates require a production deploy
- The app should be reviewed in different languages to catch e.g. alignment or overflow glitches

### Integration diagrams

Both A and B require a synchronization step for dropapp but they have the advantage that text from any modules migrated to v2 will already have its translations.

#### Option A

- all translation strings are stored in i18next JSON files
- for dropapp, the JSON files are synced with the DB

```mermaid
flowchart LR
    fe[v2 FE t-strings]
    json[i18next JSON]
    dr[dropapp translate]
    db[Database]
    fe -->|extract| json
    json -->|read| fe
    db -->|read| dr
    db -->|export| json
    json -->|import| db
```

#### Option B

- all translation strings are stored in i18next JSON files
- for dropapp, the JSON files are copied and form a look-up
    - simpler operation than writing a DB migration or running direct DB updates

```mermaid
flowchart LR
    fe[v2 FE t-strings]
    json[i18next JSON]
    dr[dropapp translate]
    fe -->|extract| json
    json -->|read| fe
    json <-->|sync| dr
```

#### Option C

- all translation strings are stored in i18next JSON files
- for dropapp, they're fetched from the v2 API
    - technically feasible but anti-pattern because translations are bundled in the FE but the API fetches data from the BE
    - requires loading translations over the network for dropapp
    - requires additional effort for API implementation in v2

## Open questions

- [Caveat for react-intl compatibility with React-native](https://formatjs.github.io/docs/guides/runtime-requirements#react-native)
- consider localization for displayed numbers (amount, price, date, time, ...)?

## References

- https://phrase.com/blog/posts/react-i18n-best-libraries/

- https://formatjs.github.io/docs/getting-started/installation#minimal-application
- https://github.com/PhraseApp-Blog/react-i18n-libraries-2022/tree/react-intl
- https://phrase.com/blog/posts/localizing-react-apps-with-i18next

- https://react.i18next.com/guides/quick-start
- https://react.i18next.com/guides/the-drawbacks-of-other-i18n-solutions#the-drawbacks
- https://react.i18next.com/misc/using-with-icu-format#extend-the-i18n-instance-with-icu-module
- https://github.com/i18next/react-i18next/tree/master/example/react
- https://www.i18next.com/
