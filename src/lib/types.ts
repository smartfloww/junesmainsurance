// Shared application types. Field names mirror the database columns created
// in supabase/migration.sql so query results map 1:1.

export type ConsultationStatus = "New" | "Contacted" | "Cancelled";
export type BlogStatus = "draft" | "published";
export type BlogMediaType = "image" | "video";

export interface Plan {
  id: string;
  slug: string;
  hero_image_path: string | null;
  heading: string;
  tagline: string;
  short_description: string;
  often_considered_by: string;
  full_description: string;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface PlanKeyPoint {
  id: string;
  plan_id: string;
  point_text: string;
  custom_tagline: string | null;
  display_order: number;
}

export interface PlanWithKeyPoints extends Plan {
  key_points: PlanKeyPoint[];
}

export interface BlogPost {
  id: string;
  slug: string;
  cover_image_path: string | null;
  heading: string;
  tagline: string;
  opening_description: string;
  media_type: BlogMediaType | null;
  media_path: string | null;
  continued_writing: string | null;
  status: BlogStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  profile_photo_path: string | null;
  home_artwork_path: string | null;
  adviser_name: string;
  adviser_role: string;
  phone_number: string;
  email_address: string;
  facebook_url: string;
  about_heading: string;
  about_paragraph_1: string;
  about_paragraph_2: string;
  default_key_point_tagline: string;
}

export interface ConsultationRequest {
  id: string;
  full_name: string;
  date_of_birth: string;
  mobile_number: string;
  email: string;
  purpose_of_insurance: string;
  status: ConsultationStatus;
  created_at: string;
}
