import 'server-only';
import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { ObjectId } from 'mongodb';
import { collection, plain } from './db';
function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32)
    throw Error('SESSION_SECRET must be at least 32 characters');
  return new TextEncoder().encode(secret);
}
export async function currentUser() {
  try {
    const token = (await cookies()).get('millboard_session')?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, key());
    const subject = String(payload.sub || '');
    const lookup =
      ObjectId.isValid(subject) &&
      String(new ObjectId(subject)) === subject.toLowerCase()
        ? { _id: new ObjectId(subject) }
        : { id: Number(subject) };
    const user = await (
      await collection('users')
    ).findOne(lookup, { projection: { password_hash: 0 } });
    return user?.status === 'active' && ['admin','moderator','dealer','mill','marketer'].includes(user.role) ? plain(user) : null;
  } catch {
    return null;
  }
}
export async function requireUser(roles) {
  const user = await currentUser();
  if (!user) throw Error('Please sign in again');
  if (roles && ![roles].flat().includes(user.role))
    throw Error('Not authorized');
  return user;
}
export async function setSession(user) {
  const token = await new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user._id || user.id))
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(key());
  (await cookies()).set('millboard_session', token, {
    httpOnly: true,
    secure:
      process.env.COOKIE_SECURE === 'true' ||
      (process.env.COOKIE_SECURE !== 'false' &&
        process.env.NODE_ENV === 'production'),
    sameSite: 'lax',
    path: '/',
    maxAge: 604800,
  });
}
export async function clearSession() {
  (await cookies()).delete('millboard_session');
}
