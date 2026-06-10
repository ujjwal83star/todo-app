const KEY = 'todos'

export function load() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function save(todos) {
  localStorage.setItem(KEY, JSON.stringify(todos))
}
