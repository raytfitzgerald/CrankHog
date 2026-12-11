// The pop quiz: a brainrot question at random every minute or two (`@core/rot/quiz`), aura won or lost, gone on
// its own if nobody answers. On the bike it's a small card in the corner that never covers the middle.
import { useEffect, useRef, useState } from 'react'
import { auraFor, nextQuestion, QUIZ_TIMEOUT_MS, quizDelay } from '@core/rot/quiz'
import { QUIZ } from '@core/rot/quiz-data'
import { FRAME_MOG } from './art'
import { addAura } from './aura'
import * as sfx from './sfx'

interface Result {
  right: boolean
  aura: number
  text: string
  choice: number
}

export function Quiz({ riding }: { riding: boolean }) {
  const [current, setCurrent] = useState<number | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const asked = useRef(new Set<number>())
  const first = useRef(true)

  // the next question, a while after the last one went
  useEffect(() => {
    if (current !== null) return
    const t = setTimeout(() => {
      const i = nextQuestion(QUIZ, asked.current)
      asked.current.add(i)
      first.current = false
      setResult(null)
      setCurrent(i)
      sfx.bong()
    }, quizDelay(first.current))
    return () => clearTimeout(t)
  }, [current])

  // too slow
  useEffect(() => {
    if (current === null || result) return
    const t = setTimeout(() => {
      addAura(-67)
      setResult({ right: false, aura: -67, text: 'Too slow. −67 aura. Chat saw that.', choice: -1 })
      sfx.toot()
    }, QUIZ_TIMEOUT_MS)
    return () => clearTimeout(t)
  }, [current, result])

  // a result shows for a moment, then the card goes
  useEffect(() => {
    if (!result) return
    const t = setTimeout(() => setCurrent(null), result.right ? 2200 : 3000)
    return () => clearTimeout(t)
  }, [result])

  if (current === null) return null
  const q = QUIZ[current]!
  const answer = (choice: number) => {
    if (result) return
    const r = auraFor(q, choice)
    addAura(r.aura)
    setResult({ ...r, text: r.right ? q.right : q.wrong, choice })
    if (r.right) {
      sfx.cowbell()
      sfx.boom()
    } else sfx.pipe()
  }
  const skip = () => {
    if (result) return
    addAura(-1000)
    setResult({ right: false, aura: -1000, text: 'Skipped. −1000 aura. Coward.', choice: -1 })
    sfx.scratch()
  }
  return (
    <div className={riding ? 'rot-quiz rot-quiz-mini' : 'rot-quiz'} role="dialog" aria-label="Pop quiz">
      <div className="rot-quiz-head">
        <span>🧠 POP QUIZ</span>
        <span className="rot-chip">{q.tag === 'dirty' ? '18+ 🔞' : q.tag}</span>
      </div>
      <p className="rot-quiz-q">{q.q}</p>
      <div className="rot-quiz-options">
        {q.options.map((o, i) => (
          <button
            key={o}
            type="button"
            className={result ? (q.answer < 0 || i === q.answer ? 'rot-right' : i === result.choice ? 'rot-wrong' : '') : ''}
            onClick={() => answer(i)}
          >
            {String.fromCharCode(65 + i)}. {o}
          </button>
        ))}
      </div>
      {result ? (
        <div className={result.right ? 'rot-quiz-result rot-right' : 'rot-quiz-result rot-wrong'}>
          {!result.right && !riding && <img src={FRAME_MOG} alt="" draggable={false} />}
          <b>{result.text}</b>
          <span>
            {result.aura > 0 ? '+' : '−'}
            {Math.abs(result.aura).toLocaleString()} aura
          </span>
        </div>
      ) : (
        <div className="rot-quiz-foot">
          <div className="rot-timer" style={{ animationDuration: `${QUIZ_TIMEOUT_MS}ms` }} />
          <button type="button" className="rot-skip" onClick={skip}>
            skip (−1000 aura)
          </button>
        </div>
      )}
    </div>
  )
}
