import bcrypt from "bcrypt";
import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { signToken } from "../../utils/jwt";
import type { UserRole } from "../../utils/jwt";
import type { LoginBody, SignupBody } from "./auth.validation";

const SALT_ROUNDS = 10;
const UNIQUE_VIOLATION_CODE = "23505";

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

interface UserWithPassword {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginResult {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: UserRole;
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === UNIQUE_VIOLATION_CODE
  );
}

export async function signup(input: SignupBody): Promise<PublicUser> {
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const role = input.role ?? "attendee";

  try {
    const result = await pool.query<PublicUser>(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [input.name, input.email, passwordHash, role],
    );

    return result.rows[0];
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, "Email already registered");
    }
    throw error;
  }
}

export async function login(input: LoginBody): Promise<LoginResult> {
  const result = await pool.query<UserWithPassword>(
    `SELECT id, name, email, password, role
     FROM users
     WHERE email = $1`,
    [input.email],
  );

  const user = result.rows[0];

  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const passwordMatches = await bcrypt.compare(input.password, user.password);

  if (!passwordMatches) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = signToken({ id: user.id, role: user.role });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}