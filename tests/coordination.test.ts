import type { Express } from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import {
  createActivity,
  getActivity,
  listActivities,
  listRegistrationsByActivity,
  registerStudent,
  setPresence,
  type Db,
} from '../src/db';
import { createTestDatabase } from './helpers';

const password = 'segredo-de-teste';
const authHeader = `Basic ${Buffer.from(`coordenacao:${password}`).toString('base64')}`;

let db: Db;
let app: Express;

beforeEach(() => {
  process.env.COORDINATION_PASSWORD = password;
  db = createTestDatabase();
  app = createApp(db);
});

afterEach(() => {
  db.close();
});

function seedActivity(seats = 10): number {
  return createActivity(db, {
    title: 'Oficina de testes',
    starts_at: '2026-12-11T14:00',
    workload_minutes: 120,
    seats,
  });
}

function activityForm(overrides: Record<string, string> = {}) {
  return {
    title: 'Nova atividade',
    starts_at: '2026-12-12T09:00',
    workload_minutes: '90',
    seats: '20',
    ...overrides,
  };
}

describe('proteção da coordenação', () => {
  it('exige senha para acessar', async () => {
    const response = await request(app).get('/coordenacao');

    expect(response.status).toBe(401);
    expect(response.headers['www-authenticate']).toContain('Basic');
  });

  it('rejeita senha errada', async () => {
    const wrong = `Basic ${Buffer.from('coordenacao:errada').toString('base64')}`;
    const response = await request(app)
      .get('/coordenacao')
      .set('Authorization', wrong);

    expect(response.status).toBe(401);
  });

  it('libera com a senha correta', async () => {
    const response = await request(app)
      .get('/coordenacao')
      .set('Authorization', authHeader);

    expect(response.status).toBe(200);
    expect(response.text).toContain('Coordenação');
  });

  it('responde 503 quando a senha não está configurada', async () => {
    delete process.env.COORDINATION_PASSWORD;

    const response = await request(app).get('/coordenacao');

    expect(response.status).toBe(503);
    expect(response.text).toContain('Coordenação não configurada');

    process.env.COORDINATION_PASSWORD = password;
  });

  it('não cria atividade sem autorização', async () => {
    const response = await request(app).post('/coordenacao/atividades').type('form').send(activityForm());

    expect(response.status).toBe(401);
    expect(listActivities(db)).toHaveLength(0);
  });
});

describe('cadastro e edição de atividades', () => {
  it('cadastra uma atividade válida', async () => {
    const response = await request(app)
      .post('/coordenacao/atividades')
      .set('Authorization', authHeader)
      .type('form')
      .send(activityForm());

    expect(response.status).toBe(302);
    expect(listActivities(db)).toHaveLength(1);
    expect(listActivities(db)[0]?.title).toBe('Nova atividade');
  });

  it('rejeita atividade com dados inválidos', async () => {
    const response = await request(app)
      .post('/coordenacao/atividades')
      .set('Authorization', authHeader)
      .type('form')
      .send(activityForm({ title: 'Oi', starts_at: '2026-02-30T10:00', seats: '0' }));

    expect(response.status).toBe(400);
    expect(response.text).toContain('entre 3 e 120 caracteres');
    expect(response.text).toContain('data e hora');
    expect(response.text).toContain('número de vagas');
    expect(listActivities(db)).toHaveLength(0);
  });

  it('edita uma atividade existente', async () => {
    const activityId = seedActivity();

    const response = await request(app)
      .post(`/coordenacao/atividades/${activityId}`)
      .set('Authorization', authHeader)
      .type('form')
      .send(activityForm({ title: 'Oficina revisada', seats: '15' }));

    expect(response.status).toBe(302);
    expect(getActivity(db, activityId)?.title).toBe('Oficina revisada');
    expect(getActivity(db, activityId)?.seats).toBe(15);
  });

  it('não deixa reduzir as vagas abaixo dos inscritos', async () => {
    const activityId = seedActivity(5);
    registerStudent(db, activityId, 'Aluno Um', '2024001');
    registerStudent(db, activityId, 'Aluno Dois', '2024002');

    const response = await request(app)
      .post(`/coordenacao/atividades/${activityId}`)
      .set('Authorization', authHeader)
      .type('form')
      .send(activityForm({ seats: '1' }));

    expect(response.status).toBe(409);
    expect(response.text).toContain('Já há 2 inscritos');
    expect(getActivity(db, activityId)?.seats).toBe(5);
  });

  it('exclui atividade sem inscrições', async () => {
    const activityId = seedActivity();

    const response = await request(app)
      .post(`/coordenacao/atividades/${activityId}/excluir`)
      .set('Authorization', authHeader);

    expect(response.status).toBe(302);
    expect(getActivity(db, activityId)).toBeUndefined();
  });

  it('não exclui atividade com inscrições', async () => {
    const activityId = seedActivity();
    registerStudent(db, activityId, 'Aluno Fictício', '2024001');

    const response = await request(app)
      .post(`/coordenacao/atividades/${activityId}/excluir`)
      .set('Authorization', authHeader);

    expect(response.status).toBe(409);
    expect(response.text).toContain('Não é possível excluir');
    expect(getActivity(db, activityId)).toBeDefined();
  });
});

