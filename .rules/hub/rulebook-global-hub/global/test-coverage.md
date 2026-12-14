---
description: "Require at least 80% line, statement, function and branch coverage in every repository with tests"
mode: always
priority: 13
locked: true
---

# Test Coverage

- In every repository that uses automated tests, all development must maintain **at least 80% coverage separately for lines, statements, functions and branches** across production code. Preserve stricter existing requirements.
- Run the full regression suite with coverage before declaring work complete. Enforce each threshold in CI and report all four results. Compare covered and total counts before rounding. Use an inclusive minimum of 80% for each metric.
- Include unexecuted production files. Add meaningful assertions for normal behavior, edge cases and failures. Do not shrink the measured scope, skip tests or suppress coverage to pass.
- If a metric is unavailable, add suitable measurement or report the gap explicitly. Never count an unmeasured metric as passing.
