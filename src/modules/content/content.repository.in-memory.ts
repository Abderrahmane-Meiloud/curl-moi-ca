import { DemoResourceSchema, type DemoResource } from "./content.models";
import type { ContentRepository } from "./content.repository";
import { RESOURCES } from "./content.fixtures";

/**
 * Infrastructure: the only implementation of `ContentRepository`, backed
 * by the in-memory fixtures in `content.fixtures.ts`. Nothing outside
 * `composition.ts` should import this class directly — see
 * `content.repository.ts` for why.
 */

// Validated once at module load: fails fast on malformed fixture data
// rather than letting it silently reach a renderer.
const VALIDATED_RESOURCES = DemoResourceSchema.array().parse(RESOURCES);

export class InMemoryContentRepository implements ContentRepository {
  async getResources(): Promise<DemoResource[]> {
    return VALIDATED_RESOURCES;
  }
}
