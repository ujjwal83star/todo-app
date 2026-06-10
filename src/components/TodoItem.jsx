import { useState } from 'react'
import { useTodos } from '../TodoContext'

function TodoItem({ todo }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(todo.text)
  const { dispatch } = useTodos()

  function handleEdit() {
    setEditing(true)
    setDraft(todo.text)
  }

  function handleSave() {
    const trimmed = draft.trim()
    if (trimmed && trimmed !== todo.text) {
      dispatch({ type: 'EDIT_TODO', id: todo.id, text: trimmed })
    }
    setEditing(false)
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleSave()
    if (e.key === 'Escape') setEditing(false)
  }

  return (
    <li className={`todo-item${todo.completed ? ' completed' : ''}`}>
      <input
        type="checkbox"
        checked={todo.completed}
        onChange={() => dispatch({ type: 'TOGGLE_TODO', id: todo.id })}
      />
      {editing ? (
        <input
          className="edit-input"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          autoFocus
        />
      ) : (
        <span className="todo-text" onDoubleClick={handleEdit}>
          {todo.text}
        </span>
      )}
      <div className="todo-actions">
        {!editing && (
          <button className="btn-edit" onClick={handleEdit}>Edit</button>
        )}
        <button className="btn-delete" onClick={() => dispatch({ type: 'DELETE_TODO', id: todo.id })}>Delete</button>
      </div>
    </li>
  )
}

export default TodoItem
