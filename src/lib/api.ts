import { NextResponse } from 'next/server';
import { ZodError, type ZodSchema } from 'zod';
import { Prisma } from '@prisma/client';
import { getCurrentUser, type CurrentUser } from './auth';
import { can, type Permission } from './rbac';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export const badRequest = (msg: string, details?: unknown) => new ApiError(400, msg, details);
export const unauthorized = (msg = 'No autenticado') => new ApiError(401, msg);
export const forbidden = (msg = 'No tenés permisos para esta acción') => new ApiError(403, msg);
export const notFound = (msg = 'No encontrado') => new ApiError(404, msg);
export const conflict = (msg: string) => new ApiError(409, msg);

/** Exige sesión válida y, opcionalmente, un permiso concreto. */
export async function requireUser(permission?: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw unauthorized();
  if (permission && !can(user.role, permission)) throw forbidden();
  return user;
}

/** Envuelve un handler y traduce cualquier error a una respuesta JSON coherente. */
export function handler<T>(fn: () => Promise<T>) {
  return fn().then(
    (data) => NextResponse.json(data ?? { ok: true }),
    (error) => toErrorResponse(error),
  );
}

export function toErrorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: error.message, details: error.details ?? undefined },
      { status: error.status },
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: 'Datos inválidos', details: error.flatten().fieldErrors },
      { status: 422 },
    );
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const target = (error.meta?.target as string[] | undefined)?.join(', ') ?? 'campo';
      return NextResponse.json({ error: `Ya existe un registro con ese ${target}` }, { status: 409 });
    }
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Registro no encontrado' }, { status: 404 });
    }
    if (error.code === 'P2003') {
      return NextResponse.json(
        { error: 'No se puede completar: el registro está referenciado por otros datos' },
        { status: 409 },
      );
    }
  }
  console.error('[api] error no controlado:', error);
  return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
}

/** Parsea y valida el body JSON de la request. */
export async function parseBody<S extends ZodSchema>(req: Request, schema: S): Promise<ReturnType<S['parse']>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw badRequest('El cuerpo de la petición no es JSON válido');
  }
  return schema.parse(raw);
}

export function parseQuery<S extends ZodSchema>(req: Request, schema: S): ReturnType<S['parse']> {
  const url = new URL(req.url);
  const obj: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    obj[key] = value;
  });
  return schema.parse(obj);
}
