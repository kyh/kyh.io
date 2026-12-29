"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Field, FieldInput, FieldLabel, FieldTextarea } from "#/components/field.tsx";
import { Form } from "#/components/form.tsx";
import { toast } from "#/components/toast.tsx";
import { formString } from "#/lib/form-utils.ts";
import { isValidVideoUrl } from "#/lib/video-utils.ts";
import { bulkCreateIncidents } from "#/lib/admin-action.ts";

const AdminCreate = () => {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [urlsText, setUrlsText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [groupAsOne, setGroupAsOne] = useState(false);

  const urls = urlsText
    .split("\n")
    .map((u) => u.trim())
    .filter(Boolean);

  const validUrls = urls.filter((u) => isValidVideoUrl(u));
  const invalidUrls = urls.filter((u) => !isValidVideoUrl(u));
  const incidentCount = groupAsOne ? 1 : validUrls.length;

  return (
    <div>
      <h2 className="mb-4 text-sm font-medium">Bulk Create Incidents</h2>

      <Form
        ref={formRef}
        className="space-y-4"
        onSubmit={(e) => {
          void (async () => {
            e.preventDefault();

            if (validUrls.length === 0) {
              return;
            }

            const formData = new FormData(e.currentTarget);
            const location = formString(formData, "location").trim();
            const description = formString(formData, "description").trim();
            const incidentDate = formString(formData, "incidentDate");

            setIsSubmitting(true);

            try {
              const res = await bulkCreateIncidents({
                description: description || undefined,
                groupAsOne,
                incidentDate: incidentDate || undefined,
                location: location || undefined,
                urls: validUrls,
              });

              if (res.created > 0) {
                toast.success(`Created ${res.created} incident(s)`);
                setUrlsText("");
                formRef.current?.reset();
                router.refresh();
              }

              if (res.skipped > 0) {
                toast(`Skipped ${res.skipped} existing URL(s)`);
              }
            } catch {
              toast.error("Failed to create incidents");
            }

            setIsSubmitting(false);
          })();
        }}
      >
        <Field name="urls">
          <FieldLabel>Video URLs (one per line)</FieldLabel>
          <FieldTextarea
            rows={8}
            value={urlsText}
            onValueChange={(value) => {
              setUrlsText(value);
            }}
            placeholder="https://x.com/user/status/123&#10;https://youtube.com/watch?v=abc&#10;https://tiktok.com/@user/video/456"
          />
        </Field>

        {urls.length > 0 && (
          <div className="text-sm">
            <span className="text-green-600">{validUrls.length} valid</span>
            {invalidUrls.length > 0 && (
              <span className="ml-2 text-destructive">{invalidUrls.length} invalid</span>
            )}
          </div>
        )}

        <div className="flex gap-4">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="radio"
              name="grouping"
              checked={!groupAsOne}
              onChange={() => {
                setGroupAsOne(false);
              }}
            />
            1 incident per URL
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="radio"
              name="grouping"
              checked={groupAsOne}
              onChange={() => {
                setGroupAsOne(true);
              }}
            />
            Group as 1 incident
          </label>
        </div>

        <div className="flex gap-4">
          <Field name="location" className="flex-1">
            <FieldInput type="text" placeholder="Location (optional)" />
          </Field>
          <Field name="incidentDate">
            <FieldInput type="date" />
          </Field>
        </div>

        <Field name="description">
          <FieldInput type="text" placeholder="Description (optional)" />
        </Field>

        <button
          type="submit"
          disabled={isSubmitting || validUrls.length === 0}
          className="cursor-pointer text-sm text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting
            ? "Creating…"
            : `Create ${incidentCount} incident${incidentCount === 1 ? "" : "s"}`}
        </button>
      </Form>
    </div>
  );
};

export default AdminCreate;
