import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { usersTable } from "../../db/schema/index.js";
import { comparePassword, hashPassword } from "../../utils/hash.js";

export const registerUser = async (
  username: string,
  name: string,
  email: string,
  password: string
) => {
  const passwordHash: string = await hashPassword(password);

  const [user] = await db
    .insert(usersTable)
    .values({ username, name, email, passwordHash })
    .returning();

  return user;
};

export const authenticateUser = async (email: string, password: string) => {
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.email, email),
  });

  if (!user || !user.isActive) {
    return null;
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) return null;

  return user;
};

export const getUserById = async (userId: number) => {
  return db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
    columns: {
      passwordHash: false, // never expose
    },
  });
};
