
/*
 * VINAY AI STUDIO - External Usage Permission
 *
 * Default: ALL external services are blocked.
 * Each service needs separate Owner approval.
 *
 * Owner can approve specific services in Render
 * using APPROVED_EXTERNAL_SERVICES environment variable.
 *
 * Example:
 * APPROVED_EXTERNAL_SERVICES=OpenRouter Free Chat
 *
 * Multiple services must be comma-separated.
 */

const approvedServices = new Set(
  String(process.env.APPROVED_EXTERNAL_SERVICES || "")
    .split(",")
    .map(service => service.trim())
    .filter(Boolean)
);

function assertExternalUsageAllowed({
  service,
  costType = "paid"
} = {}) {
  if (
    typeof service === "string" &&
    service.trim() &&
    approvedServices.has(service.trim())
  ) {
    return true;
  }

  const error = new Error(
    `${service || "External service"} blocked: ` +
    "Separate Owner approval is required."
  );

  error.code = "EXTERNAL_USAGE_NOT_APPROVED";
  error.service = service || "Unknown service";
  error.costType = costType;

  throw error;
}

module.exports = {
  assertExternalUsageAllowed
};
