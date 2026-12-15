/*
 * The enquiry form's <select> options. The backend accepts exactly these values
 * (backend/src/schemas/enquiries.js): change both together.
 */

/** "Service Interested In": ?service=<slug> and the service cards use the slugs. */
export const SERVICE_SLUGS = {
  "website-development": "Website Development",
  "software-development": "Software Development",
  "workflow-automation": "Workflow Automation",
  "ai-solutions": "AI Solutions",
  "hardware-solutions": "Hardware Solutions",
  "open-source-deployment": "Open Source Software Deployment",
  multiple: "Multiple / End-to-End Tech",
};

/** In order; the first one is selected by default. */
export const SERVICE_OPTIONS = Object.values(SERVICE_SLUGS);

/** "Organization Type", in order; the first one is selected by default. */
export const ORGANIZATION_TYPES = [
  "NGO / Non-Profit",
  "Corporate CSR",
  "Foundation / Trust",
  "MSME / Social Enterprise",
  "Educational Institution",
];
