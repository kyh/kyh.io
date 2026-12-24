import { makeAdmin } from "../src/lib/make-admin.ts";

const [email, password, name = "Admin"] = process.argv.slice(2);

if (!email || !password) {
  console.log("Usage: node scripts/create-admin.ts <email> <password> [name]");
  console.log("An account that already exists gets this password and is signed out everywhere.");
  process.exit(1);
}

const main = async () => {
  try {
    const result = await makeAdmin({ email, name, password });
    console.log(
      result === "created" ? "Admin user created:" : "Existing account is now an admin:",
      email,
    );
  } catch (error) {
    console.error("Failed to create admin user:", error);
    process.exit(1);
  }
};

void main();
