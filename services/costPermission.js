// Default: all external usage blocked
const MODE = String(
  process.env.EXTERNAL_USAGE_MODE || "blocked"
).trim().toLowerCase();

function assertExternalUsageAllowed({
  service,
  costType = "paid"
} = {}) {
  if (MODE === "paid-approved") return true;

  if (
    costType === "free" &&
    MODE === "free-approved"
  ) return true;

  const error = new Error(
    (service || "External service") +
    " blocked: Owner permission required."
  );

  error.code = "EXTERNAL_USAGE_NOT_APPROVED";
  throw error;
}

module.exports = {
  assertExternalUsageAllowed
};
