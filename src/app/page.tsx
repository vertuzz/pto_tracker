import { getDb } from '@/lib/db';
import { getHolidaysForYear, type Country } from '@/lib/holidays';

interface Employee {
  id: number;
  name: string;
  country: Country;
}

interface PtoRecord {
  id: number;
  employee_id: number;
  start_date: string;
  end_date: string;
  leave_type: string;
  business_days: number;
  employee_name: string;
  employee_country: string;
}

function getLeaveTypeBadge(type: string) {
  switch (type) {
    case 'vacation': return 'badge badge-vacation';
    case 'sick_leave': return 'badge badge-sick';
    case 'personal_days': return 'badge badge-personal';
    default: return 'badge';
  }
}

function formatLeaveType(type: string) {
  return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

export default function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; country?: string }>;
}) {
  return <DashboardContent searchParams={searchParams} />;
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; country?: string }>;
}) {
  const params = await searchParams;
  const currentYear = params.year ? parseInt(params.year) : new Date().getFullYear();
  const filterCountry = params.country || '';

  const db = getDb();

  const employees = db.prepare('SELECT * FROM employees ORDER BY name').all() as Employee[];

  let ptoQuery = `
    SELECT p.*, e.name as employee_name, e.country as employee_country
    FROM pto_records p
    JOIN employees e ON p.employee_id = e.id
    WHERE strftime('%Y', p.start_date) = ?
  `;
  const ptoParams: unknown[] = [String(currentYear)];

  if (filterCountry) {
    ptoQuery += ' AND e.country = ?';
    ptoParams.push(filterCountry);
  }

  ptoQuery += ' ORDER BY p.start_date DESC';
  const ptoRecords = db.prepare(ptoQuery).all(...ptoParams) as PtoRecord[];

  // Stats
  const totalEmployees = filterCountry
    ? employees.filter(e => e.country === filterCountry).length
    : employees.length;

  const totalPtoDays = ptoRecords.reduce((sum, r) => sum + r.business_days, 0);
  const totalRecords = ptoRecords.length;

  const byType: Record<string, number> = {};
  for (const r of ptoRecords) {
    byType[r.leave_type] = (byType[r.leave_type] || 0) + r.business_days;
  }

  // Calendar data: build PTO entries per date with employee info and leave type
  interface CalendarPtoEntry {
    name: string;
    leaveType: string;
  }
  const ptoDatesMap = new Map<string, CalendarPtoEntry[]>(); // date -> entries
  for (const r of ptoRecords) {
    const start = new Date(r.start_date + 'T00:00:00');
    const end = new Date(r.end_date + 'T00:00:00');
    const current = new Date(start);
    while (current <= end) {
      const day = current.getDay();
      if (day !== 0 && day !== 6) {
        const key = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`;
        if (!ptoDatesMap.has(key)) ptoDatesMap.set(key, []);
        ptoDatesMap.get(key)!.push({ name: r.employee_name, leaveType: r.leave_type });
      }
      current.setDate(current.getDate() + 1);
    }
  }

  // Get all holiday sets for the year
  const countries: Country[] = filterCountry
    ? [filterCountry as Country]
    : ['USA', 'Netherlands', 'Colombia'];
  const allHolidays = new Set<string>();
  for (const c of countries) {
    for (const h of getHolidaysForYear(c, currentYear)) {
      allHolidays.add(h);
    }
  }

  const months = Array.from({ length: 12 }, (_, i) => i);
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div>
      <div className="flex-between">
        <h1>Dashboard - {currentYear}</h1>
        <div className="actions">
          <a href={`/?year=${currentYear - 1}${filterCountry ? `&country=${filterCountry}` : ''}`} className="btn btn-secondary btn-sm">&larr; {currentYear - 1}</a>
          <a href={`/?year=${currentYear + 1}${filterCountry ? `&country=${filterCountry}` : ''}`} className="btn btn-secondary btn-sm">{currentYear + 1} &rarr;</a>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <label>Filter by Country</label>
          <div className="actions">
            <a href={`/?year=${currentYear}`} className={`btn btn-sm ${!filterCountry ? 'btn-primary' : 'btn-secondary'}`}>All</a>
            <a href={`/?year=${currentYear}&country=USA`} className={`btn btn-sm ${filterCountry === 'USA' ? 'btn-primary' : 'btn-secondary'}`}>USA</a>
            <a href={`/?year=${currentYear}&country=Netherlands`} className={`btn btn-sm ${filterCountry === 'Netherlands' ? 'btn-primary' : 'btn-secondary'}`}>Netherlands</a>
            <a href={`/?year=${currentYear}&country=Colombia`} className={`btn btn-sm ${filterCountry === 'Colombia' ? 'btn-primary' : 'btn-secondary'}`}>Colombia</a>
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{totalEmployees}</div>
          <div className="stat-label">Employees</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{totalPtoDays}</div>
          <div className="stat-label">Total PTO Days</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{totalRecords}</div>
          <div className="stat-label">PTO Records</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{byType['vacation'] || 0}</div>
          <div className="stat-label">Vacation Days</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{byType['sick_leave'] || 0}</div>
          <div className="stat-label">Sick Leave Days</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{byType['personal_days'] || 0}</div>
          <div className="stat-label">Personal Days</div>
        </div>
      </div>

      {/* Summary Table */}
      <div className="card">
        <h2>Employee PTO Summary</h2>
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Country</th>
              <th>Vacation</th>
              <th>Sick Leave</th>
              <th>Personal</th>
              <th>Total Days</th>
            </tr>
          </thead>
          <tbody>
            {(() => {
              const filteredEmployees = filterCountry
                ? employees.filter(e => e.country === filterCountry)
                : employees;

              if (filteredEmployees.length === 0) {
                return (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: '#999' }}>No employees found. <a href="/employees">Add employees</a> to get started.</td></tr>
                );
              }

              return filteredEmployees.map(emp => {
                const empRecords = ptoRecords.filter(r => r.employee_id === emp.id);
                const vacation = empRecords.filter(r => r.leave_type === 'vacation').reduce((s, r) => s + r.business_days, 0);
                const sick = empRecords.filter(r => r.leave_type === 'sick_leave').reduce((s, r) => s + r.business_days, 0);
                const personal = empRecords.filter(r => r.leave_type === 'personal_days').reduce((s, r) => s + r.business_days, 0);
                return (
                  <tr key={emp.id}>
                    <td><a href={`/employees/${emp.id}`}>{emp.name}</a></td>
                    <td>{emp.country}</td>
                    <td>{vacation}</td>
                    <td>{sick}</td>
                    <td>{personal}</td>
                    <td><strong>{vacation + sick + personal}</strong></td>
                  </tr>
                );
              });
            })()}
          </tbody>
        </table>
      </div>

      {/* Calendar View */}
      <div className="card">
        <h2>Calendar View - {currentYear}</h2>
        <div className="calendar-legend">
          <span><span className="legend-swatch" style={{ background: '#f0f0f0' }}></span>Weekend</span>
          <span><span className="legend-swatch" style={{ background: '#fff3e0' }}></span>Holiday</span>
          <span><span className="legend-swatch legend-swatch-vacation"></span>Vacation</span>
          <span><span className="legend-swatch legend-swatch-sick"></span>Sick Leave</span>
          <span><span className="legend-swatch legend-swatch-personal"></span>Personal</span>
        </div>
        <div className="month-grid">
          {months.map(month => {
            const firstDay = new Date(currentYear, month, 1);
            const daysInMonth = new Date(currentYear, month + 1, 0).getDate();
            const startDow = firstDay.getDay();

            return (
              <div key={month} style={{ marginBottom: '1rem' }}>
                <div className="calendar-month-title">{monthNames[month]}</div>
                <div className="calendar-grid">
                  {dayNames.map(d => (
                    <div key={d} className="calendar-header">{d}</div>
                  ))}
                  {Array.from({ length: startDow }, (_, i) => (
                    <div key={`empty-${i}`} className="calendar-day empty"></div>
                  ))}
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const day = i + 1;
                    const dateStr = `${currentYear}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const dow = new Date(currentYear, month, day).getDay();
                    const isWeekend = dow === 0 || dow === 6;
                    const isHol = allHolidays.has(dateStr);
                    const ptoEntries = ptoDatesMap.get(dateStr);
                    const hasPto = !!ptoEntries && ptoEntries.length > 0;
                    const isToday = dateStr === todayStr;

                    let className = 'calendar-day';
                    if (hasPto) className += ' has-pto';
                    else if (isHol) className += ' holiday';
                    else if (isWeekend) className += ' weekend';
                    if (isToday) className += ' today';

                    const title = hasPto
                      ? ptoEntries.map(e => `${e.name} (${formatLeaveType(e.leaveType)})`).join(', ')
                      : isHol ? 'Holiday' : '';

                    return (
                      <div key={day} className={className} title={title}>
                        <span className="calendar-day-number">{day}</span>
                        {hasPto && (
                          <div className="pto-indicators">
                            {ptoEntries.slice(0, 3).map((entry, idx) => {
                              const initials = entry.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
                              return (
                                <span
                                  key={idx}
                                  className={`pto-indicator pto-indicator-${entry.leaveType}`}
                                  title={`${entry.name} - ${formatLeaveType(entry.leaveType)}`}
                                >
                                  {initials}
                                </span>
                              );
                            })}
                            {ptoEntries.length > 3 && (
                              <span className="pto-indicator pto-indicator-more">+{ptoEntries.length - 3}</span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent PTO Records */}
      <div className="card">
        <div className="flex-between">
          <h2>Recent PTO Records</h2>
          <a href="/pto/new" className="btn btn-primary btn-sm">+ Add PTO</a>
        </div>
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Type</th>
              <th>Start</th>
              <th>End</th>
              <th>Business Days</th>
            </tr>
          </thead>
          <tbody>
            {ptoRecords.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', color: '#999' }}>No PTO records for {currentYear}</td></tr>
            ) : (
              ptoRecords.slice(0, 10).map(r => (
                <tr key={r.id}>
                  <td>{r.employee_name}</td>
                  <td><span className={getLeaveTypeBadge(r.leave_type)}>{formatLeaveType(r.leave_type)}</span></td>
                  <td>{r.start_date}</td>
                  <td>{r.end_date}</td>
                  <td>{r.business_days}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
