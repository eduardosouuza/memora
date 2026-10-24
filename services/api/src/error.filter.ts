import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { ApiError } from '@memora/contracts';
import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';

/** Formato {code,message,requestId,details?}. Logs registram só rota/status, sem conteúdo. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly log = new Logger('Error');
  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const req = host.switchToHttp().getRequest<Request>();
    const requestId = (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
    let status = 500;
    let body: ApiError = { code: 'internal_error', message: 'Erro interno', requestId };
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const r = exception.getResponse();
      const obj = typeof r === 'object' && r !== null ? (r as Record<string, unknown>) : {};
      body = {
        code: (obj.code as string) ?? (typeof obj.message === 'string' ? obj.message : 'http_error'),
        message: exception.message,
        requestId,
        ...(obj.details ? { details: obj.details } : {}),
      };
    } else {
      this.log.error(`unhandled ${req.method} ${req.route?.path ?? 'unknown'} name=${(exception as Error)?.name}`);
    }
    res.status(status).json(body);
  }
}
