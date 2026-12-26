# ProposalSetu

Read every call. Miss nothing. Submit on time.

ProposalSetu reads grant calls and tenders in English and Bangla, lists the requirements with line numbers and rule IDs, checks documents and budget, scores readiness, drafts from approved text and plans the work back from the deadline. A second person signs off. It never submits to a portal.

Early version with synthetic data and no customers. It runs on fixed rules, not a language model. It is not legal advice.

## Run it

```
npm install
npm run dev      # http://localhost:3000
npm test         # unit tests and the recall evaluation
npm run build
```

No keys are needed for development. In production set one variable, `APP_SECRET`, to a long random value. It signs the role cookie, approvals and rule settings.

## Where things are

- `data/` sample calls with hand labels, documents, knowledge blocks, rules, page content, saved results
- `lib/engine/` the five agents, the provider interface and the output checks, as pure functions
- `lib/api.ts` all API handlers, `lib/session.ts` signing and roles
- `lib/evaluate.ts` recall and precision against the hand labels
- `components/`, `app/` pages
- `scripts/check-live.mjs` checks every route and feature on a deployed address

## Known limits

Unusual wording is missed. There is no PDF or scan reading. The test calls and labels share one author, so recall on real calls will probably be lower. The rate limit is best effort.
