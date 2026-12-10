import { Router, type Response } from 'express';
import type { ActivityWithCounts, Db } from '../db';
import {
  countRegistrations,
  createActivity,
  deleteActivity,
  getActivity,
  listActivities,
  listRegistrationsByActivity,
  setPresence,
  updateActivity,
} from '../db';
import { parseActivityInput, parseId, type ActivityFormValues } from '../validation';

export function createCoordinationRouter(db: Db): Router {
  const router = Router();

  router.get('/', (request, response) => {
    response.render('coordination/dashboard', {
      title: 'Coordenação',
      active: 'coordination',
      activities: listActivities(db),
      deleted: request.query.excluida === '1',
    });
  });

  router.get('/atividades/nova', (_request, response) => {
    renderActivityForm(response, 200, 'create', null, {
      title: '',
      starts_at: '',
      workload_minutes: '',
      seats: '',
    }, []);
  });

  router.post('/atividades', (request, response) => {
    const parsed = parseActivityInput(
      (request.body ?? {}) as Record<string, unknown>,
    );

    if (!parsed.ok) {
      renderActivityForm(response, 400, 'create', null, parsed.values, parsed.errors);
      return;
    }

    const activityId = createActivity(db, parsed.value);
    response.redirect(`/coordenacao/atividades/${activityId}`);
  });

  router.get('/atividades/:id', (request, response) => {
    const activity = loadActivity(db, request.params.id, response);

    if (!activity) {
      return;
    }

    response.render('coordination/activity-detail', {
      title: activity.title,
      active: 'coordination',
      activity,
      registrations: listRegistrationsByActivity(db, activity.id),
      notice: request.query.presencas === 'salvas' ? 'Presenças salvas.' : null,
      error: null,
    });
  });

  router.get('/atividades/:id/editar', (request, response) => {
    const activity = loadActivity(db, request.params.id, response);

    if (!activity) {
      return;
    }

    renderActivityForm(
      response,
      200,
      'edit',
      activity.id,
      {
        title: activity.title,
        starts_at: activity.starts_at,
        workload_minutes: String(activity.workload_minutes),
        seats: String(activity.seats),
      },
      [],
    );
  });

  router.post('/atividades/:id', (request, response) => {
    const activity = loadActivity(db, request.params.id, response);

    if (!activity) {
      return;
    }

    const parsed = parseActivityInput(
      (request.body ?? {}) as Record<string, unknown>,
    );

    if (!parsed.ok) {
      renderActivityForm(
        response,
        400,
        'edit',
        activity.id,
        parsed.values,
        parsed.errors,
      );
      return;
    }

    const registeredCount = countRegistrations(db, activity.id);

    if (parsed.value.seats < registeredCount) {
      renderActivityForm(
        response,
        409,
        'edit',
        activity.id,
        parsed.values,
        [`Já há ${registeredCount} inscritos nesta atividade. As vagas não podem ser menores que isso.`],
      );
      return;
    }

    updateActivity(db, activity.id, parsed.value);
    response.redirect(`/coordenacao/atividades/${activity.id}`);
  });

  router.post('/atividades/:id/presencas', (request, response) => {
    const activity = loadActivity(db, request.params.id, response);

    if (!activity) {
      return;
    }

    const raw = ((request.body ?? {}) as Record<string, unknown>).presentes;
    const values = Array.isArray(raw) ? raw : raw === undefined ? [] : [raw];
    const registrationIds = values
      .map((value) => Number(value))
      .filter((value) => Number.isInteger(value) && value > 0);

    setPresence(db, activity.id, registrationIds);
    response.redirect(`/coordenacao/atividades/${activity.id}?presencas=salvas`);
  });

  router.post('/atividades/:id/excluir', (request, response) => {
    const activity = loadActivity(db, request.params.id, response);

    if (!activity) {
      return;
    }

    if (countRegistrations(db, activity.id) > 0) {
      response.status(409).render('coordination/activity-detail', {
        title: activity.title,
        active: 'coordination',
        activity,
        registrations: listRegistrationsByActivity(db, activity.id),
        notice: null,
        error: 'Não é possível excluir uma atividade com inscrições.',
      });
      return;
    }

    deleteActivity(db, activity.id);
    response.redirect('/coordenacao?excluida=1');
  });

  return router;
}

function loadActivity(
  db: Db,
  idParam: string,
  response: Response,
): ActivityWithCounts | undefined {
  const activityId = parseId(idParam);
  const activity = activityId ? getActivity(db, activityId) : undefined;

  if (!activity) {
    response.status(404).render('error', {
      title: 'Atividade não encontrada',
      active: 'coordination',
      message: 'A atividade informada não existe ou foi removida.',
    });
  }

  return activity;
}

function renderActivityForm(
  response: Response,
  status: number,
  mode: 'create' | 'edit',
  activityId: number | null,
  values: ActivityFormValues,
  errors: string[],
): void {
  response.status(status).render('coordination/activity-form', {
    title: mode === 'create' ? 'Nova atividade' : 'Editar atividade',
    active: 'coordination',
    mode,
    action:
      mode === 'create'
        ? '/coordenacao/atividades'
        : `/coordenacao/atividades/${activityId}`,
    activityId,
    values,
    errors,
  });
}
