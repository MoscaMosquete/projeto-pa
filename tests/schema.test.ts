import { readFileSync } from 'node:fs';
import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const schemaSql = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');

let db: Database.Database;

beforeEach(() => {
  db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  db.exec(schemaSql);
});

afterEach(() => {
  db.close();
});

function insertStudent(enrollment = '2024001', name = 'Aluno Fictício'): number {
  const result = db
    .prepare('INSERT INTO students (name, enrollment) VALUES (?, ?)')
    .run(name, enrollment);

  return Number(result.lastInsertRowid);
}

function insertActivity(
  title = 'Atividade Fictícia',
  startsAt = '2026-12-10T19:00:00',
  workloadMinutes = 120,
  seats = 10,
): number {
  const result = db
    .prepare(
      'INSERT INTO activities (title, starts_at, workload_minutes, seats) VALUES (?, ?, ?, ?)',
    )
    .run(title, startsAt, workloadMinutes, seats);

  return Number(result.lastInsertRowid);
}

function insertRegistration(studentId: number, activityId: number): void {
  db.prepare('INSERT INTO registrations (student_id, activity_id) VALUES (?, ?)').run(
    studentId,
    activityId,
  );
}

describe('schema', () => {
  it('cria as tabelas students, activities e registrations', () => {
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
      )
      .all() as Array<{ name: string }>;

    expect(tables.map((table) => table.name)).toEqual(['activities', 'registrations', 'students']);
  });

  it('rejeita matrícula duplicada, sem diferenciar maiúsculas de minúsculas', () => {
    insertStudent('ABCDE');

    expect(() => insertStudent('abcde')).toThrow();
  });

  it('rejeita inscrição duplicada do mesmo aluno na mesma atividade', () => {
    const studentId = insertStudent();
    const activityId = insertActivity();

    insertRegistration(studentId, activityId);

    expect(() => insertRegistration(studentId, activityId)).toThrow();
  });

  it('permite o mesmo aluno em atividades diferentes', () => {
    const studentId = insertStudent();
    const firstActivityId = insertActivity('Palestra');
    const secondActivityId = insertActivity('Oficina');

    insertRegistration(studentId, firstActivityId);
    insertRegistration(studentId, secondActivityId);

    const total = db.prepare('SELECT COUNT(*) AS total FROM registrations').get() as {
      total: number;
    };

    expect(total.total).toBe(2);
  });

  it('rejeita inscrição para aluno inexistente', () => {
    const activityId = insertActivity();

    expect(() => insertRegistration(999, activityId)).toThrow();
  });

  it('rejeita inscrição para atividade inexistente', () => {
    const studentId = insertStudent();

    expect(() => insertRegistration(studentId, 999)).toThrow();
  });

  it('rejeita atividade com vagas ou carga horária inválidas', () => {
    expect(() => insertActivity('Sem vagas', '2026-12-10T19:00:00', 120, 0)).toThrow();
    expect(() => insertActivity('Sem carga', '2026-12-10T19:00:00', 0, 10)).toThrow();
  });

  it('rejeita presença fora de 0 ou 1', () => {
    const studentId = insertStudent();
    const activityId = insertActivity();

    expect(() =>
      db
        .prepare('INSERT INTO registrations (student_id, activity_id, present) VALUES (?, ?, ?)')
        .run(studentId, activityId, 2),
    ).toThrow();
  });
});
