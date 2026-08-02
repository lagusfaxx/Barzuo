import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

/**
 * Primera barrera: bloquea el acceso a las áreas internas antes de renderizar.
 * Es una comprobación de firma y rol; la autorización definitiva (usuario
 * activo, sesión no revocada, permisos finos) la hace cada route handler /
 * layout contra la base de datos.
 */

const SESSION_COOKIE = 'barzuo_session';

type Role = 'ADMIN' | 'EDITOR';

const RULES: { prefix: string; roles: Role[] }[] = [
  { prefix: '/admin', roles: ['ADMIN', 'EDITOR'] },
];

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  const rule = RULES.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
  if (!rule) return NextResponse.next();

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const loginUrl = new URL('/login', req.url);
  loginUrl.searchParams.set('next', `${pathname}${search}`);

  if (!token) return NextResponse.redirect(loginUrl);

  const secretValue = process.env.AUTH_SECRET;
  if (!secretValue || secretValue.length < 32) {
    console.error('[middleware] AUTH_SECRET ausente o inválido');
    return NextResponse.redirect(loginUrl);
  }

  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secretValue), {
      issuer: 'barzuo',
    });
    const role = payload.role as Role;
    if (!role) return NextResponse.redirect(loginUrl);

    if (!rule.roles.includes(role)) return NextResponse.redirect(loginUrl);
    return NextResponse.next();
  } catch {
    const res = NextResponse.redirect(loginUrl);
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }
}

export const config = {
  matcher: ['/admin/:path*'],
};
