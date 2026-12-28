# Tallygate
A responsive expense review desk for small teams working in Pakistani rupees. Node.js serves a plain HTML interface and persists claims in SQLite. No package install or API keys.

## Run
Use Node.js 24 or later. From this folder run `node server.mjs` and visit http://127.0.0.1:3417. Run `node --test test.mjs` for isolated HTTP and persistence tests.

## Walkthrough
Three fictional claims appear on first launch. Choose New claim, enter a team, purpose and a whole PKR amount (1 to 10,000,000). Review the pending entry, choose Approved or Declined and record a reason. Filter by status and refresh to verify the decision. Totals always cover all claims. Decisions are final and conflicting reviews return HTTP 409.

## Boundaries
Local demonstration only. The same operator can submit and review. No authentication, separate approver roles, receipt storage or money transfers. Use fictional data. The unencrypted claims.sqlite file lives in the working directory and is excluded from Git. Timestamps are UTC.
