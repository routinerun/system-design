# Wanted in kb/: block, term, number or knob ids a writer needed, with one line of reason
- block `waitroom` (virtual waiting room that admits a crowd at a set pace with signed passes): tickets uses `queue` for it
- block `payment` (an outside payment provider, kind edge like `push`): tickets uses `service` for it
- knob value `partition = by-entity` (by the thing every request names, e.g. chat id or event id): chat and tickets key by chat_id / event_id, no knob set for it
- block `coord`: a coordination store with leases and consensus (etcd, ZooKeeper); id-generator hands out machine numbers from it, used `kv` + `lock` instead.
- term `backoff`: retries with growing delays and jitter, plus a dead-letter queue; notifications leans on it, no term fits.
- term `fail-open`: fail open vs fail closed when a dependency is down; rate-limiter's failure answer, no term fits.
- number `uplink` (100 Mbit/s, a home or office line): file-sync counts how long a 20 GB upload takes; kb/numbers has no bandwidth. Used none.
- term `politeness` (scale/deep): crawler, the per-host request gap is said by this word at interviews. Used `backpressure` and `hot-key`.
- term `false-positive` (deep): crawler and file-sync, why a Bloom filter may skip a page but must never decide whether a chunk exists. Used none.
