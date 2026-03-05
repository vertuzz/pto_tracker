'use client';

import { useState, useEffect } from 'react';

interface Employee {
  id: number;
  name: string;
  country: string;
  created_at: string;
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [name, setName] = useState('');
  const [country, setCountry] = useState('USA');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editCountry, setEditCountry] = useState('');

  const fetchEmployees = async () => {
    const res = await fetch('/api/employees');
    const data = await res.json();
    setEmployees(data);
  };

  useEffect(() => { fetchEmployees(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) { setError('Name is required'); return; }

    const res = await fetch('/api/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), country }),
    });

    if (res.ok) {
      setName('');
      setCountry('USA');
      fetchEmployees();
    } else {
      const data = await res.json();
      setError(data.error || 'Failed to add employee');
    }
  };

  const handleDelete = async (id: number, empName: string) => {
    if (!confirm(`Delete ${empName}? This will also delete all their PTO records.`)) return;
    await fetch(`/api/employees/${id}`, { method: 'DELETE' });
    fetchEmployees();
  };

  const startEdit = (emp: Employee) => {
    setEditingId(emp.id);
    setEditName(emp.name);
    setEditCountry(emp.country);
  };

  const handleUpdate = async (id: number) => {
    const res = await fetch(`/api/employees/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editName.trim(), country: editCountry }),
    });
    if (res.ok) {
      setEditingId(null);
      fetchEmployees();
    }
  };

  return (
    <div>
      <h1>Employees</h1>

      <div className="card">
        <h2>Add Employee</h2>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleAdd} className="inline-form">
          <div className="form-group">
            <label>Name</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Employee name" />
          </div>
          <div className="form-group">
            <label>Country</label>
            <select value={country} onChange={e => setCountry(e.target.value)}>
              <option value="USA">USA</option>
              <option value="Netherlands">Netherlands</option>
              <option value="Colombia">Colombia</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary">Add</button>
        </form>
      </div>

      <div className="card">
        <h2>All Employees ({employees.length})</h2>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Country</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {employees.length === 0 ? (
              <tr><td colSpan={3} style={{ textAlign: 'center', color: '#999' }}>No employees yet</td></tr>
            ) : (
              employees.map(emp => (
                <tr key={emp.id}>
                  <td>
                    {editingId === emp.id ? (
                      <input type="text" value={editName} onChange={e => setEditName(e.target.value)} />
                    ) : (
                      <a href={`/employees/${emp.id}`}>{emp.name}</a>
                    )}
                  </td>
                  <td>
                    {editingId === emp.id ? (
                      <select value={editCountry} onChange={e => setEditCountry(e.target.value)}>
                        <option value="USA">USA</option>
                        <option value="Netherlands">Netherlands</option>
                        <option value="Colombia">Colombia</option>
                      </select>
                    ) : (
                      emp.country
                    )}
                  </td>
                  <td>
                    <div className="actions">
                      {editingId === emp.id ? (
                        <>
                          <button className="btn btn-primary btn-sm" onClick={() => handleUpdate(emp.id)}>Save</button>
                          <button className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>Cancel</button>
                        </>
                      ) : (
                        <>
                          <button className="btn btn-secondary btn-sm" onClick={() => startEdit(emp)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(emp.id, emp.name)}>Delete</button>
                        </>
                      )}
                    </div>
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
