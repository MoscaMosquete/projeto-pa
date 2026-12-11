import { Router, type Response } from 'express';
import type { Db } from '../db';
import { getStudentById, listAttendedActivities } from '../db';
import { buildCertificatePdf, totalWorkload } from '../pdf';
import { parseId } from '../validation';

export function createCertificatesRouter(db: Db): Router {
  const router = Router();

  router.get('/certificados/:id/certificado.pdf', async (request, response) => {
    const studentId = parseId(request.params.id);

    if (!studentId) {
      renderError(
        response,
        400,
        'Aluno inválido',
        'O identificador do aluno é inválido.',
      );
      return;
    }

    const student = getStudentById(db, studentId);

    if (!student) {
      renderError(
        response,
        404,
        'Aluno não encontrado',
        'Não existe aluno com esse identificador.',
      );
      return;
    }

    const activities = listAttendedActivities(db, student.id);

    if (activities.length === 0) {
      renderError(
        response,
        404,
        'Certificado indisponível',
        'Ainda não há presença registrada para este aluno.',
      );
      return;
    }

    const totalMinutes = totalWorkload(activities);

    const pdf = await buildCertificatePdf({
      student,
      activities,
      totalMinutes,
      issuedAt: new Date(),
    });

    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${certificateFileName(student.enrollment)}"`,
    );
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.send(pdf);
  });

  return router;
}

function renderError(
  response: Response,
  status: number,
  title: string,
  message: string,
): void {
  response.status(status).render('error', {
    title,
    active: '',
    message,
  });
}

function certificateFileName(enrollment: string): string {
  const safeEnrollment = enrollment
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `certificado-${safeEnrollment || 'aluno'}.pdf`;
}
