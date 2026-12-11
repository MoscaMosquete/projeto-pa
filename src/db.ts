import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const defaultDatabaseFile = path.resolve(process.cwd(), 'data', 'app.db');

export type Db = Database.Database;

export interface Activity {
  id: number;
  title: string;
  starts_at: string;
  workload_minutes: number;
  seats: number;
  created_at: string;
}

export interface ActivityWithCounts extends Activity {
  registered_count: number;
  present_count: number;
}

export interface Student {
  id: number;
  name: string;
  enrollment: string;
  created_at: string;
}

export interface ActivityRegistration {
  id: number;
  student_id: number;
  student_name: string;
  enrollment: string;
  present: number;
}

export interface StudentRegistration {
  id: number;
  activity_id: number;
  title: string;
  starts_at: string;
  workload_minutes: number;
  present: number;
}

export interface AttendedActivity {
  id: number;
  title: string;
  starts_at: string;
  workload_minutes: number;
}

export interface ActivityInput {
  title: string;
  starts_at: string;
  workload_minutes: number;
  seats: number;
}

export type RegisterResult =
  | { status: 'ok'; student: Student }
  | { status: 'atividade-inexistente' }
  | { status: 'lotada' }
  | { status: 'duplicada' }
  | { status: 'matricula-conflito' };

let sharedDatabase: Database.Database | null = null;

export function resolveDatabaseFile(): string {
  const configured = process.env.DATABASE_FILE;
  return configured ? path.resolve(configured) : defaultDatabaseFile;
}

export function openDatabase(file: string = resolveDatabaseFile()): Database.Database {
  if (file !== ':memory:') {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }

  const db = new Database(file);
  db.pragma('foreign_keys = ON');

  return db;
}

export function getDatabase(): Database.Database {
  if (!sharedDatabase) {
    sharedDatabase = openDatabase();
  }

  return sharedDatabase;
}

const activityCountsSelect = `
  SELECT
    a.*,
    (SELECT COUNT(*) FROM registrations r WHERE r.activity_id = a.id) AS registered_count,
    (SELECT COUNT(*) FROM registrations r WHERE r.activity_id = a.id AND r.present = 1) AS present_count
  FROM activities a
`;

export function listActivities(db: Db): ActivityWithCounts[] {
  return db
    .prepare(`${activityCountsSelect} ORDER BY a.starts_at, a.id`)
    .all() as ActivityWithCounts[];
}

export function getActivity(db: Db, activityId: number): ActivityWithCounts | undefined {
  return db
    .prepare(`${activityCountsSelect} WHERE a.id = ?`)
    .get(activityId) as ActivityWithCounts | undefined;
}

export function createActivity(db: Db, input: ActivityInput): number {
  const result = db
    .prepare(
      'INSERT INTO activities (title, starts_at, workload_minutes, seats) VALUES (?, ?, ?, ?)',
    )
    .run(input.title, input.starts_at, input.workload_minutes, input.seats);

  return Number(result.lastInsertRowid);
}

export function updateActivity(db: Db, activityId: number, input: ActivityInput): boolean {
  const result = db
    .prepare(
      'UPDATE activities SET title = ?, starts_at = ?, workload_minutes = ?, seats = ? WHERE id = ?',
    )
    .run(input.title, input.starts_at, input.workload_minutes, input.seats, activityId);

  return result.changes > 0;
}

export function deleteActivity(db: Db, activityId: number): boolean {
  const result = db.prepare('DELETE FROM activities WHERE id = ?').run(activityId);
  return result.changes > 0;
}

export function countRegistrations(db: Db, activityId: number): number {
  const row = db
    .prepare('SELECT COUNT(*) AS total FROM registrations WHERE activity_id = ?')
    .get(activityId) as { total: number };

  return row.total;
}

export function findStudentByEnrollment(db: Db, enrollment: string): Student | undefined {
  return db.prepare('SELECT * FROM students WHERE enrollment = ?').get(enrollment) as
    | Student
    | undefined;
}

export function getStudentById(db: Db, studentId: number): Student | undefined {
  return db.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as
    | Student
    | undefined;
}

export function listAttendedActivities(db: Db, studentId: number): AttendedActivity[] {
  return db
    .prepare(
      `SELECT
        a.id,
        a.title,
        a.starts_at,
        a.workload_minutes
      FROM registrations r
      JOIN activities a ON a.id = r.activity_id
      WHERE r.student_id = ? AND r.present = 1
      ORDER BY a.starts_at, a.id`,
    )
    .all(studentId) as AttendedActivity[];
}

export function registerStudent(
  db: Db,
  activityId: number,
  name: string,
  enrollment: string,
): RegisterResult {
  const transaction = db.transaction((): RegisterResult => {
    const activity = db
      .prepare('SELECT id, seats FROM activities WHERE id = ?')
      .get(activityId) as { id: number; seats: number } | undefined;

    if (!activity) {
      return { status: 'atividade-inexistente' };
    }

    let student = findStudentByEnrollment(db, enrollment);

    if (student && student.name.toLowerCase() !== name.toLowerCase()) {
      return { status: 'matricula-conflito' };
    }

    if (student) {
      const duplicate = db
        .prepare('SELECT 1 FROM registrations WHERE student_id = ? AND activity_id = ?')
        .get(student.id, activityId);

      if (duplicate) {
        return { status: 'duplicada' };
      }
    }

    const { total } = db
      .prepare('SELECT COUNT(*) AS total FROM registrations WHERE activity_id = ?')
      .get(activityId) as { total: number };

    if (total >= activity.seats) {
      return { status: 'lotada' };
    }

    if (!student) {
      db.prepare('INSERT INTO students (name, enrollment) VALUES (?, ?)').run(name, enrollment);
      student = findStudentByEnrollment(db, enrollment);
    }

    if (!student) {
      throw new Error('Não foi possível cadastrar o aluno.');
    }

    db.prepare('INSERT INTO registrations (student_id, activity_id) VALUES (?, ?)').run(
      student.id,
      activityId,
    );

    return { status: 'ok', student };
  });

  return transaction();
}

export function listRegistrationsByActivity(db: Db, activityId: number): ActivityRegistration[] {
  return db
    .prepare(
      `SELECT
        r.id,
        r.student_id,
        r.present,
        s.name AS student_name,
        s.enrollment
      FROM registrations r
      JOIN students s ON s.id = r.student_id
      WHERE r.activity_id = ?
      ORDER BY s.name COLLATE NOCASE, s.id`,
    )
    .all(activityId) as ActivityRegistration[];
}

export function listRegistrationsByEnrollment(
  db: Db,
  enrollment: string,
): StudentRegistration[] {
  return db
    .prepare(
      `SELECT
        r.id,
        r.present,
        a.id AS activity_id,
        a.title,
        a.starts_at,
        a.workload_minutes
      FROM registrations r
      JOIN students s ON s.id = r.student_id
      JOIN activities a ON a.id = r.activity_id
      WHERE s.enrollment = ?
      ORDER BY a.starts_at, a.id`,
    )
    .all(enrollment) as StudentRegistration[];
}

export function setPresence(
  db: Db,
  activityId: number,
  presentRegistrationIds: number[],
): void {
  const reset = db.prepare('UPDATE registrations SET present = 0 WHERE activity_id = ?');
  const mark = db.prepare(
    'UPDATE registrations SET present = 1 WHERE id = ? AND activity_id = ?',
  );

  const transaction = db.transaction(() => {
    reset.run(activityId);

    for (const registrationId of presentRegistrationIds) {
      mark.run(registrationId, activityId);
    }
  });

  transaction();
}
