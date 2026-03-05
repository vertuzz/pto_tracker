'use client';

import { useState, useEffect, useCallback } from 'react';

interface PtoRecord {
  id: number;
  employee_id: number;
  start_date: string;
  end_date: string;
  leave_type: string;
  business_days: number;
  notes: string;
  employee_name: string;
  employee_country: string;
}

interface Employee {
  id: number;
  name: string;
  country: string;
}

function formatLeaveType(type: string) {
  return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function getLeaveTypeBadge(type: string) {
  switch (type) {
    case 'vacation': return 'badge badge-vacation';
    case 'sick_leave': return 'badge badge-sick';
    case 'personal_days': return 'badge badge-personal';
    default: return 'badge';
  }
}

export default function PtoPage() {
  const [records, setRecords] = useState<PtoRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filterYear, setFilterYear] = useState(String(new Date().getFullYear()));
  const [filterEmployee, setFilterEmployee] = useState('');
  const [filterType, setFilterType] = useState('');

  const fetchRecords = useCallback(async () => {
    const params = new URLSearchParams();
    if (filterYear) params.set('year', filterYear);
    if (filterEmployee) params.set('employee_id', filterEmployee);
    if (filterType) params.set('leave_type', filterType);
    const res = await fetch(`/api/pto?${params}`);
    const data = await res.json();
    setRecords(data);
  }, [filterYear, filterEmployee, filterType]);

  const fetchEmployees = async () => {
    const res = await fetch('/api/employees');
    setEmployees(await res.json());
  };

  useEffect(() => { fetchEmployees(); }, []);
  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this PTO record?')) return;
    await fetch(`/api/pto/${id}`, { method: 'DELETE' });
    fetchRecords();
  };

  return (
    <div>
      <div className="flex-between">
        <h1>PTO Records</h1>
        <a href="/pto/new" className="btn btn-primary">+ Add PTO Record</a>
      </div>

      <div className="card">
        <div className="filters">
          <div className="form-group">
            <label>Year</label>
            <select value={filterYear} onChange={e => setFilterYear(e.target.value)}>
              {[2024, 2025, 2026, 2027].map(y => (
                <option key={y} value={String(y)}>{y}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Employee</label>
            <select value={filterEmployee} onChange={e => setFilterEmployee(e.target.value)}>
              <option value="">All</option>
              {employees.map(emp => (
                <option key={emp.id} value={String(emp.id)}>{emp.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Leave Type</label>
            <select value={filterType} onChange={e => setFilterType(e.target.value)}>
              <option value="">All</option>
              <option value="vacation">Vacation</option>
              <option value="sick_leave">Sick Leave</option>
              <option value="personal_days">Personal Days</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Country</th>
              <th>Type</th>
              <th>Start</th>
              <th>End</th>
              <th>Business Days</th>
              <th>Notes</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.length === 0 ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', color: '#999' }}>No records found</td></tr>
            ) : (
              records.map(r => (
                <tr key={r.id}>
                  <td>{r.employee_name}</td>
                  <td>{r.employee_country}</td>
                  <td><span className={getLeaveTypeBadge(r.leave_type)}>{formatLeaveType(r.leave_type)}</span></td>
                  <td>{r.start_date}</td>
                  <td>{r.end_date}</td>
                  <td>{r.business_days}</td>
                  <td>{r.notes}</td>
                  <td>
                    <a href={`/pto/${r.id}/edit`} className="btn btn-secondary btn-sm" style={{ marginRight: 4 }}>Edit</a>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
