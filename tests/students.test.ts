import type { Express } from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import {
  createActivity,
  listRegistrationsByActivity,
  registerStudent,
  setPresence,
  type Db,
} from '../src/db';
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

function seedActivity(overrides: Partial<Parameters<typeof createActivity>[1]> = {}): number {
  return createActivity(db, {
    title: 'Palestra de abertura',
    starts_at: '2026-12-10T19:00',
    workload_minutes: 60,
    seats: 10,
    ...overrides,
  });
}

function enroll(activityId: number, name = 'Aluno Fictício', enrollment = '2024001') {
  return request(app)
    .post(`/atividades/${activityId}/inscricao`)
    .type('form')
    .send({ name, enrollment });
}

describe('páginas do aluno', () => {
  it('redireciona a raiz para a lista de atividades', async () => {
    const response = await request(app).get('/');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/atividades');
  });

  it('lista as atividades com as vagas preenchidas', async () => {
    const activityId = seedActivity();
    registerStudent(db, activityId, 'Aluno Fictício', '2024001');

    const response = await request(app).get('/atividades');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Palestra de abertura');
    expect(response.text).toContain('1 de 10 vagas preenchidas');
  });

  it('mostra Lotada quando não há vagas', async () => {
    const activityId = seedActivity({ seats: 1 });
    registerStudent(db, activityId, 'Aluno Fictício', '2024001');

    const response = await request(app).get('/atividades');

    expect(response.text).toContain('Lotada');
    expect(response.text).not.toContain('Inscrever-se');
  });

  it('inscreve o aluno e redireciona para as inscrições', async () => {
    const activityId = seedActivity();

    const response = await enroll(activityId);

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe(
      '/minhas-inscricoes?matricula=2024001&inscrito=1',
    );

    const registrations = listRegistrationsByActivity(db, activityId);
    expect(registrations).toHaveLength(1);
    expect(registrations[0]?.student_name).toBe('Aluno Fictício');
  });

  it('rejeita inscrição com dados inválidos', async () => {
    const activityId = seedActivity();

    const response = await enroll(activityId, 'A', '');

    expect(response.status).toBe(400);
    expect(response.text).toContain('O nome deve ter entre 2 e 120 caracteres.');
    expect(response.text).toContain('A matrícula deve ter entre 1 e 30 caracteres.');
  });

  it('rejeita inscrição duplicada na mesma atividade', async () => {
    const activityId = seedActivity();

    await enroll(activityId);
    const response = await enroll(activityId);

    expect(response.status).toBe(409);
    expect(response.text).toContain('Você já está inscrito nesta atividade.');
  });

  it('rejeita inscrição quando a atividade está lotada', async () => {
    const activityId = seedActivity({ seats: 1 });

    await enroll(activityId);
    const response = await enroll(activityId, 'Outro Aluno', '2024002');

    expect(response.status).toBe(409);
    expect(response.text).toContain('Atividade lotada.');
  });

  it('rejeita matrícula já cadastrada com outro nome', async () => {
    const activityId = seedActivity();

    await enroll(activityId, 'Aluno Fictício', '2024001');
    const response = await enroll(activityId, 'Outro Nome', '2024001');

    expect(response.status).toBe(409);
    expect(response.text).toContain('já está cadastrada com outro nome');
  });

  it('mostra as inscrições e a presença do aluno', async () => {
    const activityId = seedActivity();
    await enroll(activityId);

    const beforePresence = await request(app).get(
      '/minhas-inscricoes?matricula=2024001',
    );

    expect(beforePresence.status).toBe(200);
    expect(beforePresence.text).toContain('Palestra de abertura');
    expect(beforePresence.text).toContain('Aguardando presença');

    const registration = listRegistrationsByActivity(db, activityId)[0];
    setPresence(db, activityId, [registration?.id ?? 0]);

    const afterPresence = await request(app).get(
      '/minhas-inscricoes?matricula=2024001',
    );

    expect(afterPresence.text).toContain('Presente');
    expect(afterPresence.text).not.toContain('Aguardando presença');
  });

  it('avisa quando a matrícula consultada não existe', async () => {
    const response = await request(app).get('/minhas-inscricoes?matricula=9999999');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Nenhuma inscrição encontrada para essa matrícula.');
  });
});
