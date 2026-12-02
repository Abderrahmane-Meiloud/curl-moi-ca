import type { ContentRepository } from "./content.repository";
import { InMemoryContentRepository } from "./content.repository.in-memory";

/**
 * The explicit, single server-side wiring point for this feature: the only
 * file that is allowed to know about a concrete `ContentRepository`
 * implementation. `content.service.ts` (application) imports the exported
 * value below, typed as the `ContentRepository` contract — not the
 * concrete class — so swapping the implementation later means editing only
 * this one file. No DI framework; this is the "composition root" pattern
 * applied at the smallest scale that's still real.
 */
export const contentRepository: ContentRepository = new InMemoryContentRepository();
