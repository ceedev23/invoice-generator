## Modern Web Guidance

For changes to browser-facing HTML, CSS, or client-side JavaScript, consult [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance). Search for the relevant browser capability with `npx --yes modern-web-guidance@1.0.2 search "<capability>"`, then read the matching guides with `npx --yes modern-web-guidance@1.0.2 retrieve <guide-id>`.

Prefer native browser features that meet the project's support targets. Check Baseline compatibility and keep an appropriate fallback for newer features. Verify user-facing changes in a browser, including keyboard, focus, reduced motion, and mobile layouts where relevant.

For a modernization audit, run `npx --yes modern-web-guidance@1.0.2 legacy-scan <web-source-path> --json`. Check candidates against the source and guide before editing. Rerun the scan and relevant project checks after verified fixes.
