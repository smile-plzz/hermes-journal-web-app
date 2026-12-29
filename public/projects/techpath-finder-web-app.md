# techpath-finder-web-app



# Lessons (1, newest first)

## Normalise multi-category questionnaire scoring against achievable maximums

**In short:** Compute the maximum possible score per category for the answered questions, then divide earned points by that maximum to derive a normalised percentage score.

Raw point sums systematically bias recommendations toward categories connected to a higher volume of questions. Calculating each path's score as a percentage of the maximum points possible for the answered subset removes this bias.

**Why it matters:** Unadjusted weighted scoring misleads users by artificially suppressing niche recommendations that match specific criteria perfectly.

**How to apply:** Compute the maximum possible score per category for the answered questions, then divide earned points by that maximum to derive a normalised percentage score.

Learned 2026-12-15 from smile-plzz/techpath-finder-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-normalise-multi-category-questionnaire-scoring-against-achie) · Evidence: https://github.com/smile-plzz/techpath-finder-web-app/commit/67fe8f20e2479d0c64cb737cb39109d5bea0fefe
