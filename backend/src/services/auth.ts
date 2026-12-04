import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
  createdAt: string;
}

const USERS_FILE = path.join(__dirname, '../../data/users.json');
const JWT_SECRET = process.env.JWT_SECRET || 'voltly-dev-secret-change-in-production';
const JWT_EXPIRES = '30d';

function ensureDataDir() {
  const dir = path.dirname(USERS_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, '[]');
}

function readUsers(): User[] {
  ensureDataDir();
  return JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8')) as User[];
}

function writeUsers(users: User[]) {
  ensureDataDir();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

export async function signupUser(
  name: string,
  email: string,
  password: string,
  phone?: string
): Promise<{ user: Omit<User, 'passwordHash'>; token: string }> {
  const users = readUsers();
  const normalizedEmail = email.toLowerCase().trim();

  if (users.some((u) => u.email === normalizedEmail)) {
    throw new Error('Email already registered');
  }

  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user: User = {
    id: `user_${Date.now()}`,
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    phone: phone?.trim(),
    createdAt: new Date().toISOString(),
  };

  users.push(user);
  writeUsers(users);

  const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES,
  });

  const { passwordHash: _, ...safeUser } = user;
  return { user: safeUser, token };
}

export async function loginUser(
  email: string,
  password: string
): Promise<{ user: Omit<User, 'passwordHash'>; token: string }> {
  const users = readUsers();
  const normalizedEmail = email.toLowerCase().trim();
  const user = users.find((u) => u.email === normalizedEmail);

  if (!user) throw new Error('Invalid email or password');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new Error('Invalid email or password');

  const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES,
  });

  const { passwordHash: _, ...safeUser } = user;
  return { user: safeUser, token };
}

export function verifyToken(token: string): { userId: string; email: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: string; email: string };
  } catch {
    return null;
  }
}

export function getUserById(id: string): Omit<User, 'passwordHash'> | null {
  const users = readUsers();
  const user = users.find((u) => u.id === id);
  if (!user) return null;
  const { passwordHash: _, ...safeUser } = user;
  return safeUser;
}
