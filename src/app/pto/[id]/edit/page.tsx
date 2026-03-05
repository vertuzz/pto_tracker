'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';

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

const LEAVE_TYPE_LABELS: Record<string, string> = {
  vacation: 'Vacation',
  sick_leave: 'Sick Leave',
  personal_days: 'Personal Days',
};

const LEAVE_TYPES = ['vacation', 'sick_leave', 'personal_days'] as const;

export default function EditPtoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [record, setRecord] = useState<PtoRecord | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [leaveType, setLeaveType] = useState<string>(LEAVE_TYPES[0]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/pto/${id}`)
      .then(r => {
        if (!r.ok) throw new Error('Not found');
        return r.json();
      })
      .then((data: PtoRecord) => {
        setRecord(data);
        setStartDate(data.start_date);
        setEndDate(data.end_date);
        setLeaveType(data.leave_type);
        setNotes(data.notes || '');
        setLoading(false);
      })
      .catch(() => {
        setError('PTO record not found');
        setLoading(false);
      });
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!startDate || !endDate) {
      setError('Please fill in all required fields');
      return;
    }

    if (startDate > endDate) {
      setError('End date must be on or after the start date');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/pto/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start_date: startDate,
          end_date: endDate,
          leave_type: leaveType,
          notes,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setSuccess(`PTO record updated (${data.business_days} business day${data.business_days !== 1 ? 's' : ''})`);
        setTimeout(() => router.push('/pto'), 1500);
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to update PTO record');
      }
    } catch {
      setError('Failed to update PTO record');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div>
        <div className="flex-between">
          <h1>Edit PTO Record</h1>
          <a href="/pto" className="btn btn-secondary btn-sm">&larr; Back</a>
        </div>
        <div className="card">Loading...</div>
      </div>
    );
  }

  if (!record) {
    return (
      <div>
        <div className="flex-between">
          <h1>Edit PTO Record</h1>
          <a href="/pto" className="btn btn-secondary btn-sm">&larr; Back</a>
        </div>
        <div className="card">
          <div className="error">PTO record not found</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex-between">
        <h1>Edit PTO Record</h1>
        <a href="/pto" className="btn btn-secondary btn-sm">&larr; Back</a>
      </div>
      <div className="card" style={{ maxWidth: 500 }}>
        <p style={{ marginBottom: '1rem', color: '#666' }}>
          <strong>{record.employee_name}</strong> ({record.employee_country})
        </p>
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}
        <form onSubmit={handleSubmit}>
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
                if (endDate < e.target.value) setEndDate(e.target.value);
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
            {submitting ? 'Saving...' : success ? 'Saved!' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
