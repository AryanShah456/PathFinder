export type UserRole = 'student' | 'parent';
export type OpportunityType = 'Internship' | 'Job Shadowing';
export type ListingStatus = 'Open' | 'Closed';
export type ApplicationStatus = 'Pending' | 'Accepted' | 'Declined';

export interface School {
  id: string;
  name: string;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  name: string;
  name_lower: string;
  role: UserRole;
  school: string;
  grade: string | null;
  company_name: string | null;
  company_domain: string | null;
  setup_complete: boolean;
  created_at: string;
  updated_at: string;
}

export interface Opportunity {
  id: string;
  title: string;
  type: OpportunityType;
  duration: string;
  location: string;
  spots: number;
  description: string;
  requirements: string;
  posted_by: string;
  parent_name: string;
  company_name: string | null;
  school: string;
  listing_status: ListingStatus;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  opportunity_id: string;
  opportunity_title: string;
  student_id: string;
  student_name: string;
  student_grade: string | null;
  parent_id: string;
  parent_name: string;
  q1: string;
  q2: string;
  cv_path: string;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  text: string;
  created_at: string;
}

export const GRADE_OPTIONS = [
  'Grade 8 / Year 9',
  'Grade 9 / Year 10',
  'Grade 10 / Year 11',
  'Grade 11 / Year 12',
  'Grade 12 / Year 13',
] as const;
