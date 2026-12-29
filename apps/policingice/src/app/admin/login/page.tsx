"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Field, FieldError, FieldInput } from "#/components/field.tsx";
import { Form } from "#/components/form.tsx";
import { authClient } from "#/lib/auth-client.ts";
import { formString } from "#/lib/form-utils.ts";

const AdminLogin = () => {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-8 text-base font-normal">Admin Login</h1>

        <Form
          errors={errors}
          className="space-y-4"
          onSubmit={(e) => {
            void (async () => {
              e.preventDefault();
              setErrors({});
              setIsLoading(true);

              const formData = new FormData(e.currentTarget);
              const email = formString(formData, "email");
              const password = formString(formData, "password");

              try {
                const result = await authClient.signIn.email({ email, password });

                if (result.error) {
                  setErrors({ form: result.error.message ?? "Login failed" });
                } else {
                  router.push("/admin");
                }
              } catch {
                setErrors({ form: "Login failed" });
              }

              setIsLoading(false);
            })();
          }}
        >
          <Field name="email">
            <FieldInput type="email" placeholder="Email" required />
            <FieldError />
          </Field>

          <Field name="password">
            <FieldInput type="password" placeholder="Password" required />
            <FieldError />
          </Field>

          {errors.form && <p className="text-sm text-destructive">{errors.form}</p>}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full cursor-pointer py-2 text-sm text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "Signing in…" : "Sign in"}
          </button>
        </Form>
      </div>
    </div>
  );
};

export default AdminLogin;
