import { useTodos } from '../TodoContext'
import TodoItem from './TodoItem'

function TodoList() {
  const { todos } = useTodos()

  if (todos.length === 0) {
    return <p className="empty">No tasks yet. Add one above!</p>
  }

  return (
    <ul className="todo-list">
      {todos.map(todo => (
        <TodoItem key={todo.id} todo={todo} />
      ))}
    </ul>
  )
}

export default TodoList
