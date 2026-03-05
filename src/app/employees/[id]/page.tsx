import { getDb } from '@/lib/db';
import { notFound } from 'next/navigation';

interface Employee {
  id: number;
  name: string;
  country: string;
}

interface PtoRecord {
  id: number;
  start_date: string;
  end_date: string;
  leave_type: string;
  business_days: number;
  notes: string;
}

function formatLeaveType(type: string) {
  return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

export default async function EmployeeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = getDb();
  const employee = db.prepare('SELECT * FROM employees WHERE id = ?').get(id) as Employee | undefined;

  if (!employee) notFound();

  const ptoRecords = db.prepare(
    'SELECT * FROM pto_records WHERE employee_id = ? ORDER BY start_date DESC'
  ).all(id) as PtoRecord[];

  const totalDays = ptoRecords.reduce((s, r) => s + r.business_days, 0);
  const vacationDays = ptoRecords.filter(r => r.leave_type === 'vacation').reduce((s, r) => s + r.business_days, 0);
  const sickDays = ptoRecords.filter(r => r.leave_type === 'sick_leave').reduce((s, r) => s + r.business_days, 0);
  const personalDays = ptoRecords.filter(r => r.leave_type === 'personal_days').reduce((s, r) => s + r.business_days, 0);

  return (
    <div>
      <div className="flex-between">
        <h1>{employee.name}</h1>
        <a href="/employees" className="btn btn-secondary btn-sm">&larr; Back</a>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{employee.country}</div>
          <div className="stat-label">Country</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{totalDays}</div>
          <div className="stat-label">Total PTO Days</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{vacationDays}</div>
          <div className="stat-label">Vacation</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{sickDays}</div>
          <div className="stat-label">Sick Leave</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{personalDays}</div>
          <div className="stat-label">Personal Days</div>
        </div>
      </div>

      <div className="card">
        <div className="flex-between">
          <h2>PTO Records</h2>
          <a href={`/pto/new?employee_id=${employee.id}`} className="btn btn-primary btn-sm">+ Add PTO</a>
        </div>
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Start</th>
              <th>End</th>
              <th>Business Days</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {ptoRecords.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', color: '#999' }}>No PTO records</td></tr>
            ) : (
              ptoRecords.map(r => (
                <tr key={r.id}>
                  <td>{formatLeaveType(r.leave_type)}</td>
                  <td>{r.start_date}</td>
                  <td>{r.end_date}</td>
                  <td>{r.business_days}</td>
                  <td>{r.notes}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
