// Library entry: everything a host other than the CLI needs to Sight and Claim.
// Modules exported here must not use Bun-only APIs (see library.test.ts).

export {
    claim,
    claimSelector,
    createBody,
    FatalError,
    MANIFEST_LABEL,
    nextName,
    type Resolved,
    SNIPE_LABEL,
} from "./claim";
export {
    type CreateServerBody,
    createHcloud,
    HCLOUD_API,
    type Hcloud,
    HcloudError,
    type RateLimit,
    type Server,
    type ServerType,
    type ServerTypeLocation,
} from "./hcloud";
export {
    type Candidate,
    candidate,
    type Manifest,
    manifest,
    RESERVED_LABEL_PREFIX,
    type Snipe,
} from "./manifest";
export {
    type Alert,
    candidateKey,
    formatAlert,
    nextDelay,
    orderable,
    rateLimitedDelay,
} from "./run";
export { validate } from "./validate";
