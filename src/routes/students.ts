import { Router, type Response } from 'express';
import type { Db } from '../db';
import {
  findStudentByEnrollment,
  getActivity,
  listActivities,
  listRegistrationsByEnrollment,
  registerStudent,
} from '../db';
import { parseId, parseRegistrationInput } from '../validation';

export function createStudentsRouter(db: Db): Router {
  const router = Router();

  router.get('/atividades', (_request, response) => {
    response.render('activities', {
      title: 'Atividades',
      active: 'activities',
      activities: listActivities(db),
    });
  });

  router.get('/atividades/:id/inscricao', (request, response) => {
    const activityId = parseId(request.params.id);
    const activity = activityId ? getActivity(db, activityId) : undefined;

    if (!activity) {
      renderActivityNotFound(response);
      return;
    }

    response.render('registration-form', {
      title: `Inscrição em ${activity.title}`,
      active: 'activities',
      activity,
      form: { name: '', enrollment: '' },
      error: null,
    });
  });

  router.post('/atividades/:id/inscricao', (request, response) => {
    const activityId = parseId(request.params.id);
    const activity = activityId ? getActivity(db, activityId) : undefined;

    if (!activity) {
      renderActivityNotFound(response);
      return;
    }

    const parsed = parseRegistrationInput(
      (request.body ?? {}) as Record<string, unknown>,
    );

    if (!parsed.ok) {
      response.status(400).render('registration-form', {
        title: `Inscrição em ${activity.title}`,
        active: 'activities',
        activity,
        form: parsed.values,
        error: parsed.errors.join(' '),
      });
      return;
    }

    const result = registerStudent(
      db,
      activity.id,
      parsed.value.name,
      parsed.value.enrollment,
    );

    if (result.status === 'ok') {
      response.redirect(
        `/minhas-inscricoes?matricula=${encodeURIComponent(result.student.enrollment)}&inscrito=1`,
      );
      return;
    }

    const message =
      result.status === 'lotada'
        ? 'Atividade lotada. Escolha outra atividade.'
        : result.status === 'duplicada'
          ? 'Você já está inscrito nesta atividade. Confira em "Minhas inscrições".'
          : result.status === 'matricula-conflito'
            ? 'Esta matrícula já está cadastrada com outro nome. Confira a matrícula ou procure a coordenação.'
            : 'Atividade não encontrada.';

    response.status(result.status === 'atividade-inexistente' ? 404 : 409).render(
      'registration-form',
      {
        title: `Inscrição em ${activity.title}`,
        active: 'activities',
        activity,
        form: parsed.values,
        error: message,
      },
    );
  });

  router.get('/minhas-inscricoes', (request, response) => {
    const enrollment =
      typeof request.query.matricula === 'string' ? request.query.matricula.trim() : '';
    const justRegistered = request.query.inscrito === '1';
    const student = enrollment ? findStudentByEnrollment(db, enrollment) : undefined;
    const registrations = student
      ? listRegistrationsByEnrollment(db, student.enrollment)
      : [];

    response.render('my-registrations', {
      title: 'Minhas inscrições',
      active: 'my-registrations',
      enrollment,
      student,
      registrations,
      justRegistered,
      notFound: enrollment.length > 0 && !student,
    });
  });

  return router;
}

function renderActivityNotFound(response: Response): void {
  response.status(404).render('error', {
    title: 'Atividade não encontrada',
    active: 'activities',
    message: 'A atividade informada não existe ou foi removida.',
  });
}
