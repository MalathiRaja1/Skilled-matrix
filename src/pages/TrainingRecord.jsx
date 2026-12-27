import { useEffect, useMemo, useState } from 'react'
import api from '../api/client'
import { fmtDate } from '../components/StageCell'
import { RANK_LETTER, stageRank, stationsFor } from '../components/stageUtils'

const MIN_ROWS = 7

const blankInfo = { jobTitle: '', trainerName: '', trainerJob: '', trainerContact: '' }

// Printable training record for one employee, laid out like the Eaton form.
// Employee, department and the station rows come from the Assign Employee screen.
// Trainer details and training dates are typed here for printing and are not saved.
export default function TrainingRecord() {
  const [employees, setEmployees] = useState([])
  const [assignments, setAssignments] = useState([])
  const [empId, setEmpId] = useState('')
  const [info, setInfo] = useState(blankInfo)
  const [rowInputs, setRowInputs] = useState({}) // workStationCode -> { from, to, trainedBy, trainer }
  const [logoOk, setLogoOk] = useState(true)

  useEffect(() => {
    api.get('/employees')
      .then((r) => {
        setEmployees(r.data)
        if (r.data.length) setEmpId(r.data[0].empId)
      })
      .catch(() => {})
    api.get('/assignemployees').then((r) => setAssignments(r.data)).catch(() => {})
  }, [])

  const employee = employees.find((e) => e.empId === empId)

  const stations = useMemo(() => {
    const name = (r) => `${r.area?.areaName ?? r.areaCode} ${r.workStation?.workStationName ?? r.workStationCode}`
    return stationsFor(assignments.filter((a) => a.empId === empId)).sort((x, y) =>
      name(x).localeCompare(name(y))
    )
  }, [assignments, empId])

  const changeEmployee = (id) => {
    setEmpId(id)
    setInfo(blankInfo)
    setRowInputs({})
  }

  const setRow = (code, patch) => setRowInputs((m) => ({ ...m, [code]: { ...m[code], ...patch } }))
  const rowCount = Math.max(MIN_ROWS, stations.length)

  return (
    <div className="page">
      <div className="no-print report-controls">
        <h1>Employee Assign Report</h1>
        <select value={empId} onChange={(e) => changeEmployee(e.target.value)}>
          {employees.map((e) => (
            <option key={e.empId} value={e.empId}>{e.empId} — {e.empName}</option>
          ))}
        </select>
        <button type="button" onClick={() => window.print()}>Print</button>
      </div>
      <p className="no-print report-note">
        Trainer details and training dates are typed here just for printing — they aren't saved.
        Assigned Date is the T (training) start date.
      </p>

      {!employee ? (
        <p>No employees yet.</p>
      ) : (
        <div className="sheet">
          <div className="sheet-banner">
            {logoOk ? (
              <img src="/logo.png" alt="" onError={() => setLogoOk(false)} />
            ) : (
              <span />
            )}
            <span>Skill Matrix</span>
          </div>

          <table className="sheet-table">
            <tbody>
              <tr><th colSpan={4} className="sheet-section">General Information</th></tr>
              <tr>
                <td className="sheet-label">Employee&apos;s Name</td>
                <td>{employee.empName} ({employee.empId})</td>
                <td className="sheet-label">Trainer&apos;s Name</td>
                <td><input value={info.trainerName} onChange={(e) => setInfo({ ...info, trainerName: e.target.value })} /></td>
              </tr>
              <tr>
                <td className="sheet-label">Job Title</td>
                <td><input value={info.jobTitle} onChange={(e) => setInfo({ ...info, jobTitle: e.target.value })} /></td>
                <td className="sheet-label">Trainer&apos;s Job Title</td>
                <td><input value={info.trainerJob} onChange={(e) => setInfo({ ...info, trainerJob: e.target.value })} /></td>
              </tr>
              <tr>
                <td className="sheet-label">Department</td>
                <td>{employee.department?.deptName ?? ''}</td>
                <td className="sheet-label">Contact Information</td>
                <td><input value={info.trainerContact} onChange={(e) => setInfo({ ...info, trainerContact: e.target.value })} /></td>
              </tr>
            </tbody>
          </table>

          <table className="sheet-table">
            <thead>
              <tr><th colSpan={8} className="sheet-section">Training Details</th></tr>
              <tr className="sheet-colhead">
                <th>#</th>
                <th>Training Activity</th>
                <th>Assigned Date</th>
                <th>From Date</th>
                <th>To Date</th>
                <th>Trained By</th>
                <th>Trainer</th>
                <th>Stage</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: rowCount }, (_, i) => {
                const r = stations[i]
                const inputs = (r && rowInputs[r.workStationCode]) || {}
                const letter = r ? RANK_LETTER[stageRank(r)] : null
                // One editable cell; blank rows stay empty
                const field = (key, type = 'text') =>
                  r && (
                    <input
                      type={type}
                      value={inputs[key] || ''}
                      onChange={(e) => setRow(r.workStationCode, { [key]: e.target.value })}
                    />
                  )
                return (
                  <tr key={i}>
                    <td className="c">{i + 1}</td>
                    <td>
                      {r ? `${r.workStation?.workStationName ?? r.workStationCode} — ${r.area?.areaName ?? r.areaCode}` : ''}
                    </td>
                    <td className="c">{r ? fmtDate(r.tStartDate) : ''}</td>
                    <td>{field('from', 'date')}</td>
                    <td>{field('to', 'date')}</td>
                    <td>{field('trainedBy')}</td>
                    <td>{field('trainer')}</td>
                    <td className="c">
                      {letter && (
                        <span className={`stage-chip stage-${letter}`}><strong>{letter.toUpperCase()}</strong></span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
