import { TodoProvider, useTodos } from './TodoContext'
import TodoInput from './components/TodoInput'
import TodoList from './components/TodoList'
import './App.css'

function Summary() {
  const { todos, remaining } = useTodos()
  if (todos.length === 0) return null
  return (
    <p className="summary">
      {remaining} of {todos.length} task{todos.length !== 1 ? 's' : ''} remaining
    </p>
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
