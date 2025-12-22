import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { emailVerificationTokensTable } from "../../db/schema/email-verification.js";
import { usersTable } from "../../db/schema/index.js";
import { generateEmailVerificationToken } from "../../utils/email-token.js";
import { sendVerificationEmail } from "../../utils/email.js";
import { comparePassword, hashPassword } from "../../utils/hash.js";

export const registerUser = async (
  username: string,
  name: string,
  email: string,
  password: string
) => {
  const passwordHash = await hashPassword(password);

  const [user] = await db
    .insert(usersTable)
    .values({
      username,
      name,
      email,
      passwordHash,
      isEmailVerified: false,
    })
    .returning();

  if (!user) throw new Error("User creation failed");

  const { token, tokenHash } = generateEmailVerificationToken();

  await db.insert(emailVerificationTokensTable).values({
    userId: user.id,
    tokenHash,
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24), // 24h
  });

  await sendVerificationEmail(user.email, token);

  return user;
};

export const authenticateUser = async (email: string, password: string) => {
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.email, email),
  });

  if (!user || !user.isActive) {
    return { error: "INVALID_CREDENTIALS" };
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    return { error: "INVALID_CREDENTIALS" };
  }

  if (!user.isEmailVerified) {
    return { error: "EMAIL_NOT_VERIFIED", user };
  }

  return { user };
};

export const getUserById = async (userId: number) => {
  return db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
    columns: {
      passwordHash: false, // never expose
    },
  });
};

export const resendVerificationEmail = async (email: string) => {
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.email, email),
  });

  if (!user) return;

  if (user.isEmailVerified) return;

  // delete old tokens
  await db
    .delete(emailVerificationTokensTable)
    .where(eq(emailVerificationTokensTable.userId, user.id));

  const { token, tokenHash } = generateEmailVerificationToken();

  await db.insert(emailVerificationTokensTable).values({
    userId: user.id,
    tokenHash,
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
  });

  await sendVerificationEmail(user.email, token);
};
