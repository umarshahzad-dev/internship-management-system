import { useId, useMemo, useState } from 'react'
import { useDepartments } from '../hooks/useDepartments'

export interface DepartmentSelectProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  required?: boolean
  error?: string
}

export function DepartmentSelect({
  value,
  onChange,
  placeholder = 'Bölüm seçin',
  disabled,
  required,
  error,
}: DepartmentSelectProps) {
  const { data = [] } = useDepartments()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [active, setActive] = useState(0)
  const id = useId()
  const selected = data.find((department) => department.id === value)
  const filtered = useMemo(
    () =>
      data.filter((department) =>
        department.name
          .toLocaleLowerCase('tr-TR')
          .includes(search.toLocaleLowerCase('tr-TR')),
      ),
    [data, search],
  )

  return (
    <div className="relative">
      <label htmlFor={id} className="text-sm font-medium text-gray-700">
        Bölüm{required ? ' *' : ''}
      </label>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="mt-1 flex min-h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 text-left text-sm text-navy"
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setOpen(true)
            setActive((current) => Math.min(current + 1, filtered.length - 1))
          }
          if (event.key === 'Escape') setOpen(false)
        }}
      >
        {selected?.name ?? placeholder}
        <span aria-hidden="true">⌄</span>
      </button>

      {open ? (
        <div className="absolute z-30 mt-1 w-full rounded-md border border-gray-200 bg-white p-2 shadow-lg">
          <input
            autoFocus
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setActive(0)
            }}
            placeholder="Bölüm ara"
            aria-label="Bölüm ara"
            className="mb-2 min-h-9 w-full rounded border border-gray-300 px-2 text-sm"
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActive((current) => Math.min(current + 1, filtered.length - 1))
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActive((current) => Math.max(current - 1, 0))
              }
              if (event.key === 'Enter' && filtered[active]) {
                onChange(filtered[active].id)
                setOpen(false)
              }
              if (event.key === 'Escape') setOpen(false)
            }}
          />
          {!required ? (
            <button
              type="button"
              className="block w-full px-2 py-1 text-left text-sm text-gray-500"
              onClick={() => {
                onChange('')
                setOpen(false)
              }}
            >
              Temizle
            </button>
          ) : null}
          <ul
            role="listbox"
            aria-label="Bölümler"
            className="max-h-48 overflow-y-auto"
          >
            {filtered.map((department, index) => (
              <li
                key={department.id}
                role="option"
                aria-selected={department.id === value}
              >
                <button
                  type="button"
                  className={`w-full px-2 py-1.5 text-left text-sm ${index === active ? 'bg-blue-50 text-navy' : ''}`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => {
                    onChange(department.id)
                    setOpen(false)
                  }}
                >
                  {department.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? (
        <p className="mt-1 text-sm text-red" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
