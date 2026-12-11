import type { Express } from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import {
  createActivity,
  getStudentById,
  listAttendedActivities,
  listRegistrationsByActivity,
  registerStudent,
  setPresence,
  type Db,
} from '../src/db';
import { buildCertificatePdf, totalWorkload } from '../src/pdf';
import { createTestDatabase } from './helpers';

let db: Db;
let app: Express;

beforeEach(() => {
  db = createTestDatabase();
  app = createApp(db);
});

afterEach(() => {
  db.close();
});

function seedActivity(
  title: string,
  startsAt: string,
  workloadMinutes: number,
): number {
  return createActivity(db, {
    title,
    starts_at: startsAt,
    workload_minutes: workloadMinutes,
    seats: 10,
  });
}

function register(activityId: number, enrollment = '2024001', name = 'Aluno Fictício'): number {
  const result = registerStudent(db, activityId, name, enrollment);

  if (result.status !== 'ok') {
    throw new Error(`Falha ao inscrever: ${result.status}`);
  }

  return result.student.id;
}

function markPresent(activityId: number, studentId: number): void {
  const registration = listRegistrationsByActivity(db, activityId).find(
    (item) => item.student_id === studentId,
  );

  if (!registration) {
    throw new Error('Inscrição não encontrada.');
  }

  setPresence(db, activityId, [registration.id]);
}

describe('dados do certificado', () => {
  it('lista somente atividades com presença, em ordem de data', async () => {
    const laterActivityId = seedActivity('Oficina', '2026-12-11T14:00', 90);
    const earlierActivityId = seedActivity('Palestra', '2026-12-10T19:00', 60);

    const studentId = register(laterActivityId);
    register(earlierActivityId);
    markPresent(earlierActivityId, studentId);

    const attended = listAttendedActivities(db, studentId);

    expect(attended.map((activity) => activity.title)).toEqual(['Palestra']);
    expect(totalWorkload(attended)).toBe(60);
  });

  it('soma a carga horária das atividades presentes', () => {
    const activities = [
      { id: 1, title: 'Palestra', starts_at: '2026-12-10T19:00', workload_minutes: 60 },
      { id: 2, title: 'Oficina', starts_at: '2026-12-11T14:00', workload_minutes: 90 },
    ];

    expect(totalWorkload(activities)).toBe(150);
  });

  it('gera um arquivo PDF válido', async () => {
    const activityId = seedActivity('Palestra', '2026-12-10T19:00', 60);
    const studentId = register(activityId);
    markPresent(activityId, studentId);

    const student = getStudentById(db, studentId);
    expect(student).toBeDefined();

    if (!student) {
      return;
    }

    const activities = listAttendedActivities(db, studentId);
    const pdf = await buildCertificatePdf({
      student,
      activities,
      totalMinutes: totalWorkload(activities),
      issuedAt: new Date('2026-12-10T12:00:00'),
    });

    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.length).toBeGreaterThan(1000);
  });

  it('quebra em mais de uma página com muitas atividades', async () => {
    const activityId = seedActivity('Palestra', '2026-12-10T19:00', 60);
    const studentId = register(activityId);
    markPresent(activityId, studentId);

    const student = getStudentById(db, studentId);

    if (!student) {
      throw new Error('Aluno de teste não encontrado.');
    }

    const activities = Array.from({ length: 40 }, (_item, index) => ({
      id: index + 1,
      title: `Atividade ${index + 1}`,
      starts_at: '2026-12-10T19:00',
      workload_minutes: 30,
    }));

    const pdf = await buildCertificatePdf({
      student,
      activities,
      totalMinutes: totalWorkload(activities),
      issuedAt: new Date('2026-12-10T12:00:00'),
    });

    const pageCount = (pdf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;

    expect(pageCount).toBeGreaterThan(1);
  });
});

describe('GET /certificados/:id/certificado.pdf', () => {
  it('entrega o PDF do aluno com presença', async () => {
    const activityId = seedActivity('Palestra', '2026-12-10T19:00', 60);
    const studentId = register(activityId);
    markPresent(activityId, studentId);

    const response = await request(app)
      .get(`/certificados/${studentId}/certificado.pdf`)
      .buffer(true);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/pdf');
    expect(response.headers['content-disposition']).toContain(
      'filename="certificado-2024001.pdf"',
    );
    expect(response.headers['cache-control']).toBe('no-store');
    expect(Buffer.isBuffer(response.body)).toBe(true);
    expect((response.body as Buffer).subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('sanitiza o nome do arquivo a partir da matrícula', async () => {
    const activityId = seedActivity('Palestra', '2026-12-10T19:00', 60);
    const studentId = register(activityId, '2024/001 Ação');
    markPresent(activityId, studentId);

    const response = await request(app)
      .get(`/certificados/${studentId}/certificado.pdf`)
      .buffer(true);

    expect(response.status).toBe(200);
    expect(response.headers['content-disposition']).toContain(
      'filename="certificado-2024-001-Acao.pdf"',
    );
  });

  it('responde 404 para aluno sem presença', async () => {
    const activityId = seedActivity('Palestra', '2026-12-10T19:00', 60);
    const studentId = register(activityId);

    const response = await request(app).get(
      `/certificados/${studentId}/certificado.pdf`,
    );

    expect(response.status).toBe(404);
    expect(response.text).toContain('Ainda não há presença');
  });

  it('responde 404 para aluno inexistente', async () => {
    const response = await request(app).get('/certificados/999/certificado.pdf');

    expect(response.status).toBe(404);
    expect(response.text).toContain('Não existe aluno');
  });

  it('responde 400 para identificador inválido', async () => {
    const response = await request(app).get('/certificados/abc/certificado.pdf');

    expect(response.status).toBe(400);
    expect(response.text).toContain('identificador do aluno é inválido');
  });
});

describe('botão na página do aluno', () => {
  it('só aparece depois que há presença', async () => {
    const activityId = seedActivity('Palestra', '2026-12-10T19:00', 60);
    const studentId = register(activityId);

    const beforePresence = await request(app).get(
      '/minhas-inscricoes?matricula=2024001',
    );

    expect(beforePresence.text).not.toContain('Baixar certificado');
    expect(beforePresence.text).toContain(
      'O certificado aparece aqui depois que a coordenação registrar sua presença.',
    );

    markPresent(activityId, studentId);

    const afterPresence = await request(app).get(
      '/minhas-inscricoes?matricula=2024001',
    );

    expect(afterPresence.text).toContain('Baixar certificado');
    expect(afterPresence.text).toContain(
      `/certificados/${studentId}/certificado.pdf`,
    );
  });
});
