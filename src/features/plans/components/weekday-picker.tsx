"use client";

import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { sortWeekdays, WEEKDAYS, type Weekday } from "@/features/plans/model";

type WeekdayPickerProps = {
  label: string;
  value: Weekday[];
  disabled?: boolean;
  onChange: (days: Weekday[]) => void;
};

export function WeekdayPicker({ label, value, disabled = false, onChange }: WeekdayPickerProps) {
  return (
    <ToggleButtonGroup
      size="small"
      color="primary"
      fullWidth
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(_, days: Weekday[]) => onChange(sortWeekdays(days))}
      className="max-w-sm sm:mt-6.5"
    >
      {WEEKDAYS.map((day) => (
        <ToggleButton key={day.value} value={day.value} aria-label={day.label} title={day.label} className="min-w-0 flex-1 shrink px-0 text-sm aria-pressed:bg-primary aria-pressed:text-on-primary">
          {day.short}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
