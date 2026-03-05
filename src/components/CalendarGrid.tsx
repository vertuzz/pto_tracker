'use client';

import { useState, useCallback } from 'react';

export interface DayInfo {
  /** YYYY-MM-DD */
  date: string;
  isWeekend: boolean;
  isHoliday: boolean;
  isToday: boolean;
  /** Employee names with PTO on this day */
  ptoNames: string[];
  /** Holiday name if applicable */
  holidayName?: string;
}

export interface CalendarGridProps {
  /** Initial year to display (defaults to current year) */
  initialYear?: number;
  /** Initial month 0-11 to display (defaults to current month) */
  initialMonth?: number;
  /**
   * Callback to supply day metadata for a given year/month.
   * Returns a map from "YYYY-MM-DD" to DayInfo.
   * If not provided, a basic calendar with weekends is rendered.
   */
  getDayInfo?: (year: number, month: number) => Map<string, DayInfo>;
  /** Called when navigating to a different month */
  onMonthChange?: (year: number, month: number) => void;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

export default function CalendarGrid({
  initialYear,
  initialMonth,
  getDayInfo,
  onMonthChange,
}: CalendarGridProps) {
  const now = new Date();
  const [year, setYear] = useState(initialYear ?? now.getFullYear());
  const [month, setMonth] = useState(initialMonth ?? now.getMonth());

  const todayStr = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());

  const navigate = useCallback(
    (delta: number) => {
      setMonth((prev) => {
        let newMonth = prev + delta;
        let newYear = year;
        if (newMonth < 0) {
          newMonth = 11;
          newYear = year - 1;
        } else if (newMonth > 11) {
          newMonth = 0;
          newYear = year + 1;
        }
        setYear(newYear);
        onMonthChange?.(newYear, newMonth);
        return newMonth;
      });
    },
    [year, onMonthChange],
  );

  const goToToday = useCallback(() => {
    const t = new Date();
    setYear(t.getFullYear());
    setMonth(t.getMonth());
    onMonthChange?.(t.getFullYear(), t.getMonth());
  }, [onMonthChange]);

  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startDow = firstDay.getDay(); // 0=Sun

  // Build day info map
  const dayInfoMap = getDayInfo ? getDayInfo(year, month) : null;

  return (
    <div className="calendar-component">
      {/* Header with navigation */}
      <div className="calendar-nav">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => navigate(-1)}
          aria-label="Previous month"
        >
          &larr; Prev
        </button>

        <div className="calendar-nav-title">
          <span className="calendar-month-label">
            {MONTH_NAMES[month]} {year}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-today"
            onClick={goToToday}
          >
            Today
          </button>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => navigate(1)}
          aria-label="Next month"
        >
          Next &rarr;
        </button>
      </div>

      {/* Legend */}
      <div className="calendar-legend">
        <span className="legend-item">
          <span className="legend-swatch legend-weekend" />
          Weekend
        </span>
        <span className="legend-item">
          <span className="legend-swatch legend-holiday" />
          Holiday
        </span>
        <span className="legend-item">
          <span className="legend-swatch legend-pto" />
          PTO
        </span>
      </div>

      {/* Day-of-week headers */}
      <div className="calendar-grid calendar-grid-monthly">
        {DAY_NAMES.map((d) => (
          <div key={d} className="calendar-header">
            {d}
          </div>
        ))}

        {/* Empty cells before first day */}
        {Array.from({ length: startDow }, (_, i) => (
          <div key={`empty-${i}`} className="calendar-day empty" />
        ))}

        {/* Day cells */}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const dateStr = formatDateKey(year, month, day);
          const dow = new Date(year, month, day).getDay();
          const isWeekend = dow === 0 || dow === 6;
          const isToday = dateStr === todayStr;

          // Use provided day info or fallback to basic weekend detection
          const info = dayInfoMap?.get(dateStr);
          const hasPto = info ? info.ptoNames.length > 0 : false;
          const isHoliday = info ? info.isHoliday : false;

          let className = 'calendar-day';
          if (hasPto) className += ' pto';
          else if (isHoliday) className += ' holiday';
          else if (isWeekend) className += ' weekend';
          if (isToday) className += ' today';

          let title = '';
          if (hasPto && info) {
            title = `PTO: ${info.ptoNames.join(', ')}`;
          } else if (isHoliday && info?.holidayName) {
            title = info.holidayName;
          } else if (isHoliday) {
            title = 'Holiday';
          }

          return (
            <div key={day} className={className} title={title}>
              <span className="calendar-day-number">{day}</span>
              {hasPto && info && (
                <span className="calendar-day-badge">{info.ptoNames.length}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
