import { useState } from 'react'

/**
 * Wraps a chart and adds a "View as table" / "View chart" toggle.
 * Pass the chart as children and the table rows/columns as props.
 */
export default function ChartWithTable({ title, children, columns, rows }) {
  const [showTable, setShowTable] = useState(false)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <h3 style={{ margin: 0 }}>{title}</h3>
        <button
            onClick={() => setShowTable(s => !s)}
            style={{
                padding: '0.35rem 0.75rem',
                backgroundColor: 'transparent',
                color: '#2563eb',
                border: '1px solid #2563eb',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.875rem'
            }}
            >
            {showTable ? 'View chart' : 'View as table'}
        </button>
      </div>

      {showTable ? (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {columns.map(col => (
                <th key={col} style={{ textAlign: 'left', padding: '0.5rem', borderBottom: '2px solid #ccc' }}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td key={j} style={{ padding: '0.5rem', borderBottom: '1px solid #eee' }}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        children
      )}
    </div>
  )
}