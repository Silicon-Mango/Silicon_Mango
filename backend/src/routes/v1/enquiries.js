/*
 * Website enquiry form.
 *
 *   POST /api/v1/enquiries
 *
 * 201 { id } when saved. Errors are { error: <code>, ... } so the frontend picks its own message:
 *   400 invalid_request  fields: { <field>: "required" | "invalid" }
 *   429 too many requests
 *
 * A filled-in honeypot ("website") gets the same 201 without saving anything, so bots learn nothing.
 */
import { createEnquirySchema, validateEnquiry } from "../../schemas/enquiries.js";

export default async function enquiryRoutes(app, { enquiries }) {
  app.post(
    "/enquiries",
    {
      schema: createEnquirySchema,
      config: { rateLimit: { max: 10, timeWindow: "1 hour" } },
    },
    async (req, reply) => {
      if (req.body.website) {
        req.log.info("enquiry honeypot filled: dropped");
        return reply.code(201).send({ id: null });
      }

      const { value, errors } = validateEnquiry(req.body);
      if (errors) return reply.code(400).send({ error: "invalid_request", fields: errors });

      const id = await enquiries.create(value);
      req.log.info({ enquiryId: id, service: value.service, source: value.source }, "enquiry");
      return reply.code(201).send({ id });
    },
  );
}
