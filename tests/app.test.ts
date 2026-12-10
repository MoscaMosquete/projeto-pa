import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createActivity, registerStudent, type Db } from '../src/db';
import { createTestDatabase } from './helpers';

let db: Db;

beforeEach(() => {
  db = createTestDatabase();
});

afterEach(() => {
  db.close();
});

describe('GET /', () => {
  it('responde com o texto de verificação', async () => {
    const response = await request(createApp(db)).get('/');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/atividades');
  });
});

describe('GET /atividades', () => {
  it('mostra o estado vazio quando não há atividades', async () => {
    const response = await request(createApp(db)).get('/atividades');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Nenhuma atividade cadastrada ainda.');
  });

  it('mostra as atividades cadastradas', async () => {
    const activityId = createActivity(db, {
      title: 'Palestra de abertura',
      starts_at: '2026-12-10T19:00',
      workload_minutes: 60,
      seats: 10,
    });
    registerStudent(db, activityId, 'Aluno Fictício', '2024001');

    const response = await request(createApp(db)).get('/atividades');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Palestra de abertura');
    expect(response.text).toContain('10/12/2026 19:00');
    expect(response.text).toContain('1h');
  });
});
