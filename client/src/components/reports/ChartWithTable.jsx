import { useState } from 'react'
import { Button } from '../ui/button'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/table'

/**
 * Wraps a chart and adds a "View as table" / "View chart" toggle.
 * Pass the chart as children and the table rows/columns as props.
 */
export default function ChartWithTable({ title, children, columns, rows }) {
  const [showTable, setShowTable] = useState(false)

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3>{title}</h3>
        <Button variant="outline" size="sm" onClick={() => setShowTable((s) => !s)}>
          {showTable ? 'View chart' : 'View as table'}
        </Button>
      </div>

      {showTable ? (
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead key={col}>{col}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={i}>
                {row.map((cell, j) => (
                  <TableCell key={j}>{cell}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        children
      )}
    </div>
  )
}
