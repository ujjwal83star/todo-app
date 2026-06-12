import { TodoProvider, useTodos } from './TodoContext'
import TodoInput from './components/TodoInput'
import TodoList from './components/TodoList'
import './App.css'

function Summary() {
  const { todos, remaining, dispatch } = useTodos()
  if (todos.length === 0) return null
  const completed = todos.length - remaining
  return (
    <div className="summary">
      <p>{remaining} of {todos.length} task{todos.length !== 1 ? 's' : ''} remaining</p>
      {completed > 0 && (
        <button className="clear-btn" onClick={() => dispatch({ type: 'CLEAR_COMPLETED' })}>
          Clear completed ({completed})
        </button>
      )}
    </div>
  )
}

export default function App() {
  return (
    <TodoProvider>
      <div className="app">
        <h1>Daily Tasks</h1>
        <TodoInput />
        <Summary />
        <TodoList />
      </div>
    </TodoProvider>
  )
}
