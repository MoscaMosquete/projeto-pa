import type { ActivityInput } from './db';

export interface ActivityFormValues {
  title: string;
  starts_at: string;
  workload_minutes: string;
  seats: string;
}

export interface RegistrationFormValues {
  name: string;
  enrollment: string;
}

export type ActivityValidation =
  | { ok: true; value: ActivityInput; values: ActivityFormValues }
  | { ok: false; errors: string[]; values: ActivityFormValues };

export type RegistrationValidation =
  | { ok: true; value: RegistrationFormValues; values: RegistrationFormValues }
  | { ok: false; errors: string[]; values: RegistrationFormValues };

const localDateTimePattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

export function isValidLocalDateTime(value: string): boolean {
  const match = localDateTimePattern.exec(value);

  if (!match) {
    return false;
  }

  const [, year, month, day, hour, minute] = match;
  const numericYear = Number(year);
  const numericMonth = Number(month);
  const numericDay = Number(day);
  const numericHour = Number(hour);
  const numericMinute = Number(minute);

  const date = new Date(
    numericYear,
    numericMonth - 1,
    numericDay,
    numericHour,
    numericMinute,
  );

  return (
    date.getFullYear() === numericYear &&
    date.getMonth() === numericMonth - 1 &&
    date.getDate() === numericDay &&
    date.getHours() === numericHour &&
    date.getMinutes() === numericMinute
  );
}

export function parseId(value: string | undefined): number | undefined {
  if (!value) {
    return undefined;
  }

  const id = Number(value);

  return Number.isInteger(id) && id > 0 ? id : undefined;
}

function readString(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === 'string' ? value.trim() : '';
}

export function parseActivityInput(body: Record<string, unknown>): ActivityValidation {
  const values: ActivityFormValues = {
    title: readString(body, 'title'),
    starts_at: readString(body, 'starts_at'),
    workload_minutes: readString(body, 'workload_minutes'),
    seats: readString(body, 'seats'),
  };

  const errors: string[] = [];

  if (values.title.length < 3 || values.title.length > 120) {
    errors.push('O nome da atividade deve ter entre 3 e 120 caracteres.');
  }

  if (!isValidLocalDateTime(values.starts_at)) {
    errors.push('Informe uma data e hora de início válidas.');
  }

  const workloadMinutes = Number(values.workload_minutes);

  if (!Number.isInteger(workloadMinutes) || workloadMinutes < 1 || workloadMinutes > 600) {
    errors.push('A carga horária deve estar entre 1 e 600 minutos.');
  }

  const seats = Number(values.seats);

  if (!Number.isInteger(seats) || seats < 1 || seats > 1000) {
    errors.push('O número de vagas deve estar entre 1 e 1000.');
  }

  if (errors.length > 0) {
    return { ok: false, errors, values };
  }

  return {
    ok: true,
    values,
    value: {
      title: values.title,
      starts_at: values.starts_at,
      workload_minutes: workloadMinutes,
      seats,
    },
  };
}

export function parseRegistrationInput(
  body: Record<string, unknown>,
): RegistrationValidation {
  const values: RegistrationFormValues = {
    name: readString(body, 'name'),
    enrollment: readString(body, 'enrollment'),
  };

  const errors: string[] = [];

  if (values.name.length < 2 || values.name.length > 120) {
    errors.push('O nome deve ter entre 2 e 120 caracteres.');
  }

  if (values.enrollment.length < 1 || values.enrollment.length > 30) {
    errors.push('A matrícula deve ter entre 1 e 30 caracteres.');
  }

  if (errors.length > 0) {
    return { ok: false, errors, values };
  }

  return { ok: true, values, value: values };
}
