import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { countBusinessDays, LEAVE_TYPES, type Country } from '@/lib/holidays';

export async function GET(request: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const employeeId = searchParams.get('employee_id');
  const year = searchParams.get('year');
  const leaveType = searchParams.get('leave_type');

  let query = `
    SELECT p.*, e.name as employee_name, e.country as employee_country
    FROM pto_records p
    JOIN employees e ON p.employee_id = e.id
    WHERE 1=1
  `;
  const params: unknown[] = [];

  if (employeeId) {
    query += ' AND p.employee_id = ?';
    params.push(employeeId);
  }
  if (year) {
    query += " AND strftime('%Y', p.start_date) = ?";
    params.push(year);
  }
  if (leaveType) {
    query += ' AND p.leave_type = ?';
    params.push(leaveType);
  }

  query += ' ORDER BY p.start_date DESC';
  const records = db.prepare(query).all(...params);
  return NextResponse.json(records);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { employee_id, start_date, end_date, leave_type, notes } = body;

  if (!employee_id || !start_date || !end_date || !leave_type) {
    return NextResponse.json({ error: 'Missing required fields: employee_id, start_date, end_date, and leave_type are required' }, { status: 400 });
  }

  // Validate date format (YYYY-MM-DD)
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(start_date) || !dateRegex.test(end_date)) {
    return NextResponse.json({ error: 'Invalid date format. Use YYYY-MM-DD' }, { status: 400 });
  }

  // Validate dates are real dates
  const startParsed = new Date(start_date + 'T00:00:00');
  const endParsed = new Date(end_date + 'T00:00:00');
  if (isNaN(startParsed.getTime()) || isNaN(endParsed.getTime())) {
    return NextResponse.json({ error: 'Invalid date values' }, { status: 400 });
  }

  if (!(LEAVE_TYPES as readonly string[]).includes(leave_type)) {
    return NextResponse.json({ error: `Invalid leave type. Must be one of: ${LEAVE_TYPES.join(', ')}` }, { status: 400 });
  }

  if (start_date > end_date) {
    return NextResponse.json({ error: 'Start date must be before or equal to end date' }, { status: 400 });
  }

  const db = getDb();
  const employee = db.prepare('SELECT * FROM employees WHERE id = ?').get(employee_id) as { country: Country } | undefined;
  if (!employee) {
    return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
  }

  const businessDays = countBusinessDays(start_date, end_date, employee.country);

  const result = db.prepare(
    'INSERT INTO pto_records (employee_id, start_date, end_date, leave_type, notes, business_days) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(employee_id, start_date, end_date, leave_type, notes || '', businessDays);

  const record = db.prepare(`
    SELECT p.*, e.name as employee_name, e.country as employee_country
    FROM pto_records p
    JOIN employees e ON p.employee_id = e.id
    WHERE p.id = ?
  `).get(result.lastInsertRowid);

  return NextResponse.json(record, { status: 201 });
}
