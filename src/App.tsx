import { FormEvent, KeyboardEvent, useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card'
import { Input } from './components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from './components/ui/table'
import {
  Character,
  MAX_GUESSES,
  evaluateGuess,
  getCharacterById,
  getTargetForDate,
  loadProgressForDate,
  saveProgressForDate,
  touhouCharacters,
} from './lib/game'
import { getTodayUTCDate } from './lib/dateUtils'

function App() {
  const [todayUTCDate] = useState(() => getTodayUTCDate())
  const target = useMemo(
    () => getTargetForDate(todayUTCDate) || undefined,
    [todayUTCDate],
  )
  const targetCharacter = useMemo(
    () => (target ? getCharacterById(target.character_id) : undefined),
    [target],
  )
  const [guessIds, setGuessIds] = useState<number[]>([])
  const [solved, setSolved] = useState(false)
  const [failed, setFailed] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [imageError, setImageError] = useState(false)

  const [activeSuggestion, setActiveSuggestion] = useState(0)
  const [isInputFocused, setInputFocused] = useState(false)

  const maxAttemptsReached = guessIds.length >= MAX_GUESSES
  const roundComplete = solved || failed || maxAttemptsReached
  const canGuess = !!targetCharacter && !roundComplete

  useEffect(() => {
    if (!targetCharacter) {
      setGuessIds([])
      setSolved(false)
      setFailed(false)
      return
    }

    const loaded = loadProgressForDate(todayUTCDate)
    setGuessIds(loaded.guesses)
    setSolved(loaded.solved)
    setFailed(loaded.failed)
  }, [targetCharacter, todayUTCDate])

  useEffect(() => {
    if (!targetCharacter) return
    saveProgressForDate(todayUTCDate, {
      guesses: guessIds,
      solved,
      failed,
    })
  }, [guessIds, solved, failed, targetCharacter, todayUTCDate])

  const suggestions = useMemo(() => {
    const raw = inputValue.trim().toLowerCase()
    if (!raw) return []

    return touhouCharacters
      .filter((character) => !guessIds.includes(character.id))
      .filter((character) => character.name.toLowerCase().includes(raw))
      .slice(0, 8)
  }, [guessIds, inputValue])

  const guessRows = useMemo(() => {
    if (!targetCharacter) return []
    return guessIds
      .map((id) => getCharacterById(id))
      .filter((entry): entry is Character => Boolean(entry))
      .map((entry) => evaluateGuess(entry, targetCharacter))
  }, [guessIds, targetCharacter])

  const status = useMemo<{ detail: string }>(() => {
    if (!targetCharacter) {
      return {
        detail: `No character is configured for ${todayUTCDate} (UTC).`,
      }
    }

    if (solved) {
      return {
        detail: `You solved it in ${guessIds.length} / ${MAX_GUESSES} guesses.`,
      }
    }

    if (failed) {
      return {
        detail: `The character was ${targetCharacter.name}.`,
      }
    }

    return {
      detail: `${MAX_GUESSES - guessIds.length} guesses left.`,
    }
  }, [failed, guessIds.length, solved, targetCharacter, todayUTCDate])

  const clearInput = () => {
    setInputValue('')
    setActiveSuggestion(0)
  }

  const submitGuess = (selection: Character) => {
    if (!targetCharacter || !canGuess || guessIds.includes(selection.id)) {
      return
    }

    const nextGuesses = [...guessIds, selection.id]
    const isSolved = selection.id === targetCharacter.id
    const isFailed = !isSolved && nextGuesses.length >= MAX_GUESSES

    setGuessIds(nextGuesses)
    setSolved(isSolved)
    setFailed(isFailed)
    clearInput()
    setInputFocused(false)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!suggestions.length || !isInputFocused) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveSuggestion((current) => (current + 1) % suggestions.length)
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveSuggestion((current) => (current - 1 + suggestions.length) % suggestions.length)
      return
    }

    if (event.key === 'Enter') {
      event.preventDefault()
      submitGuess(suggestions[activeSuggestion] ?? suggestions[0])
      return
    }

    if (event.key === 'Escape') {
      setInputFocused(false)
    }
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!suggestions[0] || !canGuess) return
    submitGuess(suggestions[0])
  }

  const clueColor = (matched: boolean) =>
    matched
      ? 'bg-emerald-100 text-emerald-950 border-emerald-300'
      : 'bg-rose-100 text-rose-900 border-rose-300'

  const yearColor = (type: 'exact' | 'later' | 'earlier') => {
    if (type === 'exact') return 'bg-emerald-100 text-emerald-950 border-emerald-300'
    if (type === 'later') return 'bg-amber-100 text-amber-900 border-amber-300'
    return 'bg-sky-100 text-sky-900 border-sky-300'
  }

  const yearHintText = (type: 'exact' | 'later' | 'earlier') => {
    if (type === 'exact') return 'Exact'
    if (type === 'later') return 'Later'
    return 'Earlier'
  }

  return (
    <main className="mx-auto flex w-full min-h-screen max-w-4xl flex-col gap-6 px-4 pb-12 pt-8 md:px-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-wide md:text-5xl">Touhoudle</h1>
        <p className="text-sm text-slate-700 md:text-base">
          Daily Touhou character guess game.
        </p>
      </header>

      <Card className="bg-white/90 shadow-lg">
        <CardHeader className="flex flex-col gap-3">
          {/* <CardTitle className="text-2xl">Classic Mode</CardTitle> */}
          <p className="text-sm text-slate-600">{status.detail}</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="relative z-20 mb-4 w-full">
            <Input
              value={inputValue}
              onChange={(event) => {
                setInputValue(event.target.value)
                setInputFocused(true)
                setActiveSuggestion(0)
              }}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                setTimeout(() => setInputFocused(false), 120)
              }}
              onFocus={() => setInputFocused(true)}
              placeholder={canGuess ? 'Type a character name...' : 'No more guesses today'}
              disabled={!canGuess}
            />

            {isInputFocused && canGuess && suggestions.length > 0 && (
              <ul className="absolute left-0 right-0 z-30 mt-2 max-h-64 overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                {suggestions.map((character, index) => (
                  <li
                    key={character.id}
                    className={`flex items-center gap-2 cursor-pointer px-3 py-2 text-sm transition ${index === activeSuggestion
                      ? 'bg-[#f1ab63] text-white'
                      : 'hover:bg-slate-100'
                      }`}
                    onMouseDown={(event) => {
                      event.preventDefault()
                      submitGuess(character)
                    }}
                    onMouseEnter={() => setActiveSuggestion(index)}
                  >
                    <img
                      src={`/images/${character.id}-012020.png`}
                      alt={character.name}
                      className="h-8 w-8 rounded-md border border-slate-200 object-cover"
                      loading="lazy"
                    />
                    <span>{character.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </form>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell className="w-52">Character</TableHeaderCell>
                  <TableHeaderCell>Race</TableHeaderCell>
                  <TableHeaderCell>Faction</TableHeaderCell>
                  <TableHeaderCell>Primary Location</TableHeaderCell>
                  <TableHeaderCell>Playable</TableHeaderCell>
                  <TableHeaderCell>Release Year</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: MAX_GUESSES }, (_, row) => {
                  const rowData = guessRows[row]

                  if (!rowData) {
                    return (
                      <TableRow key={`empty-${row}`}>
                        <TableCell className="h-12 text-slate-300">—</TableCell>
                        <TableCell className="h-12 text-slate-300">—</TableCell>
                        <TableCell className="h-12 text-slate-300">—</TableCell>
                        <TableCell className="h-12 text-slate-300">—</TableCell>
                        <TableCell className="h-12 text-slate-300">—</TableCell>
                        <TableCell className="h-12 text-slate-300">—</TableCell>
                      </TableRow>
                    )
                  }

                  const { character, comparison } = rowData

                  return (
                    <TableRow key={character.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          <img
                            src={`/images/${character.id}-012020.png`}
                            alt={character.name}
                            className="h-8 w-8 rounded-md border border-slate-200 object-cover"
                            loading="lazy"
                          />
                          <span>{character.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className={`border ${clueColor(comparison.raceMatch)}`}>
                        {character.race}
                      </TableCell>
                      <TableCell className={`border ${clueColor(comparison.factionMatch)}`}>
                        {character.faction}
                      </TableCell>
                      <TableCell className={`border ${clueColor(comparison.locationMatch)}`}>
                        {character.primaryLocationOfActivity}
                      </TableCell>
                      <TableCell className={`border ${clueColor(comparison.playableMatch)}`}>
                        {character.playable ? 'Yes' : 'No'}
                      </TableCell>
                      <TableCell className={`border ${yearColor(comparison.releaseYear.result)}`}>
                        <span className="font-semibold">{character.releaseYear}</span>
                        <span className="ml-2 text-xs">{yearHintText(comparison.releaseYear.result)}</span>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {targetCharacter && (solved || failed) && (
        <section className="rounded-xl border bg-white/90 p-4 shadow-sm md:max-w-lg">
          <p className="font-medium">{solved ? 'Target Character' : 'Answer'}</p>
          <p className="mb-3 text-lg font-semibold">{targetCharacter.name}</p>
          {!imageError ? (
            <img
              src={`/images/${targetCharacter.id}-012020.png`}
              alt={targetCharacter.name}
              className="h-44 w-44 rounded-lg border border-slate-200 object-cover object-center"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="grid h-44 w-44 place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-100 text-sm text-slate-500">
              Image not found: /images/{`${targetCharacter.id}-012020.png`}
            </div>
          )}
        </section>
      )}
    </main>
  )
}

export default App
