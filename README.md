# n8n-nodes-ashby

Unofficial open-source **n8n** community node for the [Ashby ATS](https://developers.ashbyhq.com/) platform.

## Implemented MVP Resources

- **Job:** `Get` (`job.info`), `Get Many` (`job.list`)
- **Candidate:** `Get` (`candidate.info`), `Get Many` (`candidate.list`), `Search` (`candidate.search`)
- **Application:** `Get` (`application.info`), `Get Many` (`application.list`)
- **Public Job Board:** `Get Job Postings` (`jobPosting.list`)

## Authentication

Uses **HTTP Basic Authentication** (`Ashby API` credential):
- **API Key** is sent as the Basic Auth username with an empty password, per Ashby's official API specification.

## Testing & Verification

- **Unit tests (mocked):** Run `npm test` — all MVP operations and cursor pagination are verified against mocked Ashby API responses.
- **Live API testing:** Not yet performed (requires a live Ashby API key).

## Development

```bash
npm install
npm run lint
npm test
npm run build
```

## License

[MIT](./LICENSE)
