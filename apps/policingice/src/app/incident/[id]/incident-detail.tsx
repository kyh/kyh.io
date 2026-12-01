"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { IncidentCardContent } from "#/components/incident-card-content.tsx";
import {
  KeyboardShortcutsProvider,
  useKeyboardShortcuts,
} from "#/components/keyboard-shortcuts-provider.tsx";
import { toast } from "#/components/toast.tsx";
import { authClient } from "#/lib/auth-client.ts";
import { getUserVote, reportIncident, submitVote } from "#/lib/incident-action.ts";

import type { getIncidents } from "#/lib/incident-action.ts";

type Incident = Awaited<ReturnType<typeof getIncidents>>["incidents"][0];

const IncidentArticle = ({
  incidentId,
  children,
}: {
  incidentId: number;
  children: React.ReactNode;
}) => {
  const ref = useRef<HTMLElement>(null);
  const shortcuts = useKeyboardShortcuts();

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    if (shortcuts) {
      shortcuts.registerIncident(incidentId, ref.current);

      cleanup = () => {
        shortcuts.unregisterIncident(incidentId);
      };
    }

    return cleanup;
  }, [incidentId, shortcuts]);

  return <article ref={ref}>{children}</article>;
};

interface IncidentDetailProps {
  incident: Incident;
}

export const IncidentDetail = ({ incident }: IncidentDetailProps) => {
  const [sessionReady, setSessionReady] = useState(false);
  const [userVote, setUserVote] = useState<"unjustified" | "justified" | null>(null);

  const [counts, setCounts] = useState({
    justified: incident.justifiedCount,
    unjustified: incident.unjustifiedCount,
  });

  const [reported, setReported] = useState(false);

  useEffect(() => {
    const initSession = async () => {
      let session = await authClient.getSession();

      if (!session.data) {
        await authClient.signIn.anonymous();
        session = await authClient.getSession();
      }

      setSessionReady(session.data?.user.id !== undefined);
    };

    void initSession();
  }, []);

  useEffect(() => {
    if (!sessionReady) {
      return;
    }

    const loadVote = async () => {
      const voteType = await getUserVote({
        incidentId: incident.id,
      });

      setUserVote(voteType);
    };

    void loadVote();
  }, [sessionReady, incident.id]);

  const handleVote = useCallback(
    async (type: "unjustified" | "justified") => {
      const prevVote = userVote;
      const prevCounts = { ...counts };

      if (prevVote === type) {
        setUserVote(null);
        setCounts((prev) => ({ ...prev, [type]: prev[type] - 1 }));
      } else if (prevVote) {
        setUserVote(type);
        setCounts((prev) => ({
          justified: prev.justified + (type === "justified" ? 1 : -1),
          unjustified: prev.unjustified + (type === "unjustified" ? 1 : -1),
        }));
      } else {
        setUserVote(type);
        setCounts((prev) => ({ ...prev, [type]: prev[type] + 1 }));
      }

      const result = await submitVote({ incidentId: incident.id, type });

      if (!result.success) {
        setUserVote(prevVote);
        setCounts(prevCounts);
        toast.error("Failed to vote");
      }
    },
    [incident.id, userVote, counts],
  );

  const handleReport = useCallback(async () => {
    await reportIncident({ incidentId: incident.id });
    setReported(true);
    toast.success("Reported");
  }, [incident.id]);

  return (
    <KeyboardShortcutsProvider>
      <main id="main-content" className="min-h-screen bg-background px-4 py-8 sm:px-6">
        <div className="max-w-xl">
          <nav className="mb-12" aria-label="Breadcrumb">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              aria-label="Back to all incidents"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Link>
          </nav>

          <IncidentArticle incidentId={incident.id}>
            <IncidentCardContent
              incidentId={incident.id}
              location={incident.location}
              incidentDate={incident.incidentDate}
              createdAt={incident.createdAt}
              videos={incident.videos}
              unjustifiedCount={counts.unjustified}
              justifiedCount={counts.justified}
              userVote={userVote}
              onVote={(type) => {
                void handleVote(type);
              }}
              onReport={() => {
                void handleReport();
              }}
              reported={reported}
            />
          </IncidentArticle>
        </div>
      </main>
    </KeyboardShortcutsProvider>
  );
};
