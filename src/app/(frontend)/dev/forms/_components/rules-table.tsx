import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

import type { FormEntry } from '../_lib/registry'

export function RulesTable({ entry }: { entry: FormEntry }) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5 px-5 py-4">
        <h2 className="text-base font-semibold">{entry.tableTitle}</h2>
        <p className="text-[13px] text-muted-foreground">{entry.tableNote}</p>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="bg-zinc-50 hover:bg-zinc-50">
            <TableHead className="px-5">Поле</TableHead>
            <TableHead className="px-5">Правило</TableHead>
            <TableHead className="px-5">{entry.textColumn ?? 'Текст помилки'}</TableHead>
            <TableHead className="px-5">Де видно</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entry.rules.map((rule) => (
            <TableRow key={`${rule.field}-${rule.rule}`} className="align-top">
              <TableCell className="px-5 py-3 whitespace-normal">{rule.field}</TableCell>
              <TableCell className="px-5 py-3 whitespace-normal">{rule.rule}</TableCell>
              <TableCell
                className={cn(
                  'px-5 py-3 whitespace-normal',
                  rule.isError && 'font-medium text-red-700',
                )}
              >
                {rule.text}
              </TableCell>
              <TableCell className="px-5 py-3 whitespace-normal">{rule.where}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}
