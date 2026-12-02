import type { DemoResource } from "./content.models";

/**
 * Domain contract for reading DUALIS content. This is the ONLY file an
 * application-layer consumer (`content.service.ts`) is allowed to depend
 * on for repository access — never the concrete implementation directly.
 * `composition.ts` is the explicit, single place that wires a concrete
 * implementation (currently `InMemoryContentRepository`) to this contract,
 * so a future phase can swap in a database-backed implementation without
 * touching the domain, the application layer, or either renderer.
 */
export interface ContentRepository {
  getResources(): Promise<DemoResource[]>;
}
