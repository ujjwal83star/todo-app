import { createContext, useContext, useReducer, useEffect } from 'react'
import { load, save } from './storage'

const TodoContext = createContext(null)

function reducer(state, action) {
  switch (action.type) {
    case 'ADD_TODO':
      return [...state, { id: Date.now(), text: action.text, completed: false }]
    case 'DELETE_TODO':
      return state.filter(t => t.id !== action.id)
    case 'TOGGLE_TODO':
      return state.map(t => t.id === action.id ? { ...t, completed: !t.completed } : t)
    case 'EDIT_TODO':
      return state.map(t => t.id === action.id ? { ...t, text: action.text } : t)
    case 'CLEAR_COMPLETED':
      return state.filter(t => !t.completed)
    default:
      return state
  }
}

export function TodoProvider({ children }) {
  const [todos, dispatch] = useReducer(reducer, undefined, load)

  useEffect(() => {
    save(todos)
  }, [todos])

  const remaining = todos.filter(t => !t.completed).length

  return (
    <TodoContext.Provider value={{ todos, remaining, dispatch }}>
      {children}
    </TodoContext.Provider>
  )
}

export function useTodos() {
  const ctx = useContext(TodoContext)
  if (!ctx) throw new Error('useTodos must be used inside <TodoProvider>')
  return ctx
}
