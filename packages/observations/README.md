# @indelvi/observations

Creates observations of development, and reads and writes their JSON. It is the JSON of
[Indelvi.Observations](https://github.com/indelvi/indelvi-dotnet), the .NET library. The one dependency is
[`@indelvi/elements`](../elements/README.md), which gives the identifiers of words and other items.
Together they add 2.1 KB to an app after minification and gzip, and 0.5 KB of that checks speech sounds.

```ts
import { getWordId } from '@indelvi/elements'
import { createObservation, readObservation, SpeechClarity, writeObservation } from '@indelvi/observations'

const observation = createObservation({
  type: 'speech_clarity_word',
  measureId: 203189995833,
  parameter: getWordId({ meaning: 334926270592, word: 'run', language: 'en-GB' }),
  value: SpeechClarity.clear,
})

const text = JSON.stringify(writeObservation(observation))

const received = readObservation(JSON.parse(text))
if (received.type === 'speech_clarity_word') {
  received.value // 10 | 50 | 90
}
```

An observation is a plain object. All functions check it, and throw an `ObservationError` that names the property at
fault. The message never contains the data.

## Types of observation

The type says what kind of value the observation has:

| Type | Value |
| --- | --- |
| `binary` | `boolean` |
| `behavior_frequency` | `BehaviorFrequency`: `never` 0, `emerging` 10, `developing` 50, `achieved` 90 |
| `speech_clarity` | `SpeechClarity`: `unclear` 10, `developing` 50, `clear` 90 |
| `completeness` | `Completeness`: `partial` 10, `developing` 50, `complete` 90 |
| `count` | A whole number from 0 |
| `amount` | A number from 0 to just below 1,000,000,000,000 |

Each type but `count` and `amount` can also end with the kind of item that the observation is about, which its
`parameter` then identifies: `_speech_sound`, `_word`, `_sentence` or `_checklist_item`.

The numbers of a rating give its order. They are not measurements, so don't calculate an average from them.

## Speech sounds

A speech sound is text of one to eight symbols of the International Phonetic Alphabet, such as `t͡ʃ`. All functions
refuse anything else.

Many symbols look like another character. For example, `ɡ` (U+0261) is a symbol, and the letter `g` on a keyboard isn't.
So let people choose a sound from a list, or show them an error before you store what they typed.

A letter and its accent can be one character. The package splits them, as .NET does, so `ã` (U+00E3) becomes `a` and a
tilde. To compare two sounds, use the `parameter` of two observations, because other text might not be split.

**Include the notice.** The list of symbols is adapted from *The Unicode Cookbook for Linguists*, under CC BY 4.0. If you
give your app to other people, include this package's [notice](THIRD-PARTY-NOTICES.txt) with its other notices.

## Times and identifiers

Times are Unix times in milliseconds, as `Date.now()` gives.

- For something that happens now, leave `time` out.
- For something that happened earlier, give its `time`. The observation then also has the current time as `recorded`.
- A `time` can't be before 2000, or more than a minute after the time of recording.

`createObservation` gives each observation a random `id`. Store the observation before you send it, and send the same one
if you try again, so that a service can tell a repeat from a new observation.

## Differences from .NET

- **Amounts:** JavaScript rounds a number to about 16 digits, and .NET keeps 28. An amount that needs more digits changes
  when you read it, and `1.50` becomes `1.5`.
- **JSON:** `JSON.parse` hides some things that .NET refuses, so this package accepts them: a property that occurs twice,
  of which the last counts, a type that isn't the first property, and a whole number written as `1.0`. This package
  writes none of them.
