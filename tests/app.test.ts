import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('GET /', () => {
  it('responde com o texto de verificação', async () => {
    const response = await request(createApp()).get('/');

    expect(response.status).toBe(200);
    expect(response.text).toBe('Sistema da semana acadêmica');
  });
});
