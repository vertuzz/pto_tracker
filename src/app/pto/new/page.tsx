'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface Employee {
  id: number;
  name: string;
  country: string;
}

const LEAVE_TYPE_LABELS: Record<string, string> = {
  vacation: 'Vacation',
  sick_leave: 'Sick Leave',
  personal_days: 'Personal Days',
};

const LEAVE_TYPES = ['vacation', 'sick_leave', 'personal_days'] as const;

function NewPtoForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeeId, setEmployeeId] = useState(searchParams.get('employee_id') || '');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [leaveType, setLeaveType] = useState<string>(LEAVE_TYPES[0]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingEmployees, setLoadingEmployees] = useState(true);

  useEffect(() => {
    fetch('/api/employees')
      .then(r => r.json())
      .then(data => {
        setEmployees(data);
        setLoadingEmployees(false);
      })
      .catch(() => {
        setError('Failed to load employees');
        setLoadingEmployees(false);
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!employeeId || !startDate || !endDate) {
      setError('Please fill in all required fields');
      return;
    }

    if (startDate > endDate) {
      setError('End date must be on or after the start date');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/pto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_id: parseInt(employeeId),
          start_date: startDate,
          end_date: endDate,
          leave_type: leaveType,
          notes,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const empName = employees.find(e => e.id === parseInt(employeeId))?.name || 'Employee';
        setSuccess(`PTO record created for ${empName} (${data.business_days} business day${data.business_days !== 1 ? 's' : ''})`);
        // Reset form fields
        setEmployeeId('');
        setStartDate('');
        setEndDate('');
        setLeaveType(LEAVE_TYPES[0]);
        setNotes('');
        // Redirect after brief delay so user sees success message
        setTimeout(() => router.push('/pto'), 1500);
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to create PTO record');
      }
    } catch {
      setError('Failed to create PTO record');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 500 }}>
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Employee *</label>
          <select value={employeeId} onChange={e => setEmployeeId(e.target.value)} required disabled={loadingEmployees}>
            <option value="">{loadingEmployees ? 'Loading employees...' : 'Select employee...'}</option>
            {employees.map(emp => (
              <option key={emp.id} value={String(emp.id)}>{emp.name} ({emp.country})</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Leave Type *</label>
          <select value={leaveType} onChange={e => setLeaveType(e.target.value)}>
            {LEAVE_TYPES.map(lt => (
              <option key={lt} value={lt}>{LEAVE_TYPE_LABELS[lt]}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Start Date *</label>
          <input
            type="date"
            value={startDate}
            onChange={e => {
              setStartDate(e.target.value);
              if (!endDate || endDate < e.target.value) setEndDate(e.target.value);
            }}
            required
          />
        </div>
        <div className="form-group">
          <label>End Date *</label>
          <input
            type="date"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
            min={startDate}
            required
          />
        </div>
        <div className="form-group">
          <label>Notes</label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={3}
            placeholder="Optional notes..."
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={submitting || !!success}>
          {submitting ? 'Creating...' : success ? 'Created!' : 'Create PTO Record'}
        </button>
      </form>
    </div>
  );
}

export default function NewPtoPage() {
  return (
    <div>
      <div className="flex-between">
        <h1>Add PTO Record</h1>
        <a href="/pto" className="btn btn-secondary btn-sm">&larr; Back</a>
      </div>
      <Suspense fallback={<div className="card">Loading...</div>}>
        <NewPtoForm />
      </Suspense>
    </div>
  );
}
