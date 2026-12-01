import { getAllIncidents } from "#/lib/admin-action.ts";

import { AdminIncidentsClient } from "./incidents-client.tsx";

const AdminIncidentsPage = async () => {
  const allIncidents = await getAllIncidents();

  return <AdminIncidentsClient initialIncidents={allIncidents} />;
};

export default AdminIncidentsPage;
