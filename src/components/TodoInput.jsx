import { useState } from 'react'
import { useTodos } from '../TodoContext'

function TodoInput() {
  const [text, setText] = useState('')
  const { dispatch } = useTodos()

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    dispatch({ type: 'ADD_TODO', text: trimmed })
    setText('')
  }

  return (
    <form className="todo-input" onSubmit={handleSubmit}>
      <input
        type="text"
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="Add a new task..."
        autoFocus
      />
      <button type="submit">Add</button>
    </form>
  )
}

export default TodoInput
