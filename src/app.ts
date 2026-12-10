import express, {
  type ErrorRequestHandler,
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDatabase, type Db } from './db';
import { createCoordinationRouter } from './routes/coordination';
import { createStudentsRouter } from './routes/students';

const here = path.dirname(fileURLToPath(import.meta.url));
const viewsDirectory = path.join(here, 'views');
const publicDirectory = path.join(here, '..', 'public');
const coordinationUser = 'coordenacao';

export function createApp(db: Db = getDatabase()): Express {
  const app = express();

  app.set('view engine', 'ejs');
  app.set('views', viewsDirectory);
  app.locals.formatDateTime = formatDateTime;
  app.locals.formatWorkload = formatWorkload;

  app.use(express.urlencoded({ extended: false }));
  app.use(express.static(publicDirectory));

  app.get('/', (_request, response) => {
    response.redirect('/atividades');
  });

  app.use(createStudentsRouter(db));
  app.use('/coordenacao', coordinationAuth, createCoordinationRouter(db));

  app.use((_request, response) => {
    response.status(404).render('error', {
      title: 'Página não encontrada',
      active: '',
      message: 'A página que você procurou não existe.',
    });
  });

  const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    console.error(error);
    response.status(500).render('error', {
      title: 'Erro',
      active: '',
      message: 'Ocorreu um erro inesperado. Tente novamente.',
    });
  };

  app.use(errorHandler);

  return app;
}

function coordinationAuth(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const password = process.env.COORDINATION_PASSWORD;

  if (!password) {
    response
      .status(503)
      .type('text/plain')
      .send('Coordenação não configurada. Defina COORDINATION_PASSWORD no arquivo .env.');
    return;
  }

  const header = request.headers.authorization;

  if (header?.startsWith('Basic ')) {
    const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
    const separator = decoded.indexOf(':');
    const username = separator >= 0 ? decoded.slice(0, separator) : '';
    const providedPassword = separator >= 0 ? decoded.slice(separator + 1) : '';

    if (username === coordinationUser && providedPassword === password) {
      next();
      return;
    }
  }

  response.setHeader('WWW-Authenticate', 'Basic realm="Coordenacao", charset="UTF-8"');
  response.status(401).type('text/plain').send('Acesso restrito à coordenação.');
}

function formatDateTime(value: string): string {
  const [date = '', time = ''] = value.split('T');
  const [year = '', month = '', day = ''] = date.split('-');

  if (!year || !month || !day) {
    return value;
  }

  return `${day}/${month}/${year}${time ? ` ${time}` : ''}`;
}

function formatWorkload(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours > 0 && rest > 0) {
    return `${hours}h${String(rest).padStart(2, '0')}`;
  }

  if (hours > 0) {
    return `${hours}h`;
  }

  return `${rest}min`;
}
