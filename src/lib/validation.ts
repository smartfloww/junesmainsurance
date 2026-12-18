// Validation schemas shared by the public consultation form (client-side
// pre-checks) and the server action (authoritative check).

import { z } from "zod";

export const consultationFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(120, "Name is too long."),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please enter a valid date of birth.")
    .refine((value) => {
      const dob = new Date(`${value}T00:00:00Z`);
      const now = new Date();
      if (Number.isNaN(dob.getTime())) return false;
      return dob < now && dob > new Date(now.getFullYear() - 120, 0, 1);
    }, "Please enter a valid date of birth."),
  mobileNumber: z
    .string()
    .trim()
    .min(7, "Please enter a valid mobile number.")
    .max(25, "Mobile number is too long.")
    .regex(/^[+0-9()\-\s]+$/, "Only digits, spaces, and + ( ) - are allowed."),
  email: z
    .string()
    .trim()
    .min(3)
    .max(200, "Email is too long.")
    .email("Please enter a valid email address."),
  purposeOfInsurance: z
    .string()
    .trim()
    .min(10, "Please tell us a little about your purpose (at least 10 characters).")
    .max(2000, "Please keep the purpose under 2000 characters."),
});

export type ConsultationFormValues = z.infer<typeof consultationFormSchema>;

export const CONSULTATION_STATUSES = ["New", "Contacted", "Cancelled"] as const;
