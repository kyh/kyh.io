import { eq } from "drizzle-orm";

import { db } from "../src/db/drizzle-client.ts";
import { user } from "../src/db/drizzle-schema.ts";
import { auth } from "../src/lib/auth.ts";

const [email, password, name = "Admin"] = process.argv.slice(2);

if (!email) {
  console.log("Usage: node scripts/create-admin.ts <email> [password] [name]");
  console.log("An account that already exists becomes an admin and keeps its password.");
  process.exit(1);
}

const main = async () => {
  try {
    const where = { email: email.toLowerCase() };
    const existing = await db.query.user.findFirst({ where });

    if (!existing) {
      if (!password) {
        console.log("No account has that email. Pass a password to create one:", email);
        process.exit(1);
      }

      await auth.api.signUpEmail({ body: { email, name, password } });
    }

    await db.update(user).set({ isAdmin: true }).where(eq(user.email, where.email));
    console.log(existing ? "Existing account is now an admin:" : "Admin user created:", email);
  } catch (error) {
    console.error("Failed to create admin user:", error);
    process.exit(1);
  }
};

void main();
