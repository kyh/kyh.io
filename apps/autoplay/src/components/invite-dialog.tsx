"use client";

import { useState } from "react";

import { jsonRequest, okPayloadSchema, requestJson } from "#/lib/api-contract.ts";
import { WindowDialog } from "#/components/window-dialog.tsx";

interface InviteDialogProps {
  onInvited: () => void;
  onClose: () => void;
}

export const InviteDialog = (props: InviteDialogProps) => {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const submit = async () => {
    setBusy(true);
    setError(undefined);

    try {
      const answer = await requestJson(
        "/api/invite",
        okPayloadSchema,
        "Couldn't check the code",
        jsonRequest("POST", { code }),
      );

      if ("error" in answer) {
        setError(answer.error);
      } else {
        props.onInvited();
      }
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : "Couldn't check the code");
    }

    setBusy(false);
  };

  return (
    <WindowDialog open onClose={props.onClose} title="Invite only">
      <form
        className="m-3 space-y-2 text-2xs"
        onSubmit={(event) => {
          event.preventDefault();

          if (code.trim() !== "") {
            void submit();
          }
        }}
      >
        <p className="leading-relaxed">
          The station is invite only. Enter the code and sign in with X; already signed up? Just
          sign in.
        </p>
        <div className="flex gap-1">
          <input
            type="text"
            autoFocus
            autoComplete="off"
            value={code}
            onChange={(event) => {
              setCode(event.target.value);
            }}
            placeholder="invite code"
            aria-label="Invite code"
            className="bevel-in min-w-0 flex-1 bg-white px-2 py-1 text-2xs focus-visible:outline-2 focus-visible:outline-accent"
          />
          <button
            type="submit"
            disabled={busy || code.trim() === ""}
            className="y2k-btn cursor-pointer px-3 py-1 text-3xs tracking-widest uppercase disabled:cursor-default"
          >
            enter
          </button>
        </div>
        {error !== undefined && <p className="text-3xs text-red-700 select-text">{error}</p>}
        <button
          type="button"
          onClick={props.onInvited}
          className="text-3xs tracking-widest uppercase underline decoration-dotted"
        >
          I already have an account — sign in
        </button>
      </form>
    </WindowDialog>
  );
};
