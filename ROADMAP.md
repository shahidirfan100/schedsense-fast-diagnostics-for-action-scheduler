# SchedSense roadmap

## WordPress.org priorities for 12 December 2026

GitHub readme stable tag **1.0.9**. [Directory snapshot](https://wordpress.org/plugins/schedsense-fast-diagnostics-for-action-scheduler/) **1.0.9**, fewer than 10 active installations.

Show whether a WooCommerce queue is moving despite overdue work. Distinguish confirmed progress, ambiguous callback ownership and an external runner with unknown status.

### Alternatives a user might consider

| Directory listing | Documented workflow | Active installs |
| --- | --- | --- |
| [Listing](https://wordpress.org/plugins/modelgain-queue-health-for-action-scheduler/) | ModelGain reports runner timing, busy hooks and callback ownership. | Fewer than 10 |
| [Listing](https://wordpress.org/plugins/wp-crontrol/) | WP Crontrol lets administrators inspect and manage WordPress cron events. | 300,000+ |

These are published descriptions and rounded install bands observed on the review date. They do not measure search position or comparative performance.

### Next two decisions

1. **First release check** — Repeat the 100,000-action filtered view against the existing 56-query baseline. Check standalone and WooCommerce installations. Require zero diagnostic HTTP calls from that view.
2. **Next milestone** — Test two owners on a hook, an external worker and two sites. Require uncertain ownership to stay unresolved. Check copied reports omit private arguments before promoting support workflows.

### Listing experiment

- **Proposed short description** — Diagnose failed or overdue Action Scheduler jobs alongside WP-Cron, loopback and REST checks. Review likely sources.
- **First screenshot** — Show the same overdue count on a progressing and a stalled queue. Include recent completions and the reason for each diagnosis in the proposed view.
- **FAQ to answer** — Can the queue still be progressing when WP-Cron is disabled?

Record the first 20 WordPress.org results for “WooCommerce overdue scheduled actions” in the same locale each week for eight weeks. Record absence as outside the first 20. Keep the slug fixed. Compare four weeks before and after the description change, log release dates and track the public install band. Treat 10+ active installs as a planning target, not a prediction. If visibility improves without a band change, observe five first-time users attempting the pictured task before adding features.

## Audit history (1.0.5)

- Fix filtered Actions pagination and reduce source-cache writes. Both changes have regression checks in [the audit pull request](https://github.com/shahidirfan100/schedsense-fast-diagnostics-for-action-scheduler/pull/1).
- Show the first HTTP response from local health checks. A redirected endpoint is useful diagnostic evidence, and request credentials stay with the original endpoint.

## Performance and diagnosis (1.0.6 candidate)

- The Actions tab reads only the filtered queue page and its source labels. Opening it with an empty diagnostics cache no longer triggers the full scan or two local HTTP probes.
- The Overview, Sources, and Report still share the full diagnostic snapshot. The scanner dropped two unused oldest-action lookups and still uses Action Scheduler's public APIs.
- The Overview and Report show the default WordPress cron event's scheduled time and distinguish a late event from a missing event or callback. Server cron, WP-CLI workers, and completed callbacks require separate evidence.
- Action Scheduler pending jobs at least an hour late now produce a queue warning. A likely common source requires registered callback evidence for at least 80% of all sampled failures, including unresolved failures in the denominator.
- The performance workflow compares five runs per combination of queue size, cache state, and view. It measures SQL statements, attempted HTTP calls, and median server-side rendering time on the same synthetic MariaDB data. Local HTTP responses are simulated in that benchmark. The separate smoke suite makes real loopback and REST requests.

### Benchmark results

The [performance audit](https://github.com/shahidirfan100/schedsense-fast-diagnostics-for-action-scheduler/actions/runs/44701254289) compared the 1.0.5 audit branch with the 1.0.6 performance changes on WordPress 7.1.5, PHP 8.4, and MariaDB 10.11.

| Queue size | Cold view | SQL statements before → after | Median render time before → after |
| --- | --- | ---: | ---: |
| 10,000 | Filtered Actions | 694 → 56 | 83.4 → 21.6 ms |
| 100,000 | Filtered Actions | 694 → 56 | 234.0 → 142.2 ms |
| 100,000 | Deep Actions page | 692 → 56 | 257.2 → 145.5 ms |
| 100,000 | Overview | 638 → 630 | 83.8 → 84.1 ms |

The Actions view stopped attempting two HTTP calls on cold loads. The Overview still makes both calls and still reads the bounded queue samples. Redis, WooCommerce-bundled Action Scheduler, and multisite are future validation targets.

## Comparison

| Product | Published strength | Implication for SchedSense |
| --- | --- | --- |
| [ModelGain Queue Health](https://wordpress.org/plugins/modelgain-queue-health-for-action-scheduler/) | Default runner schedule, dominant hooks, and callback ownership | The closest diagnostic alternative. Runner schedule support is baseline coverage. Verified ownership, low-cost navigation, and useful drill-downs are the opportunities. |
| [Action Scheduler](https://wordpress.org/plugins/action-scheduler/) | Native queue records and administration | SchedSense can guide investigation and deep-link to provider-owned logs while preserving the scheduler as the source of truth. |
| [WP Crontrol](https://wordpress.org/plugins/wp-crontrol/) | WordPress cron event inspection, logs, and missed schedules | Look at WordPress cron and Action Scheduler completion evidence together to help separate an invocation problem from a stalled callback. |
| [Failed Actions Monitor](https://wordpress.org/plugins/failed-actions-monitor-for-action-scheduler/) | Daily failure summaries | Consider opt-in alerts after the same diagnosis is available and accurate on demand. |
| [Minuttes](https://wordpress.org/plugins/minuttes/) | Local queue controls and optional hosted trends | Keep SchedSense usable entirely within WordPress and make the one-time diagnosis easy to share. |

The comparison describes published features. The benchmark compares SchedSense versions in the same installation.

## Earlier 1.0.7 targets

- Profile cold Overview scans with MariaDB query plans and a Redis object cache. On busy installations, the remaining work includes counting statuses and hydrating up to 300 sampled actions through Action Scheduler. Preserve exact queue counts and compatibility with alternate stores before changing the query path. [Action Scheduler's storage model](https://actionscheduler.org/faq/)
- Add WooCommerce-bundled Action Scheduler and two-site multisite fixtures. Verify that each site shows its own queue, caches and runner evidence. Cover a custom worker and disabled traffic-triggered WP-Cron without treating external execution as a failure. [Action Scheduler WP-CLI guidance](https://actionscheduler.org/wp-cli/)
- Run a fixture with two callback owners on one hook. Display ambiguous attribution explicitly and require enough evidence before narrowing the diagnosis to one source. [ModelGain ownership checks](https://wordpress.org/plugins/modelgain-queue-health-for-action-scheduler/)

## Next feature release (1.1)

- Compare recent queue completions with the oldest overdue job and the runner schedule. Show whether there is evidence of queue progress, a problem concentrated on one hook, or insufficient evidence. Use bounded lookups and test cases with real fixture callbacks. [WooCommerce support advice on comparing runner activity](https://wordpress.org/support/topic/woocommerce-analytics-scheduler-actions/)
- Add direct links from the diagnosis to a matching sanitized action view and the provider's existing logs. Keep arguments out of copyable reports. Validate the link and visibility with WooCommerce and standalone Action Scheduler.
- Provide a read-only WP-CLI summary for server cron and incident triage, using the same diagnostic data as the admin screen. Leave HTTP probes opt-in for CLI callers and emit machine-readable status with confidence.

## Later

- Assess demand for opt-in failure summaries after measuring the cost of polling. [Failed Actions Monitor](https://wordpress.org/plugins/failed-actions-monitor-for-action-scheduler/) documents a daily digest.
- Evaluate opt-in local progress history after setting measurable storage and write budgets. An absent observation should remain unknown when an external runner can run independently.

## Product scope

Keep SchedSense focused on diagnosis and explicit, single-record cleanup. Queue execution, rescheduling, and retention remain the scheduler provider's responsibility.

## Browser quality gate (candidate, December 2026)

- Require the packaged-plugin audit on all existing fresh/upgrade minimum/latest WordPress/PHP fixtures to run Chrome against the seeded, populated scheduler, before lifecycle deletion. Exercise all tabs, the exact-group filter, report privacy, notice placement and keyboard refresh.
- Test each admin tab at 320, 390, 768, 1024 and 1440 CSS pixels. Fail on overflow, serious/critical WCAG findings, JavaScript and console errors, DevTools failed network requests and HTTP 4xx/5xx. Preserve upload, SVN rehearsal, PHP debug, capability/nonce, coding standards, lifecycle, Plugin Check and separate queue performance benchmark gates.
- Archive synthetic-site traces, diagnostics, screenshots and timing; never test production. Warnings are reported for triage rather than blanket-suppressed.
