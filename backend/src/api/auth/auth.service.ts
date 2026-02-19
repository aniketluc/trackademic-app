import { and, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { emailVerificationTokensTable } from "../../db/schema/email-verification.js";
import { usersTable } from "../../db/schema/users.js";
import { followsTable } from "../../db/schema/follows.js";
import { generateEmailVerificationToken } from "../../utils/email-token.js";
import { sendVerificationEmail } from "../../utils/email.js";
import { comparePassword, hashPassword } from "../../utils/hash.js";
import { signUrl } from "../../utils/s3.js";

export const registerUser = async (
  username: string,
  name: string,
  email: string,
  password: string
) => {
  // Check for existing user first to provide cleaner errors
  const existingUser = await db.query.usersTable.findFirst({
    where: (users, { or, eq }) => or(eq(users.username, username), eq(users.email, email))
  });

  if (existingUser) {
    if (existingUser.username === username) {
      const err = new Error("Username already exists");
      (err as any).code = "23505";
      (err as any).detail = "Key (username) already exists";
      throw err;
    }
    if (existingUser.email === email) {
      const err = new Error("Email already exists");
      (err as any).code = "23505";
      (err as any).detail = "Key (email) already exists";
      throw err;
    }
  }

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

  try {
    await sendVerificationEmail(user.email, token);
  } catch (emailError) {
    console.error("Failed to send verification email:", emailError);
    // We don't want to fail registration if email fails, 
    // but in a real app we might want to inform the user or queue it.
  }

  return user;
};

export const authenticateUser = async (email: string, password: string) => {
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.email, email),
  });

  if (!user) {
    return { error: "INVALID_CREDENTIALS" };
  }

  if (user.isDeleted) {
    return { error: "ACCOUNT_DELETED" };
  }

  if (!user.isActive) {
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

export const getUserById = async (userId: string) => {
  const [user] = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      email: usersTable.email,
      role: usersTable.role,
      headline: usersTable.headline,
      bio: usersTable.bio,
      department: usersTable.department,
      image: usersTable.image,
      isEmailVerified: usersTable.isEmailVerified,
      isActive: usersTable.isActive,
      isDeleted: usersTable.isDeleted,
      location: usersTable.location,
      createdAt: usersTable.createdAt,
      updatedAt: usersTable.updatedAt,
      connections: sql<number>`(SELECT COUNT(*) FROM ${followsTable} f WHERE (f.follower_id = ${userId} OR f.following_id = ${userId}) AND f.status = 'accepted')`,
    })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (user && user.image) {
    user.image = await signUrl(user.image);
  }

  return user;
};

export const resendVerificationEmail = async (email: string) => {
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.email, email),
  });

  if (!user) return;

  if (user.isEmailVerified) return;

  // We do NOT delete old tokens here anymore. 
  // This allows the user to click on the link in a previous email if they requested multiple times.
  // Expired tokens can be cleaned up by a periodic job.

  const { token, tokenHash } = generateEmailVerificationToken();

  await db.insert(emailVerificationTokensTable).values({
    userId: user.id,
    tokenHash,
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
  });

  try {
    await sendVerificationEmail(user.email, token);
  } catch (emailError) {
    console.error("Failed to resend verification email:", emailError);
    // Re-throw the error so the controller can handle it appropriately
    throw emailError;
  }
};
