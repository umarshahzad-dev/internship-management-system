import { useState } from 'react'
import { Button, Input, Panel } from '../../../components/ui'
import { calculateWorkingDays } from '../api/internships'

export function StudentWorkingDayCalculator() {
  const [workingDays, setWorkingDays] = useState<number | null>(null)
  const [range, setRange] = useState({ startDate: '', endDate: '' })

  return (
    <Panel
      className="mt-4"
      title="Çalışma günü hesapla"
      description="Staj tarih aralığınız için resmi tatilleri dikkate alarak çalışma gününü hesaplayın."
    >
      <div className="grid gap-3 sm:grid-cols-[12rem_12rem_auto] sm:items-end">
        <Input
          label="Başlangıç"
          type="date"
          value={range.startDate}
          onChange={(event) => setRange({ ...range, startDate: event.target.value })}
        />
        <Input
          label="Bitiş"
          type="date"
          value={range.endDate}
          onChange={(event) => setRange({ ...range, endDate: event.target.value })}
        />
        <Button
          onClick={() =>
            void calculateWorkingDays(range).then((result) =>
              setWorkingDays(result.totalDays),
            )
          }
        >
          Hesapla
        </Button>
      </div>
      {workingDays !== null ? (
        <p className="mt-3 text-sm font-semibold text-navy" role="status">
          Toplam çalışma günü: {workingDays}
        </p>
      ) : null}
    </Panel>
  )
}