describe('presença', () => {
  it('grava presença apenas para inscrições da atividade', async () => {
    const activityId = seedActivity();
    const otherActivityId = seedActivity();

    registerStudent(db, activityId, 'Aluno Um', '2024001');
    registerStudent(db, activityId, 'Aluno Dois', '2024002');
    registerStudent(db, otherActivityId, 'Aluno Três', '2024003');

    const [firstRegistration] = listRegistrationsByActivity(db, activityId);
    const [foreignRegistration] = listRegistrationsByActivity(db, otherActivityId);

    const response = await request(app)
      .post(`/coordenacao/atividades/${activityId}/presencas`)
      .set('Authorization', authHeader)
      .type('form')
      .send({
        presentes: [String(firstRegistration?.id), String(foreignRegistration?.id)],
      });

    expect(response.status).toBe(302);

    const registrations = listRegistrationsByActivity(db, activityId);
    const present = registrations.filter((registration) => registration.present === 1);

    expect(present).toHaveLength(1);
    expect(present[0]?.id).toBe(firstRegistration?.id);

    const foreign = listRegistrationsByActivity(db, otherActivityId);
    expect(foreign[0]?.present).toBe(0);
  });

  it('permite desmarcar presença enviando a lista vazia', async () => {
    const activityId = seedActivity();
    registerStudent(db, activityId, 'Aluno Um', '2024001');

    const [registration] = listRegistrationsByActivity(db, activityId);

    await request(app)
      .post(`/coordenacao/atividades/${activityId}/presencas`)
      .set('Authorization', authHeader)
      .type('form')
      .send({ presentes: [String(registration?.id)] });

    expect(listRegistrationsByActivity(db, activityId)[0]?.present).toBe(1);

    await request(app)
      .post(`/coordenacao/atividades/${activityId}/presencas`)
      .set('Authorization', authHeader)
      .type('form')
      .send({});

    expect(listRegistrationsByActivity(db, activityId)[0]?.present).toBe(0);
  });

  it('mostra o link do certificado apenas para quem tem presença', async () => {
    const activityId = seedActivity();
    registerStudent(db, activityId, 'Aluno Um', '2024001');
    registerStudent(db, activityId, 'Aluno Dois', '2024002');

    const [first, second] = listRegistrationsByActivity(db, activityId);

    if (!first || !second) {
      throw new Error('Inscrições de teste não encontradas.');
    }

    setPresence(db, activityId, [first.id]);

    const response = await request(app)
      .get(`/coordenacao/atividades/${activityId}`)
      .set('Authorization', authHeader);

    expect(response.status).toBe(200);
    expect(response.text).toContain(
      `/certificados/${first.student_id}/certificado.pdf`,
    );
    expect(response.text).not.toContain(
      `/certificados/${second.student_id}/certificado.pdf`,
    );
  });
});
