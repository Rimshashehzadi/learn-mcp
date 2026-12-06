# Step 00: Readiness Check Notes

## Tool versions
- node: v24.11.1
- npm: 11.12.1
- git: 2.48.1.windows.1
- wrangler: 4.169.1

## Results
| Check | Passed? | What I read |
| --- | --- | --- |
| 1. Git and GitHub | In progress (I will commit, tag step-00-done and push in GitHub Desktop myself) | |
| 2. Terminal | Yes | |
| 3. Reading TypeScript | Not on the first try. I read the explanation and understood it. | Test explanation in step-00 README |
| 4. HTTP, JSON, APIs | Yes | Nothing, I ran the test and the answers matched |
| 5. SQL basics | Not on the first try. I read the explanation and understood it. | Test explanation in step-00 README |
| 6. Keeping secrets safe | Not on the first try. I read the explanation and understood it. | Test explanation in step-00 README, .gitignore |
| 7. Claude project | No. I use free plans without Claude Code, so I will use OpenCode with free models. | docs/quratulain-zero-cost-ai-workflow.md |

## Free plan check (checked on 2026-12-06)
- Claude free plan: one custom connector is allowed, so I will replace it at each step.
- ChatGPT free plan: I still need to check if a custom connector works. If not, I will test with the MCP Inspector and write the result here.

## Check 2: environment variable
I set STOCKROOM_ENV in one PowerShell window and it printed dev. In a new window it printed nothing, because the variable lives only in the window where I set it.

## Check 3 answers
1. checkStock({ sku: "A-1", quantity: 2.5 }, url) returns { ok: false, message: "sku and a positive whole quantity are required" }. The schema needs a whole number (int), and 2.5 is not, so validation fails before any request is sent.
2. fetch returns a promise. await waits for the response before the next line uses it.
3. If the stock service answers 404, it returns { ok: false, message: "Stock service answered 404" }, because res.ok is false for any status outside 200 to 299.

## Check 4 answers
Command: curl.exe -i https://api.github.com/repos/panaversity/learn-mcp
- Status code: 200 OK, the request worked.
- content-type: application/json; charset=utf-8, so the body is JSON.
- default_branch: main
- Status for a repo that does not exist: 404 Not Found.

## Check 5 answer
WHERE removes order 12 (total 50) before the rows are grouped. So Lahore Traders has no orders left and does not appear. The query returns one row: Karachi Foods | 500 (300 + 200). orders.customer_id is a foreign key that points to the primary key customers.id.

## Check 6 answers
Locally: the key goes in the file .dev.vars. Git ignores it through .gitignore. I commit a .dev.vars.example with placeholder values instead.
In production: I set the secret with the command wrangler secret put NEON_URL.
If I push a real key by mistake: I rotate it first (make a new key and revoke the old one). Deleting the commit is not enough, because my fork is public and the key may already be copied.
(To do: open .gitignore with "type .gitignore" and confirm the .dev.vars line is there.)