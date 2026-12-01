import { defineRelations } from "drizzle-orm";

import * as schema from "./drizzle-schema.ts";

export const relations = defineRelations(schema);
