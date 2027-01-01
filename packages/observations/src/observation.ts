import {
  elementId,
  SHAPES,
  wholeNumber,
  type Codec,
  type MeasureId,
  type MeasureType,
  type ParameterOf,
  type ValueOf,
  type ValueTypes,
} from './measure-type.ts'

/** What someone observed. A check of `type` narrows the types of `value` and `parameter`. */
export type Answer<T extends MeasureType = MeasureType> = {
  readonly [K in T]: {
    readonly type: K
    readonly measureId: MeasureId
    readonly value: ValueOf<K>
  } & (K extends keyof ValueTypes
    ? { readonly parameter?: undefined }
    : {
        /** The item that the observation is about. */
        readonly parameter: ParameterOf<K>
      })
}[T]

/** An answer, and when someone gave it. Times are Unix times in milliseconds, as `Date.now()` gives. */
export type Observation<T extends MeasureType = MeasureType> = Answer<T> & {
  /** Tells the observation from others with the same source. To send an observation again, keep its `id`. */
  readonly id: number
  /** When someone observed it. */
  readonly time: number
  /** When someone recorded it, if that was later. */
  readonly recorded?: number | undefined
}

/** The JSON of an observation, with the short names that Indelvi's services use. */
export interface ObservationJson {
  readonly d: number
  readonly i: number
  readonly t: number
  readonly r?: number
  readonly m: number
  readonly p?: number | string
  readonly v: number | string
}

/** An observation breaks a rule. The message names the property, and never quotes what it holds. */
export class ObservationError extends Error {
  override readonly name = 'ObservationError'
}

const MIN_TIME = Date.UTC(2000, 0, 1)
const MAX_TIME = Date.UTC(9999, 11, 31, 23, 59, 59, 999)
// Two clocks can differ, so an observation can seem to come a little after its recording.
const TOLERANCE = 60_000

const id = wholeNumber(1, Number.MAX_SAFE_INTEGER)
const time = wholeNumber(MIN_TIME, MAX_TIME)
const recorded = wholeNumber(MIN_TIME - TOLERANCE, MAX_TIME)
const measure = elementId('measure')

const TYPES = new Map(Object.entries(SHAPES).map(([type, { number }]) => [number, type as MeasureType]))

/**
 * Creates an observation with a random `id`.
 *
 * @param answer - What someone observed. Give a `time` only if they are recording it later. The observation then has the
 * current time as `recorded`.
 * @param now - The current time.
 * @throws ObservationError if a property isn't valid, or if `time` is more than a minute after `now`.
 */
export function createObservation<T extends MeasureType>(
  answer: Answer<T> & { readonly time?: number | undefined },
  now: number = Date.now(),
): Observation<T> {
  const observation = {
    ...answer,
    id: getRandomId(),
    time: answer.time ?? now,
    ...(answer.time !== undefined && { recorded: now }),
  }
  // The JSON has a speech sound in its standard characters. The observation needs the same ones.
  const { p } = writeObservation(observation as unknown as Observation)
  return { ...observation, ...(p !== undefined && { parameter: p }) }
}

/**
 * Reads an observation from JSON that `JSON.parse` has parsed.
 *
 * @throws ObservationError if `json` isn't an observation, or has a type that this version doesn't know.
 */
export function readObservation(json: unknown): Observation {
  if (typeof json !== 'object' || json === null) throw new ObservationError('Expected an object.')
  const { d, i, t, r, m, p, v } = json as Readonly<Record<string, unknown>>
  const type = TYPES.get(d as number)
  if (type === undefined) throw new ObservationError('"d": expected the number of a measure type.')
  const shape = SHAPES[type]
  const observation = {
    type,
    id: read(id, i, 'i') as number,
    time: read(time, t, 't') as number,
    ...(r !== undefined && r !== null && { recorded: read(recorded, r, 'r') as number }),
    measureId: read(measure, m, 'm') as number,
    ...(shape.parameter && { parameter: read(shape.parameter, p, 'p') }),
    value: read(shape.value, v, 'v'),
  }
  checkTimes(observation, 't')
  // The codecs of `type` read the value and parameter, which the compiler can't follow.
  return observation as Observation
}

/**
 * Gets the JSON of an observation, for `JSON.stringify` to write. The services need the order of its properties.
 *
 * @throws ObservationError if a property isn't valid.
 */
export function writeObservation(observation: Observation): ObservationJson {
  const { type, parameter } = observation
  if (!Object.hasOwn(SHAPES, type)) throw new ObservationError('"type": expected a measure type.')
  const shape = SHAPES[type]
  if (!shape.parameter && parameter !== undefined) {
    throw new ObservationError('"parameter": this measure type has none.')
  }
  checkTimes(observation, 'time')
  return {
    d: shape.number,
    i: write(id, observation.id, 'id') as number,
    t: write(time, observation.time, 'time') as number,
    ...(observation.recorded !== undefined && { r: write(recorded, observation.recorded, 'recorded') as number }),
    m: write(measure, observation.measureId, 'measureId') as number,
    ...(shape.parameter && { p: write(shape.parameter, parameter, 'parameter') }),
    v: write(shape.value, observation.value, 'value'),
  }
}

function read(codec: Codec, json: unknown, name: string): unknown {
  return codec.read(json) ?? fail(codec, name)
}

function write(codec: Codec, value: unknown, name: string): number | string {
  return codec.write(value) ?? fail(codec, name)
}

function fail(codec: Codec, name: string): never {
  throw new ObservationError(`"${name}": expected ${codec.expected}.`)
}

function checkTimes(observation: Pick<Observation, 'time' | 'recorded'>, name: string): void {
  if (observation.recorded !== undefined && observation.time - observation.recorded > TOLERANCE) {
    throw new ObservationError(`"${name}": it is more than a minute after the time of recording.`)
  }
}

// Every browser, Node.js and worker has this, but the language's own types don't.
declare const crypto: { getRandomValues(array: Uint32Array): Uint32Array }

/** Gets a number from 1 to `Number.MAX_SAFE_INTEGER`, each as likely as the others. */
function getRandomId(): number {
  const [high = 0, low = 0] = crypto.getRandomValues(new Uint32Array(2))
  const number = (high >>> 11) * 2 ** 32 + low
  return number === 0 ? getRandomId() : number
}
