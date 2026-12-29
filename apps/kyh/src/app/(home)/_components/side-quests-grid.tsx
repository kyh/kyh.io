"use client";

import type { ProjectAppItem } from "#/components/project-app-group.tsx";
import { useSharedOrder } from "#/components/multiplayer/provider.tsx";
import { ProjectApp, ProjectAppGroup } from "#/components/project-app-group.tsx";
import { SortableGrid } from "#/components/sortable-grid.tsx";
import { discoverEgg } from "#/easter-eggs/store.ts";

export type SortableTile =
  | { key: string; kind: "app"; app: ProjectAppItem }
  | { key: string; kind: "group"; title: string; items: ProjectAppItem[] };

const tileKey = (tile: SortableTile) => tile.key;
const appKey = (app: ProjectAppItem) => app.key;

const reordering = (drop: (order: string[]) => void) => (order: string[]) => {
  drop(order);
  discoverEgg("reorder");
};

const SharedFolder = ({
  id,
  title,
  items,
}: {
  id: string;
  title: string;
  items: ProjectAppItem[];
}) => {
  const shared = useSharedOrder(id, items, appKey);

  return (
    <ProjectAppGroup
      title={title}
      items={shared.items}
      onDrop={reordering(shared.handleDrop)}
      onHold={shared.handleHold}
    />
  );
};

/** The side quests as an iOS home screen, its order shared by everyone on the site. */
export const SideQuestsGrid = ({ tiles }: { tiles: SortableTile[] }) => {
  const shared = useSharedOrder("side-quests", tiles, tileKey);

  return (
    <SortableGrid
      items={shared.items}
      keyOf={tileKey}
      onDrop={reordering(shared.handleDrop)}
      onHold={shared.handleHold}
      settling={shared.settling}
      className="my-5 grid grid-cols-3 items-start justify-items-center gap-4 min-[481px]:grid-cols-4 min-[481px]:gap-5"
      renderTile={(tile) =>
        tile.kind === "app" ? (
          <ProjectApp
            name={tile.app.name}
            description={tile.app.description}
            iconSrc={tile.app.iconSrc}
            url={tile.app.url}
          />
        ) : (
          <SharedFolder id={tile.key} title={tile.title} items={tile.items} />
        )
      }
    />
  );
};
