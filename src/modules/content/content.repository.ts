import type { ResourceItem } from "./content.models";

/**
 * Domain contract for reading curl-moi ça content. This is the ONLY file an
 * application-layer consumer (`content.service.ts`) is allowed to depend
 * on for repository access — never the concrete implementation directly.
 * `composition.ts` is the explicit, single place that wires a concrete
 * implementation (currently `InMemoryContentRepository`) to this contract,
 * so a future implementation can swap in a database-backed store without
 * touching the domain, the application layer, or either renderer.
 */
export interface ContentRepository {
  getResources(): Promise<ResourceItem[]>;
}
