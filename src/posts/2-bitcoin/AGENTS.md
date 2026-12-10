# resource

- mempool.space accelerator: the frontend is open source (https://github.com/mempool/mempool); the services API is not. The estimate API (https://mempool.space/docs/api/rest#accelerator-estimate) quotes what users pay.

# accelerator fees

In the accelerator history API, `feeDelta` is the user's max bid and `bidBoost` is the out-of-band fee actually paid to the mining pool. After the block is mined, mempool.space prices the boost at the block's next-best non-accelerated fee rate, so `bidBoost = clamp(0, feeDelta, boostRate × effectiveVsize − effectiveFee)` (`calculateBoostRate` in backend/src/api/acceleration/acceleration.ts), and it is often 0 when the tx already paid enough in-band. Users pay `feeDelta` plus mempool.space's service fee and size surcharge, which the history API does not return. So `bidBoost` ≤ `feeDelta` < what users pay, and pool revenue is `bidBoost`.
