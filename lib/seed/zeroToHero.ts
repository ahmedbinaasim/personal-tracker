/** Generated from docs/seed/zero-to-hero.md (the owner's plan, verbatim). A test keeps them in sync. */
export const ZERO_TO_HERO = String.raw`Zero to Hero: AI Agent Security, Consume and Build in order
Nov 21, 2026
Stage 1: Web and backend foundations (items 1 to 3)
This stage gives you the vocabulary of attacks and the backend skills you will later audit. Finish each item before starting the next.
1. Consume: PortSwigger Web Security Academy, then the OWASP Top 10
   * Labs to cover: SQL injection, cross-site scripting (reflected, stored, DOM), CSRF, authentication flaws, access control and IDOR, SSRF, path traversal, file upload flaws, OS command injection, API testing, business-logic flaws.
   * OWASP Top 10 (2025 edition) categories: broken access control (now includes SSRF), security misconfiguration, software supply chain failures, cryptographic failures, injection, insecure design, authentication failures, software or data integrity failures, security logging and alerting failures, mishandling of exceptional conditions.
   * Output: one short public note for every five labs you finish.
2. Consume: Postgres docs, Use The Index Luke, plus auth and API basics
   * SQL: joins, aggregates, indexes, reading EXPLAIN output, transactions.
   * Authentication: sessions versus JWT, the OAuth2 authorization-code flow with PKCE, token storage and revocation, password hashing.
   * Reliable APIs: idempotency keys, rate limiting (token bucket and sliding window), queues and retries.
   * Output: a one-page cheat sheet of the above in your own words.
3. Build: one small backend service that uses all of it, with tests
   * Scope: login through OAuth2 or JWT, one rate-limited endpoint, idempotent write endpoints, a Postgres schema with the right indexes, and a background job queue.
   * Tests: auth failures, rate-limit behaviour, duplicate-request handling.
   * Done when: README that runs in five minutes, tests passing in CI, a license, a demo, one measured number (for example requests per second under the limit), a published post and a tagged release.
Stage 2: LLM and MCP internals (items 4 to 6)
You cannot secure an agent you do not understand, so this stage covers how models and tool protocols actually work, then gives you a target to attack.
4. Consume: Karpathy's Zero to Hero (first half) and Illustrated Transformer
   * Zero to Hero topics: backpropagation from scratch, a character-level language model, MLPs and embeddings, batch normalisation and training stability.
   * Illustrated Transformer topics: self-attention, queries, keys and values, multi-head attention, positional encoding, the decoder stack.
   * Output: attention implemented by hand in a short notebook, with a note on what it explains about why models follow instructions found in their context.
5. Consume: the MCP specification and its security guidance
   * Core concepts: hosts, clients and servers; tools, resources and prompts; transports; capability negotiation.
   * Security topics: tool descriptions as untrusted input, user consent for tool calls, authorization for remote servers, trust boundaries between servers, command-execution risks in local servers.
   * Output: a one-page diagram of who trusts whom in an MCP setup, with the attack surface marked.
6. Build: a vulnerable agent lab
   * Scope: one small agent with three tools (for example read a file, fetch a URL, send a message), your own test target.
   * Attacks to run on it: direct prompt injection, indirect injection through a fetched page, data exfiltration through a tool call, an over-permissioned tool.
   * Rules: isolated VM or container, throwaway API keys with a spend cap, no real credentials or data.
   * Done when: README, tests, license, demo, one measured number (for example injection success rate), a published post and a tagged release.
Stage 3: Agent security core and your first tool (items 7 to 9)
This stage turns general knowledge into the specific threat model for agents, then ships your first public tool.
7. Consume: OWASP Top 10 for LLM Applications, Simon Willison on prompt injection and the lethal trifecta, MITRE ATLAS
   * OWASP LLM Top 10 topics: prompt injection, sensitive information disclosure, supply chain, data and model poisoning, improper output handling, excessive agency, system prompt leakage, vector and embedding weaknesses, misinformation, unbounded consumption.
   * Willison topics: why prompt injection cannot be fully filtered, the lethal trifecta (private data, untrusted content, an outbound channel), why agents with all three are unsafe.
   * MITRE ATLAS topics: the tactics and techniques matrix for attacks on AI systems, and how to map your own findings onto it.
   * Output: a threat model of your vulnerable agent lab using these three frameworks.
8. Consume: Greshake et al. on indirect prompt injection, then AgentDojo
   * Greshake et al. topics: injection through retrieved content, data theft, persistence, worming behaviour, the attack taxonomy.
   * AgentDojo topics: how agent security is benchmarked, utility versus security under attack, task suites, attack and defence interfaces.
   * Output: a written summary of each paper in your own words, ending with one thing you would test yourself.
9. Build: mcp-audit v0.1
   * Scope: a command-line tool that statically checks MCP servers. About ten checks across four areas: tool-description injection, over-broad permissions, missing authentication, unsafe command execution.
   * Method: read server code and tool definitions only; never probe a running server you do not own.
   * Include: test fixtures with deliberately vulnerable example servers, clear finding output, a README.
   * Done when: all the Stage 1 "done" items hold (README, CI tests, license, demo, one measured number, post, tagged release).
Stage 4: Depth, data and version 1.0 (items 10 to 13)
This stage builds practical attacker intuition, then scales your tool into evidence nobody else has published.
10. Consume: Lakera Gandalf
   * Topics: how input and output filters fail, role-play and encoding bypasses, multi-step extraction.
   * Output: a short note on which defences each level taught you are weak, and why.
11. Consume: Zou et al. on adversarial suffixes, then the CaMeL paper
   * Zou et al. topics: automatically generated adversarial suffixes, transfer across models, why alignment alone is not a security boundary.
   * CaMeL topics: separating trusted control flow from untrusted data, capabilities attached to values, a design that gives guarantees without relying on the model to behave.
   * Output: a note comparing "make the model robust" against "make the system safe regardless".
12. Build: mcp-audit v1.0
   * Scope: grow to 25 or more checks. Add tool shadowing and name collisions, secrets in configuration, unsafe defaults, missing input validation, and risky transport settings.
   * Add: CI, a GitHub Action so others can run it on their repositories, and documentation for each check with an example finding and a fix.
   * Done when: all the "done" items hold, and the tool's checks are documented with tests.
13. Build: static analysis of 100+ open-source MCP servers, then the State of MCP Server Security report
   * Method: read public code only, run mcp-audit across the set, never probe or sign in to a running server you do not own.
   * Report topics: counts per finding class, the most common mistakes, what a typical secure server does differently, recommendations for server authors.
   * Rules: publish counts and patterns, not exploit details; report real vulnerabilities privately to maintainers first and follow the 90-day coordinated norm.
   * Output: the report, the dataset of counts, and a disclosure log with dates.
Stage 5: Defences and real-world proof (items 14 to 18)
This stage moves from finding problems to fixing them, then proves it on a real deployment.
14. Consume: Design Patterns for Securing LLM Agents against Prompt Injections
   * Topics: the pattern catalogue (for example action selection, plan-then-execute, dual-LLM, context minimisation), the trade-off each pattern makes between utility and security.
   * Output: a table of patterns, what each blocks, and what each costs in task success.
15. Build: the agent defence lab
   * Scope: 12 vulnerable agent scenarios plus a harness that scores each defence on both security and task success.
   * Defences to evaluate: tool allow-listing, human confirmation for risky actions, and separating planning from untrusted content.
   * Check first whether AgentDojo can serve as the reference harness before building your own.
   * Output: the code, the results table, and a post on what each defence costs.
16. Practice: HackAPrompt and Gray Swan
   * Topics: attacking under time pressure, jailbreak and injection techniques that transfer, reading a scoring rubric, writing up what worked.
   * Output: a result or a write-up for each competition you enter.
17. Build: one real client agent (the WhatsApp service), secured and written up as a case study
   * Scope: an agent that answers customer questions from a business's own catalog, qualifies leads, books or takes orders, and hands over to a human with a summary.
   * Security work: prompt-injection testing through customer messages, isolation of one customer's data from another's, no invented prices, spending and rate limits, logging of every tool call.
   * Output: the agent in production for one real client, plus a case study of what you attacked, what broke and what you changed, with the client's permission.
18. Optional build: a hosted mcp-audit check for CI
   * Scope: a hosted version of mcp-audit that teams add to their pipeline.
   * Do it only if people ask for it; the point is to learn whether a team will use or pay for it.
   * Output: a short list of conversations with teams that ship agents, and what they said.
Running through all of it
These four threads continue alongside every stage and are what hiring managers can verify.
   * Interview algorithms: NeetCode 150, only enough to pass a medium-level screen. Topics: hash maps, two pointers, sorting, recursion, trees, graphs, basic dynamic programming. Solve without AI help.
   * Open-source pull requests: the MCP SDKs and servers repositories, NVIDIA garak, Microsoft PyRIT, promptfoo, UK AISI Inspect. Start with documentation fixes and tests, then small bug fixes, then a security fix.
   * Private disclosures: report vulnerabilities to maintainers privately first, follow the 90-day coordinated norm, never publish exploit details for an unpatched issue, and keep a dated disclosure log.
   * One post per build: what you built, what broke, one measured number. Publish imperfect but true.
Rules that apply to every build
   * Test only your own systems, purpose-built labs, deliberately vulnerable targets, or targets with written permission.
   * Read other people's public code; never probe or sign in to someone else's running server or agent.
   * Use no NovaSphere code, data or secrets, and check your contract's side-project and IP terms before you publish or take client work.
Resource note: these names come from the earlier plan, which wrote them from memory. Confirm each still exists and check its price before you rely on it.
`;
