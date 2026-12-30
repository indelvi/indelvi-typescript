# @indelvi/elements

Derives the identifiers of words, sentences, their meanings and checklist items. They are the identifiers that
[Indelvi.Elements](https://github.com/indelvi/indelvi-dotnet), the .NET library, gives. The package has no dependencies.

```ts
import { getWordId, getWordMeaningId } from '@indelvi/elements'

const meaning = getWordMeaningId({ label: 'run', partOfSpeech: 'VERB' }) // 334926270592
const word = getWordId({ meaning, word: 'run', language: 'en-GB' }) // 819665079228
```

| Function | Derives the identifier from |
| --- | --- |
| `getWordMeaningId` | A label, a part of speech and, if there is one, a treebank tag |
| `getWordId` | The identifier of a meaning, the word and its language |
| `getSentenceMeaningId` | A definition |
| `getSentenceId` | The identifier of a meaning, the sentence and its language |
| `getChecklistItemId` | The reference that the checklist gives the item |

Each function throws a `RangeError` for a blank text, or for a language, tag or meaning that isn't valid. The message
never contains the text.

## What to know about identifiers

- An identifier is a whole number from 100000000001 to 999999999999, which a JavaScript `number` holds exactly.
  `isElementId` checks a value.
- The text counts character for character. `café` has two spellings in Unicode, and each gives another identifier. Call
  `normalize()` on a word that someone types before you derive its identifier, as the .NET library does for a new word.
- The case of a language tag doesn't count, so `en-gb` and `en-GB` give the same identifier.
- An identifier is a hash, so two items can have the same one. That is rare, but check for it when you add an item to a
  collection.
- A word and a sentence can have the same number, so store what kind of item each identifier is for. The compiler helps:
  it refuses a `SentenceId` where a `WordId` belongs. It accepts a plain `number`, such as one from JSON.
