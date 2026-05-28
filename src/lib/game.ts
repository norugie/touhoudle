import charactersData from '../data/characters.json'
import characterTargets from '../data/character_for_today.json'

export const MAX_GUESSES = 5

export type ReleaseHint = 'exact' | 'earlier' | 'later'

export interface Character {
  id: number
  name: string
  race: string
  faction: string
  primaryLocationOfActivity: string
  releaseYear: number
  playable: boolean
}

interface CharacterForToday {
  id: number
  character_id: number
  date: string
}

interface CharacterSource {
  id: number
  name: string
  race: string
  faction: string
  location_of_activity: string
  release_year: number
}

interface RawCharacterPayload {
  characters: CharacterSource[]
}

interface RawCharacterForTodayPayload {
  character_for_today: CharacterForToday[]
}

type DayProgress = {
  guesses: number[]
  solved: boolean
  failed: boolean
}

const STORAGE_KEY_PREFIX = 'touhoudle:progress'

export const touhouCharacters: Character[] = (charactersData as RawCharacterPayload).characters.map(
  (character) => ({
    id: character.id,
    name: character.name,
    race: character.race,
    faction: character.faction,
    primaryLocationOfActivity: character.location_of_activity,
    releaseYear: character.release_year,
    playable: true,
  }),
)

export function getTargetForDate(date: string): CharacterForToday | undefined {
  return (characterTargets as RawCharacterForTodayPayload).character_for_today.find(
    (entry) => entry.date === date,
  )
}

export function getCharacterById(id: number): Character | undefined {
  return touhouCharacters.find((character) => character.id === id)
}

export function compareValues(a: string, b: string) {
  return a.toLowerCase().trim() === b.toLowerCase().trim()
}

export function compareReleaseYear(a: number, b: number): ReleaseHint {
  if (a === b) return 'exact'
  return a > b ? 'earlier' : 'later'
}

export function evaluateGuess(guess: Character, target: Character) {
  return {
    character: guess,
    comparison: {
      raceMatch: compareValues(guess.race, target.race),
      factionMatch: compareValues(guess.faction, target.faction),
      locationMatch: compareValues(guess.primaryLocationOfActivity, target.primaryLocationOfActivity),
      playableMatch: guess.playable === target.playable,
      releaseYear: {
        match: guess.releaseYear === target.releaseYear,
        result: compareReleaseYear(guess.releaseYear, target.releaseYear),
      },
    },
  }
}

export function loadProgressForDate(date: string): DayProgress {
  const key = `${STORAGE_KEY_PREFIX}:${date}`
  if (typeof window === 'undefined') {
    return { guesses: [], solved: false, failed: false }
  }

  const raw = window.localStorage.getItem(key)
  if (!raw) return { guesses: [], solved: false, failed: false }

  try {
    const parsed = JSON.parse(raw) as Partial<DayProgress>
    const guesses = Array.isArray(parsed.guesses)
      ? [...new Set(parsed.guesses.filter((value): value is number => Number.isInteger(value)))]
      : []

    const boundedGuesses = guesses.slice(0, MAX_GUESSES)

    return {
      guesses: boundedGuesses,
      solved: Boolean(parsed.solved),
      failed: Boolean(parsed.failed),
    }
  } catch {
    return { guesses: [], solved: false, failed: false }
  }
}

export function saveProgressForDate(
  date: string,
  state: DayProgress,
): void {
  const key = `${STORAGE_KEY_PREFIX}:${date}`
  if (typeof window === 'undefined') return

  const payload = {
    guesses: state.guesses.slice(0, MAX_GUESSES),
    solved: state.solved,
    failed: state.failed,
  }

  window.localStorage.setItem(key, JSON.stringify(payload))
}
